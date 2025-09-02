-- Script para criar dados de teste para os relatórios
-- Execute este script no Supabase para gerar dados de teste

-- Primeiro, vamos verificar se já existem dados
SELECT 'appointments' as tabela, COUNT(*) as total FROM appointments
UNION ALL
SELECT 'customers' as tabela, COUNT(*) as total FROM customers
UNION ALL
SELECT 'services' as tabela, COUNT(*) as total FROM services
UNION ALL
SELECT 'employees' as tabela, COUNT(*) as total FROM employees;

-- Se não houver dados suficientes, execute os comandos abaixo:

-- 1. Inserir clientes de teste (se não existirem)
INSERT INTO customers (name, email, phone, created_at) 
SELECT * FROM (
  VALUES 
    ('João Silva', 'joao@email.com', '11999999001', NOW() - INTERVAL '60 days'),
    ('Maria Santos', 'maria@email.com', '11999999002', NOW() - INTERVAL '45 days'),
    ('Pedro Costa', 'pedro@email.com', '11999999003', NOW() - INTERVAL '30 days'),
    ('Ana Oliveira', 'ana@email.com', '11999999004', NOW() - INTERVAL '20 days'),
    ('Carlos Lima', 'carlos@email.com', '11999999005', NOW() - INTERVAL '10 days'),
    ('Lucia Ferreira', 'lucia@email.com', '11999999006', NOW() - INTERVAL '5 days')
) AS v(name, email, phone, created_at)
WHERE NOT EXISTS (
  SELECT 1 FROM customers WHERE email = v.email
);

-- 2. Inserir funcionários de teste (se não existirem)
INSERT INTO employees (name, email, phone, role, salary, created_at)
SELECT * FROM (
  VALUES 
    ('Barbeiro João', 'barbeiro1@salon.com', '11888888001', 'barbeiro', 3000.00, NOW() - INTERVAL '90 days'),
    ('Barbeiro Pedro', 'barbeiro2@salon.com', '11888888002', 'barbeiro', 2800.00, NOW() - INTERVAL '80 days')
) AS v(name, email, phone, role, salary, created_at)
WHERE NOT EXISTS (
  SELECT 1 FROM employees WHERE email = v.email
);

-- 3. Inserir serviços de teste (se não existirem)
INSERT INTO services (name, description, price, duration, active, created_at)
SELECT * FROM (
  VALUES 
    ('Corte Masculino', 'Corte de cabelo masculino tradicional', 35.00, 30, true, NOW() - INTERVAL '100 days'),
    ('Barba', 'Aparar e modelar barba', 25.00, 20, true, NOW() - INTERVAL '100 days'),
    ('Corte + Barba', 'Pacote completo corte e barba', 55.00, 45, true, NOW() - INTERVAL '100 days'),
    ('Sobrancelha', 'Design de sobrancelha masculina', 15.00, 15, true, NOW() - INTERVAL '100 days'),
    ('Lavagem', 'Lavagem e hidratação capilar', 20.00, 20, true, NOW() - INTERVAL '100 days')
) AS v(name, description, price, duration, active, created_at)
WHERE NOT EXISTS (
  SELECT 1 FROM services WHERE name = v.name
);

-- 4. Criar agendamentos de teste para os últimos 60 dias
-- Primeiro, vamos pegar os IDs necessários
WITH customer_ids AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY created_at) as rn FROM customers LIMIT 6
),
employee_ids AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY created_at) as rn FROM employees LIMIT 2
),
service_ids AS (
  SELECT id, name, price, ROW_NUMBER() OVER (ORDER BY created_at) as rn FROM services LIMIT 5
)

-- Inserir agendamentos de teste
INSERT INTO appointments (
  customer_id, 
  employee_id, 
  appointment_date, 
  start_time, 
  end_time, 
  status, 
  total_price,
  created_at
)
SELECT 
  c.id,
  e.id,
  (CURRENT_DATE - (random() * 60)::int) as appointment_date,
  '09:00'::time + (floor(random() * 8) * interval '1 hour') as start_time,
  '09:30'::time + (floor(random() * 8) * interval '1 hour') as end_time,
  CASE 
    WHEN random() < 0.7 THEN 'concluido'
    WHEN random() < 0.85 THEN 'agendado'
    WHEN random() < 0.95 THEN 'cancelado'
    ELSE 'nao_compareceu'
  END as status,
  (20 + random() * 60)::numeric(10,2) as total_price,
  NOW() - (random() * interval '60 days') as created_at
FROM 
  customer_ids c
  CROSS JOIN employee_ids e
  CROSS JOIN generate_series(1, 5) as series
WHERE NOT EXISTS (
  SELECT 1 FROM appointments 
  WHERE customer_id = c.id 
    AND employee_id = e.id 
    AND appointment_date = (CURRENT_DATE - (random() * 60)::int)
)
LIMIT 50;

-- 5. Inserir appointment_services para os agendamentos criados
WITH recent_appointments AS (
  SELECT id, total_price FROM appointments 
  WHERE created_at > NOW() - INTERVAL '1 hour'
  ORDER BY created_at DESC
  LIMIT 50
),
service_data AS (
  SELECT id, price FROM services WHERE active = true
)
INSERT INTO appointment_services (appointment_id, service_id)
SELECT 
  ra.id,
  sd.id
FROM recent_appointments ra
CROSS JOIN service_data sd
WHERE random() < 0.6  -- 60% chance de cada serviço ser adicionado
LIMIT 100;

-- 6. Verificar os dados criados
SELECT 
  'Resumo dos dados criados' as info,
  (
    SELECT COUNT(*) FROM appointments 
    WHERE created_at > NOW() - INTERVAL '1 hour'
  ) as novos_agendamentos,
  (
    SELECT COUNT(*) FROM appointment_services 
    WHERE appointment_id IN (
      SELECT id FROM appointments 
      WHERE created_at > NOW() - INTERVAL '1 hour'
    )
  ) as novos_appointment_services;

-- 7. Verificar agendamentos concluídos com receita
SELECT 
  DATE_TRUNC('week', a.appointment_date) as semana,
  COUNT(*) as agendamentos_concluidos,
  SUM(a.total_price) as receita_total_price,
  SUM(s.price) as receita_services
FROM appointments a
LEFT JOIN appointment_services aps ON a.id = aps.appointment_id
LEFT JOIN services s ON aps.service_id = s.id
WHERE a.status = 'concluido' 
  AND a.appointment_date >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY DATE_TRUNC('week', a.appointment_date)
ORDER BY semana DESC;

-- 8. Verificar estatísticas gerais
SELECT 
  'Estatísticas Gerais' as categoria,
  (
    SELECT COUNT(*) FROM appointments 
    WHERE appointment_date >= CURRENT_DATE - INTERVAL '30 days'
  ) as agendamentos_30_dias,
  (
    SELECT COUNT(*) FROM appointments 
    WHERE status = 'concluido' 
      AND appointment_date >= CURRENT_DATE - INTERVAL '30 days'
  ) as concluidos_30_dias,
  (
    SELECT SUM(total_price) FROM appointments 
    WHERE status = 'concluido' 
      AND appointment_date >= CURRENT_DATE - INTERVAL '30 days'
  ) as receita_30_dias;