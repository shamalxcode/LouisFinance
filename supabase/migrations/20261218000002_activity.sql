-- A record of what actually happened: drafts, documents, values and status.
-- Triggers write a row on each change. A failure to write the row must not block the change itself.

create table if not exists activity (
  id            bigint generated always as identity primary key,
  happened_at   timestamptz not null default now(),
  kind          text not null check (kind in ('Details', 'Documents', 'Status', 'Sent', 'Access')),
  actor         text not null,
  actor_role    text not null,
  matter_id     bigint,
  matter_label  text not null,
  title         text not null,
  from_value    text,
  to_value      text,
  note          text,
  source        text,
  href          text,
  needs_you     boolean not null default false,
  field_id      bigint,
  document_id   bigint
);

create index if not exists activity_happened_idx on activity (happened_at desc);

alter table activity enable row level security;

grant all on table activity to service_role;
grant usage, select on sequence activity_id_seq to service_role;

create or replace function public.record_activity(
  p_kind text,
  p_actor text,
  p_role text,
  p_matter_id bigint,
  p_label text,
  p_title text,
  p_from text,
  p_to text,
  p_note text,
  p_source text,
  p_href text,
  p_needs boolean,
  p_field_id bigint,
  p_document_id bigint,
  p_at timestamptz
) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into activity (
    happened_at, kind, actor, actor_role, matter_id, matter_label, title,
    from_value, to_value, note, source, href, needs_you, field_id, document_id
  ) values (
    coalesce(p_at, now()), p_kind, p_actor, p_role, p_matter_id, coalesce(nullif(btrim(p_label), ''), 'Matter'),
    p_title, p_from, p_to, p_note, p_source, p_href, coalesce(p_needs, false), p_field_id, p_document_id
  );
exception when others then
  raise warning 'activity was not recorded: %', sqlerrm;
end;
$$;

create or replace function public.tg_matter_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  label text;
  link text;
begin
  label := coalesce(nullif(btrim(new.client_name), ''), nullif(btrim(new.matter_number), ''), new.matter_ref, 'Matter ' || new.id::text);
  link := case
    when new.origin_draft_id is not null then '/matters/new/check-details?draft=' || new.origin_draft_id::text
    else '/matters'
  end;

  if tg_op = 'INSERT' then
    perform public.record_activity(
      'Status', 'You', 'Signed-in user', new.id, label, 'Opened this matter',
      null, null, null, null, link, false, null, null, new.created_at
    );
  else
    if new.status is distinct from old.status then
      perform public.record_activity(
        'Status',
        case when new.status = 'Failed' then 'Automatic' else 'You' end,
        case when new.status = 'Failed' then 'No person involved' else 'Signed-in user' end,
        new.id, label,
        case
          when new.status = 'Submitted' then 'Submitted the matter'
          when new.status = 'Failed' then 'Reading failed'
          when new.status = 'Draft' then 'Moved the matter back to a draft'
          else 'Changed the status'
        end,
        old.status, new.status, null, null, link, new.status = 'Failed', null, null, now()
      );
    end if;

    if nullif(btrim(coalesce(new.client_name, '')), '') is not null
       and nullif(btrim(coalesce(old.client_name, '')), '') is null then
      perform public.record_activity(
        'Details', 'Automatic', 'No person involved', new.id, label, 'Read the client name',
        null, new.client_name, null, 'ID document', link, false, null, null, now()
      );
    end if;
  end if;

  return new;
end;
$$;

create or replace function public.tg_document_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  label text;
  link text;
  draft_id bigint;
begin
  select coalesce(nullif(btrim(m.client_name), ''), nullif(btrim(m.matter_number), ''), m.matter_ref, 'Matter ' || m.id::text),
         m.origin_draft_id
    into label, draft_id
    from matter m
   where m.id = new.matter_id;

  link := case
    when draft_id is not null then '/matters/new/check-details?draft=' || draft_id::text
    else '/matters'
  end;

  if tg_op = 'INSERT' then
    perform public.record_activity(
      'Documents', 'Automatic', 'No person involved', new.matter_id, label,
      'Read ' || new.file_name,
      null, null,
      case
        when new.status = 'Needs review' then 'This document needs a person to check it.'
        when new.status is not null then 'Marked ' || new.status || '.'
        else null
      end,
      new.file_name, link, new.status = 'Needs review', null, new.id, new.uploaded_at
    );
  elsif new.is_deleted and not old.is_deleted then
    perform public.record_activity(
      'Documents', 'You', 'Signed-in user', new.matter_id, label,
      'Removed ' || new.file_name, null, null, null, new.file_name, link, false, null, new.id, now()
    );
  elsif new.confirmed and not old.confirmed then
    perform public.record_activity(
      'Documents', 'You', 'Signed-in user', new.matter_id, label,
      'Confirmed ' || new.file_name, null, null, null, new.file_name, link, false, null, new.id, now()
    );
  elsif new.status is distinct from old.status and new.status = 'Needs review' then
    perform public.record_activity(
      'Documents', 'Automatic', 'No person involved', new.matter_id, label,
      'Needs a check: ' || new.file_name, old.status, new.status,
      'This document needs a person to check it.', new.file_name, link, true, null, new.id, now()
    );
  end if;

  return new;
end;
$$;

create or replace function public.tg_field_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  label text;
  link text;
  draft_id bigint;
  doc_name text;
  mid bigint;
begin
  if new.value is not distinct from old.value then
    return new;
  end if;

  select m.id,
         coalesce(nullif(btrim(m.client_name), ''), nullif(btrim(m.matter_number), ''), m.matter_ref, 'Matter ' || m.id::text),
         m.origin_draft_id,
         d.file_name
    into mid, label, draft_id, doc_name
    from matter_document d
    join matter m on m.id = d.matter_id
   where d.id = new.matter_document_id;

  link := case
    when draft_id is not null then '/matters/new/check-details?draft=' || draft_id::text
    else '/matters'
  end;

  perform public.record_activity(
    'Details', 'You', 'Signed-in user', mid, label,
    'Changed ' || coalesce(new.label, 'a value'),
    old.value, new.value, null,
    doc_name || case when new.page_number is not null then ', page ' || new.page_number::text else '' end,
    link, false, new.id, new.matter_document_id, now()
  );
  return new;
end;
$$;

create or replace function public.tg_draft_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  label text;
  link text;
  changed boolean;
begin
  label := coalesce(nullif(btrim(new.matter_number), ''), new.draft_ref, 'Draft ' || new.id::text);
  link := '/matters/new?draft=' || new.id::text;

  if tg_op = 'INSERT' then
    perform public.record_activity(
      'Status', 'You', 'Signed-in user', null, label, 'Started a draft',
      null, null, null, null, link, true, null, null, new.created_at
    );
  else
    changed := new.matter_number is distinct from old.matter_number
      or new.matter_type_id is distinct from old.matter_type_id
      or new.legal_status_id is distinct from old.legal_status_id
      or new.product_id is distinct from old.product_id
      or new.claimant_category is distinct from old.claimant_category;
    if new.is_archived and not old.is_archived then
      perform public.record_activity(
        'Status', 'You', 'Signed-in user', null, label, 'Archived the draft',
        null, null, null, null, '/matters', false, null, null, now()
      );
    elsif changed then
      perform public.record_activity(
        'Details', 'You', 'Signed-in user', null, label, 'Updated the draft',
        null, null, null, null, link, false, null, null, now()
      );
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.tg_draft_file_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  label text;
begin
  select coalesce(nullif(btrim(d.matter_number), ''), d.draft_ref, 'Draft ' || d.id::text)
    into label
    from draft d
   where d.id = new.draft_id;

  perform public.record_activity(
    'Documents', 'You', 'Signed-in user', null, label,
    'Added ' || new.file_name, null, null, null, new.file_name,
    '/matters/new/documents?draft=' || new.draft_id::text,
    false, null, null, new.uploaded_at
  );
  return new;
end;
$$;

drop trigger if exists matter_activity on matter;
create trigger matter_activity
  after insert or update on matter
  for each row execute function public.tg_matter_activity();

drop trigger if exists document_activity on matter_document;
create trigger document_activity
  after insert or update on matter_document
  for each row execute function public.tg_document_activity();

drop trigger if exists field_activity on matter_document_field;
create trigger field_activity
  after update of value on matter_document_field
  for each row execute function public.tg_field_activity();

drop trigger if exists draft_activity on draft;
create trigger draft_activity
  after insert or update on draft
  for each row execute function public.tg_draft_activity();

drop trigger if exists draft_file_activity on draft_file;
create trigger draft_file_activity
  after insert on draft_file
  for each row execute function public.tg_draft_file_activity();

-- One pass over what is already stored, so the log is not empty on the day it is switched on.
do $$
begin
  if exists (select 1 from activity limit 1) then
    return;
  end if;

  insert into activity (happened_at, kind, actor, actor_role, matter_label, title, href, needs_you)
  select d.created_at, 'Status', 'You', 'Signed-in user',
         coalesce(nullif(btrim(d.matter_number), ''), d.draft_ref),
         'Started a draft',
         '/matters/new?draft=' || d.id::text,
         not exists (select 1 from matter m where m.origin_draft_id = d.id)
  from draft d
  where not d.is_archived;

  insert into activity (happened_at, kind, actor, actor_role, matter_label, title, source, href, needs_you)
  select f.uploaded_at, 'Documents', 'You', 'Signed-in user',
         coalesce(nullif(btrim(d.matter_number), ''), d.draft_ref),
         'Added ' || f.file_name, f.file_name,
         '/matters/new/documents?draft=' || d.id::text,
         false
  from draft_file f
  join draft d on d.id = f.draft_id
  where not d.is_archived;

  insert into activity (happened_at, kind, actor, actor_role, matter_id, matter_label, title, href, needs_you)
  select m.created_at, 'Status', 'You', 'Signed-in user', m.id,
         coalesce(nullif(btrim(m.client_name), ''), nullif(btrim(m.matter_number), ''), m.matter_ref),
         'Opened this matter',
         case when m.origin_draft_id is not null then '/matters/new/check-details?draft=' || m.origin_draft_id::text else '/matters' end,
         false
  from matter m;

  insert into activity (happened_at, kind, actor, actor_role, matter_id, matter_label, title, from_value, to_value, href, needs_you)
  select coalesce(m.submitted_at, m.updated_at, m.created_at), 'Status',
         case when m.status = 'Failed' then 'Automatic' else 'You' end,
         case when m.status = 'Failed' then 'No person involved' else 'Signed-in user' end,
         m.id,
         coalesce(nullif(btrim(m.client_name), ''), nullif(btrim(m.matter_number), ''), m.matter_ref),
         case
           when m.status = 'Submitted' then 'Submitted the matter'
           when m.status = 'Failed' then 'Reading failed'
           else 'Changed the status'
         end,
         'Draft', m.status,
         case when m.origin_draft_id is not null then '/matters/new/check-details?draft=' || m.origin_draft_id::text else '/matters' end,
         m.status = 'Failed'
  from matter m
  where m.status <> 'Draft';

  insert into activity (happened_at, kind, actor, actor_role, matter_id, matter_label, title, note, source, href, needs_you, document_id)
  select d.uploaded_at, 'Documents', 'Automatic', 'No person involved', d.matter_id,
         coalesce(nullif(btrim(m.client_name), ''), nullif(btrim(m.matter_number), ''), m.matter_ref),
         'Read ' || d.file_name,
         case
           when d.status = 'Needs review' and not d.confirmed then 'This document needs a person to check it.'
           when d.confirmed then 'Confirmed.'
           when d.status is not null then 'Marked ' || d.status || '.'
           else null
         end,
         d.file_name,
         case when m.origin_draft_id is not null then '/matters/new/check-details?draft=' || m.origin_draft_id::text else '/matters' end,
         d.status = 'Needs review' and not d.confirmed,
         d.id
  from matter_document d
  join matter m on m.id = d.matter_id
  where not d.is_deleted;
end $$;
