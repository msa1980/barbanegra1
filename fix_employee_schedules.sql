-- Script para corrigir horários dos funcionários com dados malformados
-- Execute este script no Supabase Dashboard SQL Editor

-- Corrigir horários da Ana Costa e Margarida Santos
UPDATE employees 
SET schedule = '{
  "segunda": {"open": "09:00", "close": "18:00", "closed": false},
  "terca": {"open": "09:00", "close": "18:00", "closed": false},
  "quarta": {"open": "09:00", "close": "18:00", "closed": false},
  "quinta": {"open": "09:00", "close": "18:00", "closed": false},
  "sexta": {"open": "09:00", "close": "18:00", "closed": false},
  "sabado": {"open": "09:00", "close": "16:00", "closed": false},
  "domingo": {"open": "10:00", "close": "14:00", "closed": true}
}'::jsonb 
WHERE name IN ('Ana Costa', 'Margarida Santos');

-- Verificar se a correção foi aplicada
SELECT name, schedule 
FROM employees 
WHERE name IN ('Ana Costa', 'Margarida Santos');

-- Verificar todos os funcionários ativos
SELECT name, 
       schedule->'segunda'->>'open' as segunda_open,
       schedule->'segunda'->>'close' as segunda_close
FROM employees 
WHERE is_active = true;