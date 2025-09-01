-- Script para debug do problema de login
-- Execute este script no Supabase Dashboard para verificar o problema

-- 1. Verificar se o usuário existe
SELECT 'Verificando usuário existente:' as step;
SELECT id, name, email, password, role, is_active 
FROM employees 
WHERE email = 'thelo1980@gmail.com';

-- 2. Testar a query exata que o frontend está fazendo
SELECT 'Testando query do frontend:' as step;
SELECT id, name, email, password
FROM employees 
WHERE email = 'thelo1980@gmail.com' 
AND password = 'msa198320';

-- 3. Verificar se há problemas de encoding ou espaços
SELECT 'Verificando encoding e espaços:' as step;
SELECT 
  email,
  password,
  LENGTH(password) as password_length,
  LENGTH(TRIM(password)) as trimmed_length,
  ASCII(SUBSTRING(password, 1, 1)) as first_char_ascii,
  ASCII(SUBSTRING(password, LENGTH(password), 1)) as last_char_ascii
FROM employees 
WHERE email = 'thelo1980@gmail.com';

-- 4. Verificar políticas RLS (Row Level Security)
SELECT 'Verificando RLS:' as step;
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'employees';

-- 5. Verificar permissões da tabela
SELECT 'Verificando permissões:' as step;
SELECT grantee, privilege_type 
FROM information_schema.role_table_grants 
WHERE table_name = 'employees' 
AND grantee = 'anon';

-- Credenciais para teste:
-- Email: thelo1980@gmail.com
-- Senha: msa198320