-- Script para verificar agendamentos no banco de dados

-- 1. Verificar total de agendamentos
SELECT COUNT(*) as total_appointments FROM appointments;

-- 2. Verificar agendamentos recentes (últimos 30 dias)
SELECT COUNT(*) as recent_appointments 
FROM appointments 
WHERE appointment_date >= CURRENT_DATE - INTERVAL '30 days';

-- 3. Verificar clientes cadastrados
SELECT COUNT(*) as total_customers FROM customers;

-- 4. Verificar se existe cliente com email específico (substitua pelo email do usuário logado)
SELECT id, name, email, phone 
FROM customers 
WHERE email = 'thelo1980@gmail.com';

-- 5. Verificar agendamentos de um cliente específico (substitua pelo customer_id encontrado acima)
SELECT 
    a.id,
    a.appointment_date,
    a.start_time,
    a.status,
    c.name as customer_name,
    c.email as customer_email,
    e.name as employee_name
FROM appointments a
LEFT JOIN customers c ON a.customer_id = c.id
LEFT JOIN employees e ON a.employee_id = e.id
WHERE c.email = 'thelo1980@gmail.com'
ORDER BY a.appointment_date DESC, a.start_time DESC;

-- 6. Verificar serviços dos agendamentos
SELECT 
    a.id as appointment_id,
    a.appointment_date,
    s.name as service_name,
    s.price,
    s.duration_minutes
FROM appointments a
JOIN appointment_services aps ON a.id = aps.appointment_id
JOIN services s ON aps.service_id = s.id
JOIN customers c ON a.customer_id = c.id
WHERE c.email = 'thelo1980@gmail.com'
ORDER BY a.appointment_date DESC;