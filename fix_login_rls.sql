-- Script para resolver problema de login desabilitando RLS temporariamente
-- Execute este script no Supabase Dashboard

-- 1. Desabilitar RLS na tabela employees temporariamente
ALTER TABLE employees DISABLE ROW LEVEL SECURITY;

-- 2. Verificar se o usuário existe e a senha está correta
SELECT 
  id,
  name,
  email,
  password,
  position,
  is_active,
  created_at
FROM employees 
WHERE email = 'thelo1980@gmail.com';

-- 3. Se necessário, atualizar a senha do administrador
UPDATE employees 
SET password = 'msa198320'
WHERE email = 'thelo1980@gmail.com';

-- 4. Verificar a atualização
SELECT 
  email,
  password,
  LENGTH(password) as password_length
FROM employees 
WHERE email = 'thelo1980@gmail.com';

-- 5. Reabilitar RLS após o teste (OPCIONAL - execute apenas se quiser reativar)
-- ALTER TABLE employees ENABLE ROW LEVEL SECURITY;

-- 6. Verificar status do RLS
SELECT 
  schemaname,
  tablename,
  rowsecurity
FROM pg_tables 
WHERE tablename = 'employees';

SELECT 'Script executado com sucesso! Tente fazer login novamente.' as status;