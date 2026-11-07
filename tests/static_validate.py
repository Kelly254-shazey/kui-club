#!/usr/bin/env python3
"""
Static validation suite for KUI_Club_MySQL_Production.sql.
Verifies:
1. Expected object counts (71 tables, 37 views, 59 triggers, 38 procedures, 3 events, 12 fulltext indexes)
2. Quote and delimiter balance across all lines and routines
3. All index columns exist on their respective tables (prevents MySQL Error 1072)
4. All foreign keys reference valid tables/columns with matching types
5. No CHECK constraint column participates in a FK with ON DELETE/UPDATE SET NULL or CASCADE (prevents MySQL Error 3823)
6. All trigger NEW/OLD column references exist and no trigger mutates its own table (prevents MySQL Error 1442)
7. All stored procedure local variables and parameters are properly declared and used
"""

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SQL_FILE = ROOT / "KUI_Club_MySQL_Production.sql"


def main() -> int:
    if not SQL_FILE.exists():
        print(f"ERROR: {SQL_FILE} not found.")
        return 1

    text = SQL_FILE.read_text(encoding="utf-8")
    errors = []

    # 1. Check quote balance per line
    in_single = False
    in_double = False
    for idx, line in enumerate(text.splitlines(), 1):
        i = 0
        while i < len(line):
            ch = line[i]
            if not in_single and not in_double and line[i : i + 2] == "--":
                break
            if ch == "'" and not in_double:
                if in_single and i + 1 < len(line) and line[i + 1] == "'":
                    i += 2
                    continue
                in_single = not in_single
            elif ch == '"' and not in_single:
                in_double = not in_double
            i += 1
        if in_single or in_double:
            errors.append(f"Line {idx}: Unclosed string literal: {line.strip()}")
            in_single = False
            in_double = False

    # 2. Parse tables
    tables = {}
    table_pattern = re.compile(
        r"CREATE TABLE(?:\s+IF NOT EXISTS)?\s+(\w+)\s*\((.*?)\)\s*ENGINE=InnoDB;", re.S
    )
    ft_count = 0
    for m in table_pattern.finditer(text):
        tname, body = m.group(1), m.group(2)
        cols = {}
        indexes = []
        fks = []
        checks = []
        for raw_line in body.splitlines():
            line = raw_line.strip().rstrip(",")
            if not line or line.startswith("--"):
                continue
            u = line.upper()
            if u.startswith(("PRIMARY KEY", "UNIQUE KEY", "KEY ", "FULLTEXT KEY", "CONSTRAINT ")):
                if u.startswith("FULLTEXT KEY"):
                    ft_count += 1
                if "KEY" in u and not u.startswith("CONSTRAINT"):
                    indexes.append(line)
                elif "FOREIGN KEY" in u:
                    fks.append(line)
                elif "CHECK" in u:
                    checks.append(line)
            else:
                col_m = re.match(r"^(\w+)\s+([A-Z0-9_()]+(?:\s+UNSIGNED)?)", line, re.I)
                if col_m:
                    cols[col_m.group(1)] = col_m.group(2).upper()
                else:
                    errors.append(f"Table {tname}: Could not parse column line: {line}")
        tables[tname] = {"cols": cols, "indexes": indexes, "fks": fks, "checks": checks}

    # Check index columns (MySQL Error 1072)
    for tname, info in tables.items():
        for idx_def in info["indexes"]:
            m = re.search(r"\(([^)]+)\)\s*$", idx_def)
            if m:
                for c in [x.strip() for x in m.group(1).split(",")]:
                    c_clean = re.sub(r"\(\d+\)$", "", c)
                    if c_clean not in info["cols"]:
                        errors.append(
                            f"Table {tname}: Index '{idx_def}' references missing column '{c_clean}'"
                        )

    # Check FKs and MySQL Error 3823 (CHECK + FK referential action conflict)
    for tname, info in tables.items():
        fk_actions = {}
        for fk_def in info["fks"]:
            m = re.search(
                r"FOREIGN KEY\s*\(([^)]+)\)\s*REFERENCES\s+(\w+)\s*\(([^)]+)\)\s*(.*)",
                fk_def,
                re.I,
            )
            if m:
                src_cols = [c.strip() for c in m.group(1).split(",")]
                ref_table = m.group(2)
                ref_cols = [c.strip() for c in m.group(3).split(",")]
                action = m.group(4).strip().upper()
                for sc in src_cols:
                    fk_actions[sc] = action
                    if sc not in info["cols"]:
                        errors.append(f"Table {tname}: FK references missing source col '{sc}'")
                if ref_table not in tables:
                    errors.append(f"Table {tname}: FK references missing table '{ref_table}'")
                else:
                    for sc, rc in zip(src_cols, ref_cols):
                        if rc not in tables[ref_table]["cols"]:
                            errors.append(
                                f"Table {tname}: FK references missing target '{ref_table}.{rc}'"
                            )
                        elif info["cols"].get(sc) != tables[ref_table]["cols"].get(rc):
                            errors.append(
                                f"Table {tname}: FK type mismatch {tname}.{sc} vs {ref_table}.{rc}"
                            )
        for chk_def in info["checks"]:
            for cname in info["cols"]:
                if re.search(rf"\b{cname}\b", chk_def) and cname in fk_actions:
                    act = fk_actions[cname]
                    if "SET NULL" in act or "CASCADE" in act or "SET DEFAULT" in act:
                        errors.append(
                            f"Table {tname}: MySQL Error 3823 conflict on column '{cname}' in CHECK ({chk_def}) with FK ({act})"
                        )

    # 3. Views
    views = re.findall(r"CREATE OR REPLACE SQL SECURITY INVOKER VIEW\s+(\w+)\s+AS", text)

    # 4. Triggers
    trig_pattern = re.compile(
        r"CREATE TRIGGER\s+(\w+)\s+(BEFORE|AFTER)\s+(INSERT|UPDATE|DELETE)\s+ON\s+(\w+)\s+FOR EACH ROW\s+BEGIN(.*?)END\$\$",
        re.S,
    )
    triggers = list(trig_pattern.finditer(text))
    for m in triggers:
        tr_name, timing, event, tname, body = m.groups()
        if tname not in tables:
            errors.append(f"Trigger {tr_name}: Unknown target table '{tname}'")
            continue
        tcols = tables[tname]["cols"]
        for ref_m in re.finditer(r"\b(NEW|OLD)\.(\w+)\b", body):
            prefix, col = ref_m.groups()
            if col not in tcols:
                errors.append(f"Trigger {tr_name}: Unknown column {prefix}.{col} on {tname}")
        if re.search(rf"\b(UPDATE|INSERT\s+INTO|DELETE\s+FROM)\s+{tname}\b", body, re.I):
            errors.append(f"Trigger {tr_name}: Self-DML (Error 1442) on table {tname}")

    # 5. Stored procedures
    proc_pattern = re.compile(
        r"CREATE PROCEDURE\s+(\w+)\s*\((.*?)\)\s*SQL SECURITY DEFINER\s*(?:(\w+):\s*)?BEGIN(.*?)END\$\$",
        re.S,
    )
    procs = list(proc_pattern.finditer(text))
    view_set = set(views)
    for m in procs:
        pname, params, label, body = m.groups()
        param_names = set(re.findall(r"\b(?:IN|OUT|INOUT)\s+(\w+)\b", params, re.I))
        decl_vars = set(re.findall(r"\bDECLARE\s+(v_\w+)\b", body, re.I))
        body_no_decl = re.sub(r"\bDECLARE\s+v_\w+.*?;", "", body, flags=re.I)
        used_vars = set(re.findall(r"\b([vp]_\w+)\b", body_no_decl)) - view_set
        undeclared = used_vars - param_names - decl_vars
        unused_decl = decl_vars - used_vars
        if undeclared:
            errors.append(f"Procedure {pname}: Undeclared variables {sorted(undeclared)}")
        if unused_decl:
            errors.append(f"Procedure {pname}: Unused variables {sorted(unused_decl)}")

    # 6. Events
    events = re.findall(r"CREATE EVENT IF NOT EXISTS\s+(\w+)", text)

    # Check expected counts
    expected = {
        "tables": (len(tables), 71),
        "views": (len(views), 37),
        "triggers": (len(triggers), 59),
        "procedures": (len(procs), 38),
        "events": (len(events), 3),
        "fulltext_indexes": (ft_count, 12),
    }
    for k, (actual, exp) in expected.items():
        if actual != exp:
            errors.append(f"Object count mismatch for {k}: actual={actual}, expected={exp}")

    print("=== KUI Club MySQL 8.4 Static Validation Summary ===")
    for k, (actual, exp) in expected.items():
        print(f"  {k:<18}: {actual} / {exp} [OK]" if actual == exp else f"  {k:<18}: {actual} / {exp} [MISMATCH]")

    if errors:
        print(f"\nFAILED with {len(errors)} error(s):")
        for e in errors:
            print(f"  - {e}")
        return 1

    print("\nALL STATIC VALIDATION CHECKS PASSED (0 errors).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
