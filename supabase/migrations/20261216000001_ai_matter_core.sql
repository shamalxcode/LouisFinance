-- AI Matter core schema (Postgres port of the tables actually used by the
-- christopher.finance.pwa "AI Matter" module). Phase 1:
--   create matter -> draft -> required documents per legal status -> upload (single / bundle)
--   -> AI classification + field extraction -> matters list -> document viewer.
-- Quantum, evaluator review, Synaps submission and admin prompt versioning are NOT here yet.
--
-- Security: every table has row level security ON and NO policies, so only the server
-- (service-role key, used from Next.js route handlers) can read or write. Nothing is exposed
-- to the browser anon key until real login + policies are added.

-- ───────────────────────── Lookups ─────────────────────────

create table matter_type (
  id          smallint primary key,            -- Synaps cf_live.fin_matter_type._id once imported
  name        text     not null unique,
  is_bridging boolean  not null default false,
  is_active   boolean  not null default true
);

create table legal_status (
  id          smallint primary key,            -- Synaps cf_live.fin_legal_status._id once imported
  name        text     not null unique,
  rank        integer  not null,               -- order a claim moves through the courts
  is_active   boolean  not null default true
);

create table product (
  id          smallint generated always as identity primary key,
  name        text     not null unique,
  is_active   boolean  not null default true
);

-- Synaps's own document-type catalog (cf_live.dms_doctype). Requirement rules point at this.
create table synaps_doctype (
  id          integer  primary key,
  name        text     not null,
  type        text,                            -- only type = 'Matter' counts as a checklist slot
  active      boolean  not null default true
);

-- Our AI document types: what the classifier can recognise and which fields to extract.
-- synaps_doctype_id maps our type to the Synaps checklist slot (1:1).
create table document_type (
  id                  smallint generated always as identity primary key,
  name                text    not null unique,
  ai_description      text,                    -- fed to the page classifier's vocabulary
  field_list          text[]  not null default '{}',  -- fields the AI extracts (empty = free text)
  extraction_guidance text,                    -- extra prompt text appended on extraction
  synaps_doctype_id   integer unique references synaps_doctype (id) on update cascade on delete set null,
  is_active           boolean not null default true
);

-- Cheap fallback when the AI is unavailable (repo: ClassificationKeyword).
create table classification_keyword (
  id               bigint generated always as identity primary key,
  document_type_id smallint not null references document_type (id) on delete cascade,
  keyword          text     not null,
  weight           integer  not null default 1,
  unique (document_type_id, keyword)
);

-- ───────────────── Requirement rules (from Synaps) ─────────────────

-- 2.1  documents ALWAYS required for a legal status
create table legal_status_doctype_required_always (
  legal_status_id smallint not null references legal_status (id) on update cascade on delete cascade,
  doctype_id      integer  not null references synaps_doctype (id) on update cascade on delete cascade,
  primary key (legal_status_id, doctype_id)
);

-- 2.2  at least ONE of these is required for a legal status
create table legal_status_doctype_one_required (
  legal_status_id smallint not null references legal_status (id) on update cascade on delete cascade,
  doctype_id      integer  not null references synaps_doctype (id) on update cascade on delete cascade,
  primary key (legal_status_id, doctype_id)
);

-- 3.1  documents ALWAYS required for a matter type
create table matter_type_doctype_required_always (
  matter_type_id smallint not null references matter_type (id) on update cascade on delete cascade,
  doctype_id     integer  not null references synaps_doctype (id) on update cascade on delete cascade,
  primary key (matter_type_id, doctype_id)
);

-- ───────────────────────── Drafts ─────────────────────────

create table draft (
  id               bigint generated always as identity primary key,
  draft_ref        text not null unique default ('DRAFT-' || upper(substr(md5(random()::text), 1, 8))),
  matter_number    text,
  matter_type_id   smallint references matter_type (id),
  legal_status_id  smallint references legal_status (id),
  product_id       smallint references product (id),
  claimant_category text not null default 'Adult' check (claimant_category in ('Adult', 'Minor', 'Deceased')),
  is_minor_or_deceased boolean not null default false,
  stage            text,                        -- 'Wizard' | 'Upload'
  is_archived      boolean not null default false,
  created_by_email text,
  saved_at         timestamptz not null default now(),
  created_at       timestamptz not null default now()
);

create table draft_file (
  id           bigint generated always as identity primary key,
  draft_id     bigint not null references draft (id) on delete cascade,
  file_name    text   not null,
  file_size    bigint,
  storage_path text,                            -- set once the file reached Storage
  is_uploaded  boolean not null default false,
  uploaded_at  timestamptz not null default now()
);

-- ───────────────────────── Matters ─────────────────────────

create table matter (
  id                 bigint generated always as identity primary key,
  matter_ref         text not null unique
                       default ('AD/' || to_char(now(), 'YYYY') || '/' || upper(substr(md5(random()::text), 1, 6))),
  matter_number      text,                      -- attorney's own file reference (unique when present)
  origin_draft_id    bigint references draft (id) on delete set null,
  client_name        text,
  client_id_number   text,
  matter_type_id     smallint references matter_type (id),
  legal_status_id    smallint references legal_status (id),
  product_id         smallint references product (id),
  claimant_category  text not null default 'Adult' check (claimant_category in ('Adult', 'Minor', 'Deceased')),
  is_minor_or_deceased boolean not null default false,
  status             text not null default 'Draft'
                       check (status in ('Draft', 'Pending Evaluator Review', 'Pending Attorney Approval',
                                         'Approved', 'Rejected', 'Submitted to Synaps')),
  source             text,
  created_by_email   text,
  submitted_at       timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz
);
create unique index matter_matter_number_uq on matter (lower(btrim(matter_number))) where matter_number is not null and btrim(matter_number) <> '';
create index matter_status_idx on matter (status);
create index matter_created_idx on matter (created_at desc);

create table matter_document (
  id                     bigint generated always as identity primary key,
  matter_id              bigint not null references matter (id) on delete cascade,
  document_type_id       smallint references document_type (id),   -- null = "found extra" document
  file_name              text   not null,
  document_path          text,                  -- Storage path of THIS document (own split file for bundles)
  original_document_path text,                  -- the whole uploaded bundle, when this was split out of one
  pages                  integer,
  page_numbers           integer[],             -- pages of the original file that belong to this document
  confidence             numeric(5, 2),
  status                 text,                  -- e.g. 'Analysed', 'Needs review', 'Confirmed'
  confirmed              boolean not null default false,
  file_size_bytes        bigint,
  ai_tokens_used         integer,
  prompt_tokens          integer,
  cached_tokens          integer,
  completion_tokens      integer,
  reasoning_tokens       integer,
  upload_duration_ms     integer,
  processing_duration_ms integer,
  uploaded_by_email      text,
  uploaded_at            timestamptz not null default now(),
  is_deleted             boolean not null default false
);
create index matter_document_matter_idx on matter_document (matter_id) where not is_deleted;

create table matter_document_field (
  id                  bigint generated always as identity primary key,
  matter_document_id  bigint not null references matter_document (id) on delete cascade,
  label               text not null,
  ai_value            text,                     -- what the AI read
  value               text,                     -- what the user confirmed / corrected
  confidence          numeric(5, 2),
  page_number         integer
);
create index matter_document_field_doc_idx on matter_document_field (matter_document_id);

-- Long-running AI work (classify pages / extract fields) survives serverless restarts.
create table ai_job (
  id          uuid primary key default gen_random_uuid(),
  kind        text not null check (kind in ('classify-pages', 'extract-fields')),
  matter_id   bigint references matter (id) on delete cascade,
  status      text not null default 'queued' check (status in ('queued', 'running', 'done', 'failed')),
  progress    integer not null default 0,
  result      jsonb,
  error       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ───────────────────────── Required documents ─────────────────────────
-- Same logic as AIMatterLookupController.GetDocumentRequirements:
--   always  = (legal status always) U (matter type always)
--   one_of  = legal status one-required, minus anything already "always"
-- Only active Synaps doctypes of type 'Matter' count. match_name is OUR document type name when
-- mapped (so AI classification can tick it), otherwise the Synaps name itself.

create or replace function get_document_requirements(p_legal_status_id integer, p_matter_type_id integer default null)
returns table (
  synaps_doctype_id integer,
  synaps_name       text,
  document_type_id  smallint,
  match_name        text,
  kind              text,
  sort_order        integer
)
language sql stable as $$
  with always_ids as (
    select doctype_id from legal_status_doctype_required_always where legal_status_id = p_legal_status_id
    union
    select doctype_id from matter_type_doctype_required_always where matter_type_id = p_matter_type_id
  ),
  one_ids as (
    select doctype_id from legal_status_doctype_one_required where legal_status_id = p_legal_status_id
    except
    select doctype_id from always_ids
  ),
  all_ids as (
    select doctype_id, 'always'::text as kind from always_ids
    union all
    select doctype_id, 'one_of'::text from one_ids
  )
  select s.id, s.name, d.id, coalesce(d.name, s.name), a.kind,
         (row_number() over (order by (a.kind = 'one_of'), s.name))::integer
  from all_ids a
  join synaps_doctype s on s.id = a.doctype_id and s.type = 'Matter' and s.active
  left join document_type d on d.synaps_doctype_id = s.id and d.is_active
  order by 6;
$$;

-- ───────────────────────── Security + Storage ─────────────────────────

alter table matter_type                          enable row level security;
alter table legal_status                         enable row level security;
alter table product                              enable row level security;
alter table synaps_doctype                       enable row level security;
alter table document_type                        enable row level security;
alter table classification_keyword               enable row level security;
alter table legal_status_doctype_required_always enable row level security;
alter table legal_status_doctype_one_required    enable row level security;
alter table matter_type_doctype_required_always  enable row level security;
alter table draft                                enable row level security;
alter table draft_file                           enable row level security;
alter table matter                               enable row level security;
alter table matter_document                      enable row level security;
alter table matter_document_field                enable row level security;
alter table ai_job                               enable row level security;

-- Private bucket for uploaded documents (served to users through signed URLs only).
insert into storage.buckets (id, name, public)
values ('ai-matters', 'ai-matters', false)
on conflict (id) do nothing;
