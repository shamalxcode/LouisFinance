"""Builds supabase/seed.sql.

Document types come from the backend repo's own migration scripts (so nothing is retyped):
  * the 31 Synaps-linked types  <- apply_synaps_doctype_mapping_20Nov2026.sql
  * the base types + AI descriptions <- add_ai_description_column.sql
Lookups (legal statuses, matter types, products) come from the product owner / repo seeds.

Requirement rules in the PLACEHOLDER section are a stand-in until the real Synaps tables are
exported and imported with scripts/import-synaps-csv.mjs (which replaces them).

Usage:  python scripts/build-seed.py "<path to repo root>"
"""
import re
import sys
from pathlib import Path

REPO = Path(sys.argv[1] if len(sys.argv) > 1 else r"C:\Users\Admin\Downloads\christopher.finance.pwa\christopher.finance.pwa")
MIG = REPO / "ChristopherGroup.PWA" / "wwwroot" / "db_migration"
OUT = Path(__file__).resolve().parent.parent / "supabase" / "seed.sql"


def q(s: str) -> str:
    return "'" + s.replace("'", "''") + "'"


def arr(items: list[str]) -> str:
    return "array[" + ", ".join(q(i) for i in items) + "]::text[]" if items else "'{}'::text[]"


LEGAL_STATUSES = [
    "Obtaining reports prior to lodgment (with RAF)", "Claim Lodged with RAF", "Summons Issued",
    "Rule 41 A Mediation Notice", "Notice of Intention to Defend", "Plea received", "Rule 36 Notice Issued",
    "Request Discovery", "Apply for Default Judgement", "Matter set down for Default Judgement",
    "Default Judgement", "Application to Compel", "Interlocutory Application", "Applied for Case Management",
    "Case Management Date Received", "Notice i.t.o. Rule 37 Pre-Trial", "Matter set down for Pre-Trial",
    "Pre-trial held", "Application for Trial Date", "Rule 41 A Amplified Mediation Notice", "Mediation Date / Held",
    "Awaiting first trial date (Merits and Quantum)", "Awaiting new trial date (Merits)",
    "Matter set down for Trial (Merits & Quantum)", "Notice of Removal", "Postponed - awaiting new trial date",
    "Awaiting quantum trial date", "Matter set down for Trial (Quantum)", "Settled / Court order - awaiting payment",
    "Settled/Court Order (GD) awaiting payment", "Settled/Court Order (LE) awaiting payment",
    "Writ of Execution issued", "Cost not yet taxed", "Costs taxed, awaiting payment",
    "Loaded on RNYP (Merits costs)", "Loaded on RNYP (Quantum)", "Loaded on RNYP (Quantum Costs)",
    "Loaded on RNYP", "Payment received from RAF", "Payment received from Defendant", "Recoveries",
]
MATTER_TYPES = ["Passenger", "Motor Cyclist", "Cyclist", "Pedestrian", "Pedestrian (Hit and Run)", "Driver"]
# (name, active). The first six are the real product names from the matters list; the repo's two
# sample products are kept but switched off.
PRODUCTS = [
    ("Current Finance", True), ("Reserved Finance", True), ("Reserved, 36 month", True),
    ("Current and Reserved", True), ("Current and Reserved, 36 month", True), ("Deposit Finance", True),
    ("36 Month Zero Cost", False), ("Reserved 36 Month Product", False),
]

# Base types: (our name, AI description name key in add_ai_description_column.sql, synaps id, synaps name, fields)
BASE = [
    ("RAF1 Form", 12, "RAF 1", ["Claimant Name", "Claimant ID Number", "Date of Accident", "Place of Accident", "Capacity in Accident", "Injuries"]),
    ("Accident Report", None, None, ["Date of Accident", "Location", "Parties Involved", "Police Case Number", "Collision Type"]),
    ("Affidavit", None, None, ["Deponent Name", "Date Sworn", "Commissioner of Oaths", "Statement Summary"]),
    ("ID Document", 57, "Copy of Claimant's ID document", ["Full Name", "ID Number", "Date of Birth"]),
    ("Fee Agreement", 8, "Fee Agreement (with claimant)", ["Client Name", "Attorney Firm", "Fee Percentage", "Agreement Date", "Signed By"]),
    ("Summons", 23, "Issued summons (inclu. Particulars of Claim)", ["Case Number", "Court Name", "Plaintiff Name", "Defendant Name", "Date Issued"]),
    ("Proof of Lodgement", 116, "Proof of (RAF) Lodgement", ["Claimant Name", "RAF Reference", "Date Lodged"]),
    ("Medical Records", None, None, ["Patient Name", "Hospital", "Admission Date", "Discharge Date", "Diagnosis"]),
    ("Proof of Income", None, None, ["Employee Name", "Employer", "Gross Earnings", "Net Pay", "Pay Period"]),
    ("Special Power of Attorney", None, None, ["Grantor Name", "Attorney Name", "Date Signed"]),
    ("Actuary Report", None, None, ["Claimant Name", "Report Date", "Past Loss", "Future Loss", "Discount Rate"]),
    ("Notice of Set Down", 64, "Notice of Set Down (Merits)", ["Case Number", "Court Name", "Hearing Date", "Hearing Time", "Venue"]),
    ("Proof of Merits Settled - Court Order", 10, "Proof of merits settled (by Court order)", ["Case Number", "Court Name", "Order Date"]),
    ("Proof of Merits Settled - Settlement Agreement", 9, "Proof of merits settled (by Settlement agreement)", ["Plaintiff Name", "Defendant Name", "Agreement Date", "Signed By"]),
    ("RNYP Highlighted Matter Document", 61, "RNYP (Requested Not Yet Paid)", ["Matter Reference", "Amount", "Date"]),
    ("Minor's Birth Certificate", 52, "Birth Certificate of Financial Dependent", ["Child Full Name", "Date of Birth", "Parent Names"]),
    ("Other", None, None, []),
]

src_desc = (REPO / "add_ai_description_column.sql").read_text(encoding="utf-8", errors="replace")
descs = {m.group(2): m.group(1).replace("''", "'") for m in re.finditer(
    r"AiDescription =\s*'((?:[^']|'')*)'\s*WHERE Name = '([^']+)'", src_desc)}
m = re.search(r"VALUES\s*\(\s*'Notice of Set Down',\s*1,\s*'((?:[^']|'')*)'", src_desc)
if m:
    descs["Notice of Set Down"] = m.group(1).replace("''", "'")

# ── the 31 Synaps-linked types ──
mapping = (MIG / "apply_synaps_doctype_mapping_20Nov2026.sql").read_text(encoding="utf-8", errors="replace")
block = mapping[mapping.index("INSERT INTO @New"): mapping.index("INSERT INTO @Log", mapping.index("INSERT INTO @New"))]
starts = [mm.start() for mm in re.finditer(r"^\((\d+), N'", block, re.M)]
NEW = []
for i, s in enumerate(starts):
    chunk = block[s: starts[i + 1] if i + 1 < len(starts) else len(block)]
    sid = int(re.match(r"\((\d+),", chunk).group(1))
    lits = [x.replace("''", "'") for x in re.findall(r"N'((?:[^']|'')*)'", chunk)]
    NEW.append((sid, lits[0], lits[1], lits[2:]))
assert len(NEW) == 31, f"expected 31 mapped types, parsed {len(NEW)}"

out = ["-- GENERATED by scripts/build-seed.py - do not edit by hand. Safe to re-run.\n"]

out.append("-- matter types / legal statuses / products")
out.append("-- (only while the table is empty: once the real Synaps data is imported it must never be overwritten)")
out.append("insert into matter_type (id, name) select * from (values " + ", ".join(f"({i}::smallint, {q(n)})" for i, n in enumerate(MATTER_TYPES, 1))
           + ") v(id, name) where not exists (select 1 from matter_type);")
out.append("insert into legal_status (id, name, rank) select * from (values " + ", ".join(f"({i}::smallint, {q(n)}, {i})" for i, n in enumerate(LEGAL_STATUSES, 1))
           + ") v(id, name, rank) where not exists (select 1 from legal_status);")
out.append("insert into product (name, is_active) values " + ", ".join(f"({q(n)}, {str(a).lower()})" for n, a in PRODUCTS)
           + " on conflict (name) do update set is_active = excluded.is_active;\n")

out.append("-- Synaps doctype catalog (only the ones the repo scripts name; the full catalog comes from the CSV import)")
synaps_rows = {sid: name for _, sid, name, _ in [(b[0], b[1], b[2], b[3]) for b in BASE] if sid}
for sid, name, _, _ in NEW:
    synaps_rows[sid] = name
out.append("insert into synaps_doctype (id, name, type, active) values " + ", ".join(
    f"({sid}, {q(n)}, 'Matter', true)" for sid, n in sorted(synaps_rows.items()))
    + " on conflict (id) do nothing;\n")

out.append("-- our AI document types")
for name, sid, _, fields in BASE:
    out.append(
        "insert into document_type (name, ai_description, field_list, synaps_doctype_id) values "
        f"({q(name)}, {q(descs[name]) if name in descs else 'null'}, {arr(fields)}, {sid if sid else 'null'}) "
        "on conflict (name) do update set ai_description = excluded.ai_description, field_list = excluded.field_list, "
        "synaps_doctype_id = excluded.synaps_doctype_id;")
for sid, name, desc, fields in NEW:
    out.append(
        "insert into document_type (name, ai_description, field_list, synaps_doctype_id) values "
        f"({q(name)}, {q(desc)}, {arr(fields)}, {sid}) "
        "on conflict (name) do update set ai_description = excluded.ai_description, field_list = excluded.field_list, "
        "synaps_doctype_id = excluded.synaps_doctype_id;")

# ── PLACEHOLDER requirement rules (replaced by the real Synaps import) ──
out.append("\n-- PLACEHOLDER requirement rules: stand-in until the real Synaps tables are imported")
out.append("-- (node --env-file=.env.local scripts/import-synaps-csv.mjs). Only seeded while the table is empty.")
idx = {n: i for i, n in enumerate(LEGAL_STATUSES, 1)}
always_core = [12, 57, 8]  # RAF 1, claimant ID, fee agreement
steps = [  # (first status, synaps doctype id) - documents that become necessary as the claim moves on
    ("Summons Issued", 23),
    ("Notice of Intention to Defend", 183),
    ("Plea received", 24),
    ("Matter set down for Pre-Trial", 217),
    ("Awaiting first trial date (Merits and Quantum)", 55),
    ("Settled / Court order - awaiting payment", 10),
]
rows = []
for name, i in idx.items():
    for d in always_core:
        rows.append((i, d))
    for first, d in steps:
        if i >= idx[first]:
            rows.append((i, d))
out.append("insert into legal_status_doctype_required_always (legal_status_id, doctype_id) select * from (values "
           + ", ".join(f"({a}::smallint, {b})" for a, b in rows)
           + ") v(a, b) where not exists (select 1 from legal_status_doctype_required_always) on conflict do nothing;")
out.append("insert into matter_type_doctype_required_always (matter_type_id, doctype_id) select 1, 52 "
           "where false;  -- (none by default; minors' birth certificate comes from the real import)")

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text("\n".join(out) + "\n", encoding="utf-8")
print(f"wrote {OUT}  ({len(NEW)} mapped types, {len(BASE)} base types, {len(rows)} placeholder rules)")
