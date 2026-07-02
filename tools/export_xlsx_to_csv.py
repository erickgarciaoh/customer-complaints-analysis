"""Phase 1 loader prep: convert the canonical XLSX source into a UTF-8 CSV
that SQL Server's BULK INSERT (raw.usp_load_complaints) can ingest verbatim.

Everything is emitted as text (rule: load as NVARCHAR, cast later in Phase 3).
Dates are normalized to ISO YYYY-MM-DD so the Phase 3 cast is deterministic.

Usage:
    python tools/export_xlsx_to_csv.py
"""
import csv
import datetime
import os

import openpyxl

SRC = "data/raw/Consumer_Complaints.xlsx"
DST = "data/staging/complaints.csv"
SHEET = "Data"


def fmt(v):
    if v is None:
        return ""
    if isinstance(v, (datetime.datetime, datetime.date)):
        return v.strftime("%Y-%m-%d")
    return str(v)


def main():
    wb = openpyxl.load_workbook(SRC, read_only=True, data_only=True)
    ws = wb[SHEET]
    os.makedirs(os.path.dirname(DST), exist_ok=True)

    rows = ws.iter_rows(values_only=True)
    header = list(next(rows))

    n = 0
    with open(DST, "w", newline="", encoding="utf-8") as f:
        # QUOTE_MINIMAL + CRLF => RFC4180, readable by BULK INSERT FORMAT='CSV'.
        w = csv.writer(f, quoting=csv.QUOTE_MINIMAL, lineterminator="\r\n")
        w.writerow(header)
        for r in rows:
            w.writerow([fmt(v) for v in r])
            n += 1

    print(f"wrote {n} data rows to {DST}")


if __name__ == "__main__":
    main()
