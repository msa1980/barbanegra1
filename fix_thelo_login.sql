-- Script para corrigir o login do usuário thelo1980@gmail.com
-- Execute este script no Supabase SQL Editor

-- 1. Verificar se o usuário existe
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

-- 2. Se não existir, criar o usuário
INSERT INTO employees (
  name,
  email,
  phone,
  position,
  hire_date,
  salary,
  commission_rate,
  specialties,
  schedule,
  is_active,
  password
) VALUES (
  'Administrador',
  'thelo1980@gmail.com',
  '(11) 99999-9999',
  'Gerente',
  CURRENT_DATE,
  5000.00,
  0.10,
  ARRAY['Administração'],
  '{"monday": {"start": "08:00", "end": "18:00"}, "tuesday": {"start": "08:00", "end": "18:00"}, "wednesday": {"start": "08:00", "end": "18:00"}, "thursday": {"start": "08:00", "end": "18:00"}, "friday": {"start": "08:00", "end": "18:00"}, "saturday": {"start": "08:00", "end": "14:00"}}',
  true,
  MD5('msa198320' || 'barbanegra_salt')
)
ON CONFLICT (email) DO UPDATE SET
  password = MD5('msa198320' || 'barbanegra_salt'),
  is_active = true,
  updated_at = NOW();

-- 3. Verificar o hash da senha
SELECT 
  email,
  password as senha_no_banco,
  MD5('msa198320' || 'barbanegra_salt') as hash_esperado,
  CASE 
    WHEN password = MD5('msa198320' || 'barbanegra_salt') THEN 'SENHA CORRETA'
    ELSE 'SENHA INCORRETA'
  END as status_senha
FROM employees 
WHERE email = 'thelo1980@gmail.com';

-- 4. Atualizar senha com hash correto (se necessário)
UPDATE employees 
SET password = MD5('msa198320' || 'barbanegra_salt')
WHERE email = 'thelo1980@gmail.com';

-- 5. Verificação final
SELECT 
  'Usuário configurado com sucesso!' as status,
  name,
  email,
  position,
  is_active,
  CASE 
    WHEN password = MD5('msa198320' || 'barbanegra_salt') THEN 'Hash correto'
    ELSE 'Hash incorreto'
  END as senha_status
FROM employees 
WHERE email = 'thelo1980@gmail.com';

-- INSTRUÇÕES:
-- 1. Execute este script no Supabase SQL Editor
-- 2. Após executar, tente fazer login com:
--    Email: thelo1980@gmail.com
--    Senha: msa198320
-- 3. Se ainda não funcionar, use o componente DebugLogin na página de funcionários