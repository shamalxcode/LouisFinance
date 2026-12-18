-- Review screen: each value the AI read can be confirmed (or corrected) by a person.
alter table matter_document_field add column if not exists confirmed boolean not null default false;

-- A document can be pinned to a checklist slot by hand (needed for slots the AI has no document type for,
-- and for fixing a wrong guess). Null = matched automatically by its document type.
alter table matter_document
  add column if not exists synaps_doctype_id integer references synaps_doctype (id) on update cascade on delete set null;

alter table matter_document add column if not exists confirmed_at timestamptz;

create index if not exists matter_document_slot_idx on matter_document (matter_id, synaps_doctype_id) where not is_deleted;
