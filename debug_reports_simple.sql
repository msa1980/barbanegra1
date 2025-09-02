-- Script de debug simples para relatórios
-- Execute este script no Supabase para diagnosticar problemas

-- 1. Verificar estrutura da tabela appointments
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'appointments' 
ORDER BY ordinal_position;

-- 2. Verificar todos os status possíveis de agendamentos
SELECT status, COUNT(*) as quantidade
FROM appointments 
GROUP BY status;

-- 3. Verificar agendamentos dos últimos 30 dias
SELECT 
    COUNT(*) as total_agendamentos,
    COUNT(CASE WHEN status = 'concluido' THEN 1 END) as concluidos,
    COUNT(CASE WHEN status = 'cancelado' THEN 1 END) as cancelados,
    COUNT(CASE WHEN status = 'agendado' THEN 1 END) as agendados
FROM appointments 
WHERE appointment_date >= CURRENT_DATE - INTERVAL '30 days';

-- 4. Verificar se existem appointment_services
SELECT COUNT(*) as total_appointment_services
FROM appointment_services;

-- 5. Verificar estrutura da tabela appointment_services
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'appointment_services' 
ORDER BY ordinal_position;

-- 6. Verificar alguns agendamentos com seus serviços
SELECT 
    a.id,
    a.appointment_date,
    a.status,
    a.total_price,
    c.name as customer_name,
    e.name as employee_name,
    COUNT(aps.id) as num_services
FROM appointments a
LEFT JOIN customers c ON a.customer_id = c.id
LEFT JOIN employees e ON a.employee_id = e.id
LEFT JOIN appointment_services aps ON a.id = aps.appointment_id
WHERE a.appointment_date >= CURRENT_DATE - INTERVAL '7 days'
GROUP BY a.id, a.appointment_date, a.status, a.total_price, c.name, e.name
ORDER BY a.appointment_date DESC
LIMIT 10;

-- 7. Verificar receita por agendamentos concluídos
SELECT 
    DATE_TRUNC('week', a.appointment_date) as semana,
    COUNT(*) as agendamentos_concluidos,
    SUM(a.total_price) as receita_total_price,
    SUM(s.price) as receita_services_price
FROM appointments a
LEFT JOIN appointment_services aps ON a.id = aps.appointment_id
LEFT JOIN services s ON aps.service_id = s.id
WHERE a.status = 'concluido' 
    AND a.appointment_date >= CURRENT_DATE - INTERVAL '6 weeks'
GROUP BY DATE_TRUNC('week', a.appointment_date)
ORDER BY semana DESC;

-- 8. Verificar se há dados de teste ou reais
SELECT 
    'appointments' as tabela,
    COUNT(*) as total_registros,
    MIN(created_at) as primeiro_registro,
    MAX(created_at) as ultimo_registro
FROM appointments
UNION ALL
SELECT 
    'customers' as tabela,
    COUNT(*) as total_registros,
    MIN(created_at) as primeiro_registro,
    MAX(created_at) as ultimo_registro
FROM customers
UNION ALL
SELECT 
    'services' as tabela,
    COUNT(*) as total_registros,
    MIN(created_at) as primeiro_registro,
    MAX(created_at) as ultimo_registro
FROM services;

-- 9. Verificar preços dos serviços
SELECT name, price, active
FROM services 
ORDER BY price DESC
LIMIT 10;