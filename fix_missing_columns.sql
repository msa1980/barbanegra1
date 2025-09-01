-- Script para corrigir colunas faltantes nas tabelas
-- Execute este script no Supabase Dashboard

-- 1. Adicionar coluna 'schedule' na tabela employees
-- Esta coluna armazenará o horário de trabalho do funcionário
ALTER TABLE employees 
ADD COLUMN IF NOT EXISTS schedule JSONB DEFAULT '{}'::jsonb;

-- 2. Adicionar coluna 'duration_minutes' na tabela services
-- Esta coluna será baseada na coluna 'duration' existente
ALTER TABLE services 
ADD COLUMN IF NOT EXISTS duration_minutes INTEGER;

-- 3. Copiar valores da coluna 'duration' para 'duration_minutes'
-- Assumindo que 'duration' já está em minutos
UPDATE services 
SET duration_minutes = duration 
WHERE duration_minutes IS NULL;

-- 4. Definir valor padrão para duration_minutes
ALTER TABLE services 
ALTER COLUMN duration_minutes SET DEFAULT 30;

-- 5. Atualizar schedule padrão para funcionários existentes
-- Horário padrão: Segunda a Sexta, 9h às 18h
UPDATE employees 
SET schedule = '{
  "monday": {"start": "09:00", "end": "18:00", "active": true},
  "tuesday": {"start": "09:00", "end": "18:00", "active": true},
  "wednesday": {"start": "09:00", "end": "18:00", "active": true},
  "thursday": {"start": "09:00", "end": "18:00", "active": true},
  "friday": {"start": "09:00", "end": "18:00", "active": true},
  "saturday": {"start": "09:00", "end": "14:00", "active": false},
  "sunday": {"start": "09:00", "end": "14:00", "active": false}
}'::jsonb
WHERE schedule IS NULL OR schedule = '{}'::jsonb;

-- 6. Verificar as alterações
SELECT 'Verificando colunas da tabela employees:' as step;
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'employees' 
AND column_name IN ('schedule', 'working_hours')
ORDER BY column_name;

SELECT 'Verificando colunas da tabela services:' as step;
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'services' 
AND column_name IN ('duration', 'duration_minutes')
ORDER BY column_name;

-- 7. Testar dados atualizados
SELECT 'Testando dados dos funcionários:' as step;
SELECT name, email, 
       CASE WHEN schedule IS NOT NULL THEN 'SCHEDULE DEFINIDO' ELSE 'SEM SCHEDULE' END as schedule_status
FROM employees 
LIMIT 3;

SELECT 'Testando dados dos serviços:' as step;
SELECT name, duration, duration_minutes 
FROM services 
LIMIT 3;

-- INSTRUÇÕES:
-- 1. Execute este script no Supabase Dashboard
-- 2. Aguarde alguns minutos para o cache do schema ser atualizado
-- 3. Teste novamente o frontend
-- 4. Se ainda houver problemas de cache, reinicie o servidor de desenvolvimento