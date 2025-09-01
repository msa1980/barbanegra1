-- =====================================================
-- SCRIPT DE DIAGNÓSTICO PARA PROBLEMA DE LOGIN
-- =====================================================
-- Execute este script no SQL Editor do Supabase Dashboard
-- para diagnosticar o problema de login do administrador

-- 1. Verificar se a tabela employees existe
SELECT EXISTS (
  SELECT FROM information_schema.tables 
  WHERE table_schema = 'public' 
  AND table_name = 'employees'
) as tabela_employees_existe;

-- 2. Verificar se a coluna password existe na tabela employees
SELECT EXISTS (
  SELECT FROM information_schema.columns 
  WHERE table_name = 'employees' 
  AND column_name = 'password'
) as coluna_password_existe;

-- 3. Verificar estrutura completa da tabela employees
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'employees' 
ORDER BY ordinal_position;

-- 4. Verificar se o usuário thelo1980@gmail.com existe
SELECT 
  id,
  name,
  email,
  position,
  is_active,
  CASE 
    WHEN password IS NOT NULL THEN 'TEM SENHA' 
    ELSE 'SEM SENHA' 
  END as status_senha,
  created_at
FROM employees 
WHERE email = 'thelo1980@gmail.com';

-- 5. Listar todos os funcionários ativos
SELECT 
  id,
  name,
  email,
  position,
  is_active,
  CASE 
    WHEN password IS NOT NULL THEN 'TEM SENHA' 
    ELSE 'SEM SENHA' 
  END as status_senha
FROM employees 
WHERE is_active = true
ORDER BY name;

-- 6. Verificar se existem políticas RLS que podem estar bloqueando
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies 
WHERE tablename = 'employees';

-- 7. Verificar se RLS está habilitado na tabela employees
SELECT 
  schemaname,
  tablename,
  rowsecurity
FROM pg_tables 
WHERE tablename = 'employees';

-- =====================================================
-- INSTRUÇÕES:
-- =====================================================
-- 1. Execute este script completo no Supabase Dashboard
-- 2. Analise os resultados de cada consulta
-- 3. Se a coluna password não existir, execute fix_and_create_admin.sql
-- 4. Se o usuário não existir, execute fix_and_create_admin.sql
-- 5. Se houver problemas de RLS, pode ser necessário ajustar as políticas
-- =====================================================