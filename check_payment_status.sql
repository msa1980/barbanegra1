-- Script para verificar o status dos pagamentos na tabela monthly_fee_payments
-- Execute este script para diagnosticar por que o botão não está ativando

-- PASSO 1: Verificar se existem pagamentos na tabela
SELECT COUNT(*) as total_payments FROM monthly_fee_payments;

-- PASSO 2: Verificar todos os pagamentos (últimos 10)
SELECT 
    id,
    customer_name,
    customer_email,
    amount,
    status,
    payment_method,
    payment_date,
    due_date,
    created_at
FROM monthly_fee_payments 
ORDER BY created_at DESC 
LIMIT 10;

-- PASSO 3: Verificar pagamentos aprovados especificamente
SELECT 
    customer_email,
    status,
    payment_date,
    (payment_date + INTERVAL '30 days') as expires_at,
    CASE 
        WHEN (payment_date + INTERVAL '30 days') > NOW() THEN 'VÁLIDO'
        ELSE 'EXPIRADO'
    END as payment_status
FROM monthly_fee_payments 
WHERE status = 'approved'
ORDER BY payment_date DESC;

-- PASSO 4: Verificar se existe algum admin no sistema
SELECT id, name, email FROM employees WHERE is_active = true LIMIT 5;

-- PASSO 5: Para testar com um email específico, substitua 'SEU_EMAIL_AQUI' pelo email do admin
-- SELECT 
--     customer_email,
--     status,
--     payment_date,
--     (payment_date + INTERVAL '30 days') as expires_at,
--     CASE 
--         WHEN (payment_date + INTERVAL '30 days') > NOW() THEN 'VÁLIDO'
--         ELSE 'EXPIRADO'
--     END as payment_status
-- FROM monthly_fee_payments 
-- WHERE customer_email = 'SEU_EMAIL_AQUI'
-- ORDER BY payment_date DESC;