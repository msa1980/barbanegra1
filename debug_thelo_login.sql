-- Script para diagnosticar e corrigir login do usuário thelo1980@gmail.com
-- Execute este script no Supabase SQL Editor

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
  MD5('msa198320') as md5_simples,
  MD5('msa198320' || 'barbanegra_salt') as md5_com_salt,
  encode(digest('msa198320', 'sha256'), 'hex') as sha256_simples,
  encode(digest('msa198320' || 'barbanegra_salt', 'sha256'), 'hex') as sha256_com_salt;

-- 3. Verificar qual hash corresponde à senha atual no banco
SELECT 
  'COMPARAÇÃO DE HASH' as etapa,
  email,
  password as hash_no_banco,
  CASE 
    WHEN password = MD5('msa198320') THEN 'MD5 SIMPLES ✓'
    WHEN password = MD5('msa198320' || 'barbanegra_salt') THEN 'MD5 COM SALT ✓'
    WHEN password = encode(digest('msa198320', 'sha256'), 'hex') THEN 'SHA256 SIMPLES ✓'
    WHEN password = encode(digest('msa198320' || 'barbanegra_salt', 'sha256'), 'hex') THEN 'SHA256 COM SALT ✓'
    ELSE 'NENHUM HASH CORRESPONDE ❌'
  END as tipo_hash_encontrado
FROM employees 
WHERE email = 'thelo1980@gmail.com';

-- 4. Atualizar com o hash correto (MD5 com salt)
UPDATE employees 
SET 
  password = MD5('msa198320' || 'barbanegra_salt'),
  is_active = true,
  updated_at = NOW()
WHERE email = 'thelo1980@gmail.com';

-- 5. Verificação final
SELECT 
  'VERIFICAÇÃO FINAL' as etapa,
  name,
  email,
  password as nova_senha_hash,
  MD5('msa198320' || 'barbanegra_salt') as hash_esperado,
  CASE 
    WHEN password = MD5('msa198320' || 'barbanegra_salt') THEN 'SENHA CORRETA ✅'
    ELSE 'SENHA INCORRETA ❌'
  END as status_final,
  is_active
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
  MD5('msa198320' || 'barbanegra_salt')
WHERE NOT EXISTS (
  SELECT 1 FROM employees WHERE email = 'thelo1980@gmail.com'
);

-- INSTRUÇÕES:
-- 1. Execute este script completo no Supabase SQL Editor
-- 2. Observe os resultados de cada etapa
-- 3. Após executar, tente fazer login com:
--    Email: thelo1980@gmail.com
--    Senha: msa198320
-- 4. Se ainda não funcionar, use o componente "Teste Simples de Login" na página de funcionários