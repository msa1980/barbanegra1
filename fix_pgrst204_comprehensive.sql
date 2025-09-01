-- Comprehensive fix for PGRST204 error
-- This script addresses PostgREST schema cache issues

-- 1. Verify the employees table structure
SELECT 'Checking employees table structure...' as status;
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'employees' AND table_schema = 'public'
ORDER BY ordinal_position;

-- 2. Force PostgREST schema reload (multiple methods)
SELECT 'Forcing PostgREST schema reload...' as status;
NOTIFY pgrst, 'reload schema';
NOTIFY pgrst, 'reload config';

-- 3. Check RLS policies
SELECT 'Checking RLS policies...' as status;
SELECT tablename, policyname, permissive, roles, cmd, qual 
FROM pg_policies 
WHERE tablename = 'employees';

-- 4. Verify table permissions
SELECT 'Checking table permissions...' as status;
SELECT grantee, privilege_type 
FROM information_schema.role_table_grants 
WHERE table_name = 'employees' AND table_schema = 'public';

-- 5. Check if there are any triggers that might interfere
SELECT 'Checking triggers...' as status;
SELECT trigger_name, event_manipulation, action_timing 
FROM information_schema.triggers 
WHERE event_object_table = 'employees';

-- 6. Verify current employees data
SELECT 'Current employees count...' as status;
SELECT COUNT(*) as total_employees FROM employees;

-- 7. Test a simple select with position column
SELECT 'Testing position column access...' as status;
SELECT id, name, position FROM employees LIMIT 1;

-- 8. Final schema reload
SELECT 'Final schema reload...' as status;
NOTIFY pgrst, 'reload schema';

SELECT 'Fix completed. Please restart your development server.' as final_message;