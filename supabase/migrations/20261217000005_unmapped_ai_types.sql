-- AI document types for Synaps slots that previously had none, so the reader can tick them.
-- Existing rows are left alone; only missing mappings are added.

insert into document_type (name, ai_description, field_list, extraction_guidance, synaps_doctype_id, is_active)
select
  'Quantum Assessment (by attorney)',
  'An attorney''s QUANTUM assessment / estimate of damages: look for headings such as QUANTUM ASSESSMENT, ASSESSMENT OF DAMAGES, HEADS OF DAMAGES, estimated general damages, loss of earnings, medical expenses.',
  array['Claimant Name', 'Assessment Date', 'General Damages', 'Loss of Earnings', 'Medical Expenses', 'Total Quantum'],
  'Prefer amounts and headings over narrative. Copy currency amounts exactly as written.',
  d.id,
  true
from synaps_doctype d
where lower(btrim(d.name)) = lower('Quantum Assessment (by attorney)')
  and not exists (select 1 from document_type t where t.synaps_doctype_id = d.id)
limit 1;

insert into document_type (name, ai_description, field_list, extraction_guidance, synaps_doctype_id, is_active)
select
  'Proof of Finalized Quantum',
  'Proof that the QUANTUM has been finalised: a final quantum certificate, finalised assessment, or confirmation that quantum is agreed / final. Distinct from a court order or settlement agreement settling quantum.',
  array['Claimant Name', 'Document Date', 'Final Quantum Amount', 'Reference Number'],
  'Look for FINAL / FINALISED QUANTUM wording. Copy the amount exactly.',
  d.id,
  true
from synaps_doctype d
where lower(btrim(d.name)) = lower('Proof of Finalized Quantum')
  and not exists (select 1 from document_type t where t.synaps_doctype_id = d.id)
limit 1;
