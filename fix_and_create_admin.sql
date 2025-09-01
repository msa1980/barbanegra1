-- Script para adicionar coluna password e criar usuário administrativo
-- Execute este script no SQL Editor do Supabase Dashboard

-- PASSO 1: Adicionar coluna password se não existir
ALTER TABLE employees ADD COLUMN IF NOT EXISTS password VARCHAR(255);

-- PASSO 2: Remover usuário administrador existente (se houver)
DELETE FROM employees WHERE email = 'thelo1980@gmail.com';

-- PASSO 3: Criar novo usuário administrativo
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

-- PASSO 4: Atualizar senha padrão para outros funcionários (se necessário)
UPDATE employees SET password = 'senha123' WHERE password IS NULL;

-- PASSO 5: Criar índice na coluna email para melhor performance
CREATE INDEX IF NOT EXISTS idx_employees_email ON employees(email);

-- PASSO 6: Verificar se o usuário foi criado corretamente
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
  is_active,
  CASE WHEN password IS NOT NULL THEN 'Sim' ELSE 'Não' END as tem_senha
FROM employees 
WHERE is_active = true
ORDER BY name;

-- Verificar estrutura da tabela
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'employees' 
ORDER BY ordinal_position;