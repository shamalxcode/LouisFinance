-- Matter workflow statuses are only Draft, Submitted and Failed.
-- Anything already past Draft (review, approved, sent to Synaps) becomes Submitted.
-- Rejected becomes Failed.

alter table matter drop constraint if exists matter_status_check;

update matter
set status = case
  when status = 'Draft' then 'Draft'
  when status = 'Rejected' then 'Failed'
  else 'Submitted'
end
where status not in ('Draft', 'Submitted', 'Failed');

alter table matter
  add constraint matter_status_check
  check (status in ('Draft', 'Submitted', 'Failed'));
