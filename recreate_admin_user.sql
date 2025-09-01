-- Script para remover e recriar usuário administrativo no Supabase Auth
-- Este script deve ser executado no SQL Editor do Supabase Dashboard

-- PASSO 1: Remover registros existentes do usuário administrador

-- Remover da tabela auth.identities
DELETE FROM auth.identities 
WHERE user_id IN (
  SELECT id FROM auth.users WHERE email = 'thelo1980@gmail.com'
);

-- Remover da tabela auth.users
DELETE FROM auth.users WHERE email = 'thelo1980@gmail.com';

-- Remover da tabela employees
DELETE FROM employees WHERE email = 'thelo1980@gmail.com';

-- PASSO 2: Criar novo usuário administrativo

-- Primeiro, criar o funcionário na tabela employees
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
  'msa198320'
);

-- Inserir usuário na tabela auth.users
INSERT INTO auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  invited_at,
  confirmation_token,
  confirmation_sent_at,
  recovery_token,
  recovery_sent_at,
  email_change_token_new,
  email_change,
  email_change_sent_at,
  last_sign_in_at,
  raw_app_meta_data,
  raw_user_meta_data,
  is_super_admin,
  created_at,
  updated_at,
  phone,
  phone_confirmed_at,
  phone_change,
  phone_change_token,
  phone_change_sent_at,
  email_change_token_current,
  email_change_confirm_status,
  banned_until,
  reauthentication_token,
  reauthentication_sent_at,
  is_sso_user,
  deleted_at
) VALUES (
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  'thelo1980@gmail.com',
  crypt('msa198320', gen_salt('bf')), -- senha: msa198320
  NOW(),
  NULL,
  '',
  NULL,
  '',
  NULL,
  '',
  '',
  NULL,
  NULL,
  '{"provider": "email", "providers": ["email"]}',
  '{}',
  FALSE,
  NOW(),
  NOW(),
  NULL,
  NULL,
  '',
  '',
  NULL,
  '',
  0,
  NULL,
  '',
  NULL,
  FALSE,
  NULL
);

-- Inserir identidade na tabela auth.identities
INSERT INTO auth.identities (
  id,
  provider_id,
  user_id,
  identity_data,
  provider,
  last_sign_in_at,
  created_at,
  updated_at
) VALUES (
  gen_random_uuid(),
  (SELECT id FROM auth.users WHERE email = 'thelo1980@gmail.com'),
  (SELECT id FROM auth.users WHERE email = 'thelo1980@gmail.com'),
  ('{"sub": "' || (SELECT id FROM auth.users WHERE email = 'thelo1980@gmail.com') || '", "email": "thelo1980@gmail.com"}')::jsonb,
  'email',
  NOW(),
  NOW(),
  NOW()
);

-- PASSO 3: Verificar se o usuário foi criado corretamente
SELECT 
  u.email,
  u.email_confirmed_at,
  u.created_at,
  e.name,
  e.position,
  e.password
FROM auth.users u
JOIN employees e ON u.email = e.email
WHERE u.email = 'thelo1980@gmail.com';

-- Verificar se a identidade foi criada
SELECT 
  i.provider,
  i.identity_data,
  i.created_at
FROM auth.identities i
JOIN auth.users u ON i.user_id = u.id
WHERE u.email = 'thelo1980@gmail.com';