-- Script para corrigir políticas RLS da tabela employees
-- Execute este script no Supabase Dashboard

-- 1. Verificar políticas RLS atuais
SELECT 'Políticas RLS atuais para employees:' as step;
SELECT 
  policyname, 
  permissive, 
  roles, 
  cmd, 
  qual 
FROM pg_policies 
WHERE tablename = 'employees';

-- 2. Remover políticas existentes se houver
DROP POLICY IF EXISTS "employees_insert_policy" ON employees;
DROP POLICY IF EXISTS "employees_update_policy" ON employees;
DROP POLICY IF EXISTS "employees_delete_policy" ON employees;

-- 3. Criar política para permitir INSERT de funcionários
-- Permite que usuários autenticados insiram novos funcionários
CREATE POLICY "employees_insert_policy" ON employees
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- 4. Criar política para permitir UPDATE de funcionários
-- Permite que usuários autenticados atualizem funcionários
CREATE POLICY "employees_update_policy" ON employees
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- 5. Criar política para permitir DELETE de funcionários
-- Permite que usuários autenticados deletem funcionários
CREATE POLICY "employees_delete_policy" ON employees
  FOR DELETE
  TO authenticated
  USING (true);

-- 5. Verificar se as políticas foram criadas
SELECT 'Políticas RLS após correção:' as step;
SELECT 
  policyname, 
  permissive, 
  roles, 
  cmd, 
  qual 
FROM pg_policies 
WHERE tablename = 'employees'
ORDER BY policyname;

-- 6. Testar inserção de funcionário (simulação)
SELECT 'Testando estrutura da tabela employees:' as step;
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'employees'
AND column_name IN ('name', 'email', 'phone', 'position', 'schedule', 'is_active')
ORDER BY column_name;

-- INSTRUÇÕES:
-- 1. Execute este script no Supabase Dashboard
-- 2. Teste novamente a criação/edição de funcionários no frontend
-- 3. Se ainda houver problemas, verifique se o usuário está autenticado
-- 4. Considere desabilitar RLS temporariamente se necessário:
--    ALTER TABLE employees DISABLE ROW LEVEL SECURITY;