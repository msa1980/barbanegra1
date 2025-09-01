-- Script para testar se os agendamentos estão sendo salvos corretamente
-- Execute este script no Supabase Dashboard para verificar os dados

-- 1. Verificar se existem agendamentos na tabela appointments
SELECT 
    COUNT(*) as total_appointments,
    MAX(created_at) as last_appointment_created
FROM appointments;

-- 2. Verificar os últimos 10 agendamentos criados
SELECT 
    a.id,
    a.appointment_date,
    a.start_time,
    a.end_time,
    a.status,
    a.total_price,
    a.created_at,
    c.name as customer_name,
    c.email as customer_email,
    e.name as employee_name
FROM appointments a
LEFT JOIN customers c ON a.customer_id = c.id
LEFT JOIN employees e ON a.employee_id = e.id
ORDER BY a.created_at DESC
LIMIT 10;

-- 3. Verificar se existem serviços associados aos agendamentos
SELECT 
    COUNT(*) as total_appointment_services
FROM appointment_services;

-- 4. Verificar os últimos serviços de agendamento
SELECT 
    aps.appointment_id,
    aps.service_id,
    aps.price,
    aps.duration_minutes,
    s.name as service_name,
    a.appointment_date
FROM appointment_services aps
JOIN services s ON aps.service_id = s.id
JOIN appointments a ON aps.appointment_id = a.id
ORDER BY a.created_at DESC
LIMIT 10;

-- 5. Verificar se há clientes na tabela customers
SELECT 
    COUNT(*) as total_customers,
    MAX(created_at) as last_customer_created
FROM customers;

-- 6. Verificar os últimos clientes criados
SELECT 
    id,
    name,
    email,
    phone,
    created_at
FROM customers
ORDER BY created_at DESC
LIMIT 5;

-- 7. Verificar políticas RLS da tabela appointments
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE tablename = 'appointments';

-- 8. Verificar se RLS está habilitado na tabela appointments
SELECT 
    schemaname,
    tablename,
    rowsecurity
FROM pg_tables 
WHERE tablename = 'appointments';

-- 9. Testar inserção manual de um agendamento (para debug)
-- DESCOMENTE APENAS SE NECESSÁRIO PARA TESTE:
/*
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
    notes
) VALUES (
    (SELECT id FROM customers LIMIT 1),
    (SELECT id FROM employees LIMIT 1),
    CURRENT_DATE + INTERVAL '1 day',
    '10:00:00',
    '11:00:00',
    'confirmado',
    50.00,
    50.00,
    'pendente',
    'Teste de agendamento manual'
);
*/

-- 10. Verificar se há erros de constraint ou trigger
SELECT 
    conname as constraint_name,
    contype as constraint_type,
    pg_get_constraintdef(oid) as constraint_definition
FROM pg_constraint 
WHERE conrelid = 'appointments'::regclass;