-- Script completo para diagnosticar e corrigir login do usuário thelo1980@gmail.com
-- Execute este script no Supabase SQL Editor

-- 0. Ativar extensão pgcrypto (necessária para SHA256)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Verificar se o usuário existe
SELECT 
  'VERIFICAÇÃO DO USUÁRIO' as etapa,
  name,
  email,
  position,
  is_active,
  password,
  CASE 
    WHEN password IS NULL THEN 'SEM SENHA'
    WHEN password = '' THEN 'SENHA VAZIA'
    ELSE 'SENHA DEFINIDA'
  END as status_senha
FROM employees 
WHERE email = 'thelo1980@gmail.com';

-- 2. Testar diferentes tipos de hash para a senha 'msa198320'
SELECT 
  'TESTE DE HASH' as etapa,
  'msa198320' as senha_original,
  'msa198320' as texto_puro,
  MD5('msa198320') as md5_simples,
  MD5('msa198320' || 'barbanegra_salt') as md5_com_salt,
  encode(digest('msa198320', 'sha256'), 'hex') as sha256_simples,
  encode(digest('msa198320' || 'barbanegra_salt', 'sha256'), 'hex') as sha256_com_salt;

-- 3. Verificar qual formato corresponde à senha atual no banco
SELECT 
  'COMPARAÇÃO DE HASH' as etapa,
  email,
  password as hash_no_banco,
  CASE 
    WHEN password = 'msa198320' THEN 'TEXTO PURO ✓'
    WHEN password = MD5('msa198320') THEN 'MD5 SIMPLES ✓'
    WHEN password = MD5('msa198320' || 'barbanegra_salt') THEN 'MD5 COM SALT ✓'
    WHEN password = encode(digest('msa198320', 'sha256'), 'hex') THEN 'SHA256 SIMPLES ✓'
    WHEN password = encode(digest('msa198320' || 'barbanegra_salt', 'sha256'), 'hex') THEN 'SHA256 COM SALT ✓'
    ELSE 'NENHUM FORMATO CORRESPONDE ❌'
  END as tipo_hash_encontrado
FROM employees 
WHERE email = 'thelo1980@gmail.com';

-- 4a. OPÇÃO 1: Atualizar com senha em texto puro (mais comum)
UPDATE employees 
SET 
  password = 'msa198320',
  is_active = true,
  updated_at = NOW()
WHERE email = 'thelo1980@gmail.com';

-- 4b. OPÇÃO 2: Se a opção 1 não funcionar, descomente e rode esta (MD5 com salt)
-- UPDATE employees 
-- SET 
--   password = MD5('msa198320' || 'barbanegra_salt'),
--   is_active = true,
--   updated_at = NOW()
-- WHERE email = 'thelo1980@gmail.com';

-- 5. Verificação após atualização
SELECT 
  'VERIFICAÇÃO APÓS UPDATE' as etapa,
  name,
  email,
  password as senha_atual,
  is_active,
  CASE 
    WHEN password = 'msa198320' THEN 'TEXTO PURO ✅'
    WHEN password = MD5('msa198320' || 'barbanegra_salt') THEN 'MD5 COM SALT ✅'
    ELSE 'OUTRO FORMATO'
  END as formato_senha
FROM employees 
WHERE email = 'thelo1980@gmail.com';

-- 6. Criar usuário se não existir
INSERT INTO employees (
  name,
  email,
  position,
  phone,
  hire_date,
  salary,
  commission_rate,
  is_active,
  password
) 
SELECT 
  'Thelo Admin',
  'thelo1980@gmail.com',
  'Administrador',
  '(11) 99999-9999',
  CURRENT_DATE,
  5000.00,
  0.10,
  true,
  'msa198320'  -- Começando com texto puro
WHERE NOT EXISTS (
  SELECT 1 FROM employees WHERE email = 'thelo1980@gmail.com'
);

-- 7. Verificação final
SELECT 
  'RESULTADO FINAL' as etapa,
  name,
  email,
  password,
  is_active,
  'Tente fazer login agora com: thelo1980@gmail.com / msa198320' as instrucao
FROM employees 
WHERE email = 'thelo1980@gmail.com';

-- INSTRUÇÕES DE USO:
-- 1. Execute este script completo no Supabase SQL Editor
-- 2. Observe o resultado da etapa 3 (COMPARAÇÃO DE HASH)
-- 3. O script primeiro tenta com senha em texto puro (mais comum)
-- 4. Se não funcionar, descomente a OPÇÃO 2 e rode novamente
-- 5. Teste o login com: thelo1980@gmail.com / msa198320
-- 6. Se ainda não funcionar, use o componente "Teste Simples de Login" na página de funcionários