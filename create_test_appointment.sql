-- Script para criar agendamento de teste
-- Execute este script no Supabase SQL Editor

-- 1. Primeiro, verificar se o cliente já existe
SELECT id, name, email FROM customers WHERE email = 'thelo1980@gmail.com';

-- 2. Se não existir, criar o cliente (ajuste o email conforme necessário)
INSERT INTO customers (name, email, phone, created_at, updated_at)
VALUES (
    'Thelo Teste',
    'thelo1980@gmail.com',
    '(11) 99999-9999',
    NOW(),
    NOW()
)
ON CONFLICT (email) DO UPDATE SET
    name = EXCLUDED.name,
    phone = EXCLUDED.phone,
    updated_at = NOW()
RETURNING id, name, email;

-- 3. Verificar se existe pelo menos um funcionário
SELECT id, name FROM employees WHERE is_active = true LIMIT 1;

-- 4. Se não existir funcionário, criar um de teste
INSERT INTO employees (name, email, phone, is_active, created_at, updated_at)
VALUES (
    'Funcionário Teste',
    'funcionario@teste.com',
    '(11) 88888-8888',
    true,
    NOW(),
    NOW()
)
ON CONFLICT (email) DO UPDATE SET
    name = EXCLUDED.name,
    is_active = true,
    updated_at = NOW()
RETURNING id, name;

-- 5. Verificar se existe pelo menos um serviço
SELECT id, name, price FROM services WHERE is_active = true LIMIT 1;

-- 6. Se não existir serviço, criar um de teste
INSERT INTO services (name, description, price, duration_minutes, is_active, created_at, updated_at)
VALUES (
    'Corte de Cabelo Teste',
    'Serviço de teste para agendamento',
    50.00,
    60,
    true,
    NOW(),
    NOW()
)
ON CONFLICT (name) DO UPDATE SET
    price = EXCLUDED.price,
    duration_minutes = EXCLUDED.duration_minutes,
    is_active = true,
    updated_at = NOW()
RETURNING id, name, price;

-- 7. Criar agendamento de teste
-- Substitua os IDs pelos valores retornados nas queries acima
WITH customer_data AS (
    SELECT id as customer_id FROM customers WHERE email = 'thelo1980@gmail.com' LIMIT 1
),
employee_data AS (
    SELECT id as employee_id FROM employees WHERE is_active = true LIMIT 1
),
service_data AS (
    SELECT id as service_id, price FROM services WHERE is_active = true LIMIT 1
)
INSERT INTO appointments (
    customer_id,
    employee_id,
    appointment_date,
    start_time,
    end_time,
    status,
    total_price,
    final_price,
    payment_status,
    notes,
    created_at,
    updated_at
)
SELECT 
    c.customer_id,
    e.employee_id,
    CURRENT_DATE + INTERVAL '1 day', -- Agendamento para amanhã
    '14:00:00',
    '15:00:00',
    'confirmado',
    s.price,
    s.price,
    'pendente',
    'Agendamento de teste criado automaticamente',
    NOW(),
    NOW()
FROM customer_data c, employee_data e, service_data s
RETURNING id, customer_id, appointment_date, start_time, status;

-- 8. Criar relação appointment_services
WITH last_appointment AS (
    SELECT a.id as appointment_id
    FROM appointments a
    JOIN customers c ON a.customer_id = c.id
    WHERE c.email = 'thelo1980@gmail.com'
    ORDER BY a.created_at DESC
    LIMIT 1
),
service_data AS (
    SELECT id as service_id, price, duration_minutes FROM services WHERE is_active = true LIMIT 1
)
INSERT INTO appointment_services (
    appointment_id,
    service_id,
    price,
    duration_minutes,
    created_at,
    updated_at
)
SELECT 
    la.appointment_id,
    s.service_id,
    s.price,
    s.duration_minutes,
    NOW(),
    NOW()
FROM last_appointment la, service_data s
RETURNING appointment_id, service_id, price;

-- 9. Verificar se o agendamento foi criado corretamente
SELECT 
    a.id,
    a.appointment_date,
    a.start_time,
    a.status,
    a.total_price,
    c.name as customer_name,
    c.email as customer_email,
    e.name as employee_name,
    s.name as service_name,
    s.price as service_price
FROM appointments a
JOIN customers c ON a.customer_id = c.id
LEFT JOIN employees e ON a.employee_id = e.id
LEFT JOIN appointment_services aps ON a.id = aps.appointment_id
LEFT JOIN services s ON aps.service_id = s.id
WHERE c.email = 'thelo1980@gmail.com'
ORDER BY a.created_at DESC
LIMIT 5;