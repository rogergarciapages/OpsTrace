-- ============================================================
-- OPS-TRACE: RLS Policies — Allow public reads for all tables
-- Run this in Supabase SQL Editor to fix the empty dashboard
-- ============================================================

-- OPTION A: Disable RLS entirely (simplest for internal/private apps)
ALTER TABLE parts            DISABLE ROW LEVEL SECURITY;
ALTER TABLE locations        DISABLE ROW LEVEL SECURITY;
ALTER TABLE logistic_units   DISABLE ROW LEVEL SECURITY;
ALTER TABLE pallets          DISABLE ROW LEVEL SECURITY;
ALTER TABLE pallet_items     DISABLE ROW LEVEL SECURITY;
ALTER TABLE transfers        DISABLE ROW LEVEL SECURITY;
ALTER TABLE transfer_items   DISABLE ROW LEVEL SECURITY;
ALTER TABLE incidents        DISABLE ROW LEVEL SECURITY;
