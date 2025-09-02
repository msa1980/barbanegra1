-- Script para diagnosticar e corrigir problemas nos relatórios
-- Execute este script no Supabase Dashboard

-- 1. Verificar se existem agendamentos
SELECT 
    COUNT(*) as total_appointments,
    COUNT(CASE WHEN status = 'concluido' THEN 1 END) as completed_appointments,
    COUNT(CASE WHEN status = 'cancelado' THEN 1 END) as cancelled_appointments,
    COUNT(CASE WHEN status = 'agendado' THEN 1 END) as scheduled_appointments
FROM appointments;

-- 2. Verificar agendamentos dos últimos 30 dias
SELECT 
    COUNT(*) as recent_appointments,
    COUNT(CASE WHEN status = 'concluido' THEN 1 END) as recent_completed
FROM appointments 
WHERE appointment_date >= CURRENT_DATE - INTERVAL '30 days';

-- 3. Verificar se há serviços associados aos agendamentos
SELECT 
    COUNT(*) as total_appointment_services,
    SUM(price) as total_revenue
FROM appointment_services aps
JOIN appointments a ON aps.appointment_id = a.id
WHERE a.status = 'concluido'
AND a.appointment_date >= CURRENT_DATE - INTERVAL '30 days';

-- 4. Verificar clientes
SELECT COUNT(*) as total_customers FROM customers;

-- 5. Se não houver dados suficientes, criar dados de teste
-- DESCOMENTE AS LINHAS ABAIXO APENAS SE NECESSÁRIO:

/*
-- Inserir agendamentos de teste com status 'concluido'
INSERT INTO appointments (
    customer_id,
    employee_id,
    appointment_date,
    start_time,
    end_time,
    status,
    total_price,
    final_price,
    payment_status
)
SELECT 
    (SELECT id FROM customers LIMIT 1),
    (SELECT id FROM employees LIMIT 1),
    CURRENT_DATE - (generate_series(1, 10) || ' days')::INTERVAL,
    '10:00:00',
    '11:00:00',
    'concluido',
    50.00 + (random() * 100)::DECIMAL(10,2),
    50.00 + (random() * 100)::DECIMAL(10,2),
    'pago'
WHERE EXISTS (SELECT 1 FROM customers) AND EXISTS (SELECT 1 FROM employees);

-- Inserir serviços para os agendamentos criados
INSERT INTO appointment_services (
    appointment_id,
    service_id,
    price,
    duration_minutes
)
SELECT 
    a.id,
    (SELECT id FROM services WHERE is_active = true LIMIT 1),
    s.price,
    s.duration_minutes
FROM appointments a
CROSS JOIN services s
WHERE a.status = 'concluido'
AND NOT EXISTS (
    SELECT 1 FROM appointment_services aps 
    WHERE aps.appointment_id = a.id
)
AND s.is_active = true
LIMIT 10;
*/

-- 6. Verificar dados após possível inserção
SELECT 
    'Resumo Final' as info,
    COUNT(*) as total_appointments,
    COUNT(CASE WHEN status = 'concluido' THEN 1 END) as completed_appointments,
    COALESCE(SUM(CASE WHEN status = 'concluido' THEN total_price END), 0) as total_revenue
FROM appointments
WHERE appointment_date >= CURRENT_DATE - INTERVAL '30 days';

-- 7. Verificar estrutura das tabelas para relatórios
SELECT 
    'appointments' as table_name,
    column_name,
    data_type
FROM information_schema.columns 
WHERE table_name = 'appointments'
AND column_name IN ('status', 'appointment_date', 'total_price', 'start_time', 'end_time')
ORDER BY ordinal_position;

SELECT 
    'appointment_services' as table_name,
    column_name,
    data_type
FROM information_schema.columns 
WHERE table_name = 'appointment_services'
AND column_name IN ('appointment_id', 'service_id', 'price')
ORDER BY ordinal_position;