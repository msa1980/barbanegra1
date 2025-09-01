-- Script para verificar se existe cliente com email específico
-- Execute este script no Supabase SQL Editor ou pgAdmin

-- 1. Verificar se existe cliente com email 'thelo1980@gmail.com'
SELECT 
    id, 
    name, 
    email, 
    phone, 
    created_at,
    updated_at
FROM customers 
WHERE email = 'thelo1980@gmail.com';

-- 2. Contar total de clientes cadastrados
SELECT COUNT(*) as total_customers FROM customers;

-- 3. Listar todos os clientes (limitado a 10)
SELECT 
    id, 
    name, 
    email, 
    phone, 
    created_at
FROM customers 
ORDER BY created_at DESC 
LIMIT 10;

-- 4. Se encontrar o cliente, buscar seus agendamentos
SELECT 
    a.id,
    a.appointment_date,
    a.start_time,
    a.status,
    a.created_at,
    c.name as customer_name,
    c.email as customer_email,
    e.name as employee_name
FROM appointments a
JOIN customers c ON a.customer_id = c.id
LEFT JOIN employees e ON a.employee_id = e.id
WHERE c.email = 'thelo1980@gmail.com'
ORDER BY a.created_at DESC;

-- 5. Verificar se há problemas de RLS (Row Level Security)
-- Esta query deve ser executada como admin
SELECT 
    schemaname,
    tablename,
    rowsecurity,
    policies
FROM pg_tables 
LEFT JOIN (
    SELECT 
        schemaname,
        tablename,
        array_agg(policyname) as policies
    FROM pg_policies 
    GROUP BY schemaname, tablename
) pol USING (schemaname, tablename)
WHERE tablename IN ('customers', 'appointments')
AND schemaname = 'public';