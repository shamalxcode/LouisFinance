-- Quantum Assessment (by attorney) is useful, but should not block a matter from being sent for
-- review. Move it from "always required by matter type" to "optional".

create table if not exists matter_type_doctype_optional (
  matter_type_id smallint not null references matter_type (id) on update cascade on delete cascade,
  doctype_id     integer  not null references synaps_doctype (id) on update cascade on delete cascade,
  primary key (matter_type_id, doctype_id)
);

alter table matter_type_doctype_optional enable row level security;
grant all on table matter_type_doctype_optional to service_role;

-- Move existing Quantum Assessment rules across.
insert into matter_type_doctype_optional (matter_type_id, doctype_id)
select a.matter_type_id, a.doctype_id
from matter_type_doctype_required_always a
join synaps_doctype s on s.id = a.doctype_id
where s.name = 'Quantum Assessment (by attorney)'
on conflict do nothing;

delete from matter_type_doctype_required_always a
using synaps_doctype s
where a.doctype_id = s.id and s.name = 'Quantum Assessment (by attorney)';

-- Also drop it from legal-status "always" / "one of" if it ever appears there.
delete from legal_status_doctype_required_always a
using synaps_doctype s
where a.doctype_id = s.id and s.name = 'Quantum Assessment (by attorney)';

delete from legal_status_doctype_one_required a
using synaps_doctype s
where a.doctype_id = s.id and s.name = 'Quantum Assessment (by attorney)';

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
  optional_ids as (
    select doctype_id from matter_type_doctype_optional where matter_type_id = p_matter_type_id
    except
    select doctype_id from always_ids
    except
    select doctype_id from one_ids
  ),
  all_ids as (
    select doctype_id, 'always'::text as kind from always_ids
    union all
    select doctype_id, 'one_of'::text from one_ids
    union all
    select doctype_id, 'optional'::text from optional_ids
  )
  select s.id, s.name, d.id, coalesce(d.name, s.name), a.kind,
         (row_number() over (
            order by case a.kind when 'always' then 0 when 'one_of' then 1 else 2 end, s.name
          ))::integer
  from all_ids a
  join synaps_doctype s on s.id = a.doctype_id and s.type = 'Matter' and s.active
  left join document_type d on d.synaps_doctype_id = s.id and d.is_active
  order by 6;
$$;
