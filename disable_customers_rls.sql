-- Desabilitar Row Level Security em todas as tabelas necessárias
-- Execute este comando no painel SQL do Supabase ou via CLI

-- Desabilitar RLS nas tabelas principais
ALTER TABLE customers DISABLE ROW LEVEL SECURITY;
ALTER TABLE appointments DISABLE ROW LEVEL SECURITY;
ALTER TABLE employees DISABLE ROW LEVEL SECURITY;
ALTER TABLE services DISABLE ROW LEVEL SECURITY;
ALTER TABLE products DISABLE ROW LEVEL SECURITY;
ALTER TABLE financial_transactions DISABLE ROW LEVEL SECURITY;
ALTER TABLE loyalty_customers DISABLE ROW LEVEL SECURITY;
ALTER TABLE reward_redemptions DISABLE ROW LEVEL SECURITY;

-- Verificar se o RLS foi desabilitado em todas as tabelas
SELECT tablename, rowsecurity FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN ('customers', 'appointments', 'employees', 'services', 'products', 'financial_transactions', 'loyalty_customers', 'reward_redemptions')
ORDER BY tablename;