-- =====================================================
-- SCRIPT PARA CORRIGIR SENHAS DOS FUNCIONÁRIOS
-- =====================================================
-- IMPORTANTE: Execute este script no SQL Editor do Supabase Dashboard
-- Vá em: Supabase Dashboard > SQL Editor > New Query

-- 1. Verificar funcionários sem senha
SELECT name, email, 
       CASE 
         WHEN password IS NULL THEN 'SEM SENHA' 
         ELSE 'COM SENHA' 
       END as status
FROM employees 
ORDER BY name;

-- 2. Atualizar senha para Marcelo
UPDATE employees 
SET password = 'senha123' 
WHERE email = 'marcelo@gmail.com' 
  AND password IS NULL;

-- 3. Atualizar senha para Margarida
UPDATE employees 
SET password = 'senha123' 
WHERE email = 'margarida@gmail.com' 
  AND password IS NULL;

-- 4. Verificar se as atualizações funcionaram
SELECT name, email, 
       CASE 
         WHEN password IS NOT NULL THEN 'SENHA DEFINIDA ✓' 
         ELSE 'SEM SENHA ✗' 
       END as status
FROM employees 
WHERE email IN ('marcelo@gmail.com', 'margarida@gmail.com')
ORDER BY name;

-- =====================================================
-- CREDENCIAIS PARA LOGIN APÓS EXECUTAR O SCRIPT:
-- =====================================================
-- Admin Principal:
--   Email: thelo1980@gmail.com
--   Senha: msa198320
--
-- Admin Secundário:
--   Email: admin@salao.com
--   Senha: senha123
--
-- Funcionários (após executar este script):
--   Email: marcelo@gmail.com
--   Senha: senha123
--
--   Email: margarida@gmail.com
--   Senha: senha123
-- =====================================================