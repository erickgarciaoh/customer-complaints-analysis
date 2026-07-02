/* Phase 1 — Ingesta. Step 01: project database.
   Idempotent: safe to re-run. */
IF DB_ID('customer_complaints') IS NULL
    CREATE DATABASE customer_complaints;
GO
