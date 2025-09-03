-- Script para corrigir incompatibilidade de hash entre frontend e backend
-- O frontend usa um algoritmo de hash simples, não MD5

-- 1. Verificar usuário atual
SELECT 
  'USUÁRIO ATUAL' as etapa,
  name,
  email,
  password as senha_atual,
  is_active
FROM employees 
WHERE email = 'thelo1980@gmail.com';

-- 2. Criar função que replica o algoritmo do frontend
CREATE OR REPLACE FUNCTION frontend_hash(password_text TEXT)
RETURNS TEXT AS $$
DECLARE
  salt_text TEXT := 'barbanegra_salt';
  text_to_hash TEXT := password_text || salt_text;
  hash_value BIGINT := 0;
  char_code INTEGER;
  i INTEGER;
BEGIN
  -- Replicar o algoritmo JavaScript do frontend
  FOR i IN 1..length(text_to_hash) LOOP
    char_code := ascii(substring(text_to_hash from i for 1));
    hash_value := ((hash_value << 5) - hash_value) + char_code;
    hash_value := hash_value & 2147483647; -- Simular 32bit integer
  END LOOP;
  
  -- Converter para hexadecimal (valor absoluto)
  RETURN to_hex(abs(hash_value));
END;
$$ LANGUAGE plpgsql;

-- 3. Testar o hash da senha 'msa198320'
SELECT 
  'TESTE DE HASH FRONTEND' as etapa,
  'msa198320' as senha_original,
  frontend_hash('msa198320') as hash_frontend,
  MD5('msa198320' || 'barbanegra_salt') as hash_md5_antigo;

-- 4. Atualizar senha com o hash correto do frontend
UPDATE employees 
SET 
  password = frontend_hash('msa198320'),
  is_active = true,
  updated_at = NOW()
WHERE email = 'thelo1980@gmail.com';

-- 5. Verificação final
SELECT 
  'RESULTADO FINAL' as etapa,
  name,
  email,
  password as nova_senha_hash,
  frontend_hash('msa198320') as hash_esperado,
  CASE 
    WHEN password = frontend_hash('msa198320') THEN 'HASH CORRETO ✅'
    ELSE 'HASH INCORRETO ❌'
  END as status_hash,
  is_active
FROM employees 
WHERE email = 'thelo1980@gmail.com';

-- 6. Criar usuário se não existir (com hash correto)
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
  frontend_hash('msa198320')
WHERE NOT EXISTS (
  SELECT 1 FROM employees WHERE email = 'thelo1980@gmail.com'
);

-- INSTRUÇÕES:
-- 1. Execute este script no Supabase SQL Editor
-- 2. Agora o hash no banco será compatível com o frontend
-- 3. Teste o login com: thelo1980@gmail.com / msa198320
-- 4. O problema era que o frontend usa um algoritmo diferente do MD5