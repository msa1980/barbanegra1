-- Script simples para remover e recriar usuário administrativo
-- Este script deve ser executado no SQL Editor do Supabase Dashboard

-- PASSO 1: Remover usuário administrador existente
DELETE FROM employees WHERE email = 'thelo1980@gmail.com';

-- PASSO 2: Criar novo usuário administrativo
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

-- PASSO 3: Verificar se o usuário foi criado corretamente
SELECT 
  id,
  name,
  email,
  position,
  password,
  is_active,
  created_at
FROM employees 
WHERE email = 'thelo1980@gmail.com';

-- Verificar todos os funcionários ativos
SELECT 
  name,
  email,
  position,
  is_active
FROM employees 
WHERE is_active = true
ORDER BY name;