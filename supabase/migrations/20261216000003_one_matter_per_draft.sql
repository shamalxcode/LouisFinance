-- A draft becomes a matter when its first file is uploaded. Two files uploaded together must not
-- create two matters, so a draft can have at most one matter.
create unique index if not exists matter_origin_draft_uq on matter (origin_draft_id) where origin_draft_id is not null;

-- Find a file's AI job quickly (the job result holds the draft file id).
create index if not exists ai_job_matter_idx on ai_job (matter_id);
