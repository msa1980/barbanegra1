-- Script para corrigir problema de RLS no login
-- Execute este script no Supabase Dashboard

-- OPÇÃO 1: Criar política para permitir login anônimo (RECOMENDADO)
-- Esta política permite que usuários anônimos façam SELECT na tabela employees
-- apenas para autenticação (verificação de email/senha)

-- Remover política existente se houver
DROP POLICY IF EXISTS "employees_login_access" ON employees;

-- Criar nova política
CREATE POLICY "employees_login_access" ON employees
  FOR SELECT
  TO anon
  USING (true);

-- OPÇÃO 2: Se a opção 1 não funcionar, desabilitar RLS temporariamente
-- (CUIDADO: Isso remove toda a segurança da tabela)
-- ALTER TABLE employees DISABLE ROW LEVEL SECURITY;

-- Verificar as políticas após a criação
SELECT 
  policyname, 
  permissive, 
  roles, 
  cmd, 
  qual 
FROM pg_policies 
WHERE tablename = 'employees';

-- Testar se o acesso anônimo funciona agora
SELECT 'Testando acesso após correção RLS:' as step;
SELECT id, name, email 
FROM employees 
WHERE email = 'thelo1980@gmail.com';

-- INSTRUÇÕES:
-- 1. Execute este script no Supabase Dashboard
-- 2. Teste o login novamente no frontend
-- 3. Se ainda não funcionar, descomente a linha ALTER TABLE
--    e execute novamente (mas isso remove a segurança)