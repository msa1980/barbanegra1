-- Script para recriar o usuário administrador com senha limpa
-- Execute este script no Supabase Dashboard

-- 1. Remover o usuário existente
DELETE FROM employees WHERE email = 'thelo1980@gmail.com';

-- 2. Recriar o usuário administrador com dados limpos
INSERT INTO employees (
  id,
  name,
  email,
  password,
  position,
  phone,
  is_active,
  created_at,
  updated_at
) VALUES (
  gen_random_uuid(),
  'Administrador',
  'thelo1980@gmail.com',
  'msa198320',
  'Administrador',
  '(11) 99999-9999',
  true,
  NOW(),
  NOW()
);

-- 3. Verificar se foi criado corretamente
SELECT 
  id,
  name,
  email,
  password,
  LENGTH(password) as password_length,
  position,
  is_active,
  created_at
FROM employees 
WHERE email = 'thelo1980@gmail.com';

-- 4. Testar comparação de senha
SELECT 
  email,
  password,
  CASE 
    WHEN password = 'msa198320' THEN 'SENHA CORRETA'
    ELSE 'SENHA INCORRETA'
  END as teste_senha
FROM employees 
WHERE email = 'thelo1980@gmail.com';

SELECT 'Usuário administrador recriado com sucesso!' as status;