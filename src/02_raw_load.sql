/* Phase 1 — Ingesta. Step 02: raw landing table + BULK INSERT loader.
   Run against database: customer_complaints.

   Rule: everything lands as NVARCHAR (no casting here). Casting happens in
   Phase 3 transformation. NVARCHAR(4000) guarantees zero truncation
   (widest observed field = 119 chars). */

IF SCHEMA_ID('raw') IS NULL EXEC('CREATE SCHEMA raw');
GO

IF OBJECT_ID('raw.complaints') IS NOT NULL
    DROP TABLE raw.complaints;
GO

CREATE TABLE raw.complaints (
    complaint_id                 NVARCHAR(4000) NULL,
    submitted_via                NVARCHAR(4000) NULL,
    date_submitted               NVARCHAR(4000) NULL,  -- CFPB received it (per CFPB dictionary)
    date_received                NVARCHAR(4000) NULL,  -- CFPB sent it to the company
    state                        NVARCHAR(4000) NULL,
    product                      NVARCHAR(4000) NULL,
    sub_product                  NVARCHAR(4000) NULL,
    issue                        NVARCHAR(4000) NULL,
    sub_issue                    NVARCHAR(4000) NULL,
    company_public_response      NVARCHAR(4000) NULL,
    company_response_to_consumer NVARCHAR(4000) NULL,
    timely_response              NVARCHAR(4000) NULL
);
GO

/* Loader. @file_path must be an absolute path readable by the SQL Server
   service account (MSSQL$DB001). CSV is produced by
   tools/export_xlsx_to_csv.py (UTF-8, RFC4180, CRLF, ISO dates). */
CREATE OR ALTER PROCEDURE raw.usp_load_complaints
    @file_path NVARCHAR(4000)
AS
BEGIN
    SET NOCOUNT ON;
    TRUNCATE TABLE raw.complaints;

    DECLARE @sql NVARCHAR(MAX) = N'
    BULK INSERT raw.complaints
    FROM ' + QUOTENAME(@file_path, '''') + N'
    WITH (
        FORMAT = ''CSV'',
        FIRSTROW = 2,
        FIELDQUOTE = ''"'',
        FIELDTERMINATOR = '','',
        ROWTERMINATOR = ''0x0d0a'',
        CODEPAGE = ''65001'',
        TABLOCK
    );';

    EXEC sp_executesql @sql;

    RETURN @@ROWCOUNT;
END;
GO

/* Execute the load:
EXEC raw.usp_load_complaints
    @file_path = N'D:\Dev\Projects\customer-complaints-analysis\data\staging\complaints.csv';
*/
