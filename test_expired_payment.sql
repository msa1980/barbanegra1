-- Script para testar bloqueio de login com pagamento vencido
-- Este script insere um pagamento vencido na tabela monthly_fee_payments

-- PASSO 1: Verificar se existe algum admin no sistema
SELECT id, name, email FROM employees WHERE is_active = true LIMIT 5;

-- PASSO 2: Inserir um pagamento vencido para teste
-- IMPORTANTE: Substitua 'admin@exemplo.com' pelo email real do admin que você quer testar
INSERT INTO monthly_fee_payments (
    customer_name,
    customer_email,
    customer_phone,
    amount,
    currency,
    status,
    payment_method,
    payment_date,
    due_date,
    reference_month,
    notes,
    created_at,
    updated_at
) VALUES (
    'Admin Teste',
    'admin@exemplo.com', -- ⚠️ SUBSTITUA PELO EMAIL REAL DO ADMIN
    '+5511999999999',
    50.00,
    'BRL',
    'approved', -- Status aprovado para simular um pagamento válido que venceu
    'mercadopago',
    NOW() - INTERVAL '45 days', -- Pagamento feito há 45 dias
    CURRENT_DATE - INTERVAL '15 days', -- Vencimento há 15 dias (vencido)
    DATE_TRUNC('month', NOW() - INTERVAL '1 month'), -- Mês de referência passado
    'Pagamento de teste para simular vencimento',
    NOW() - INTERVAL '45 days',
    NOW() - INTERVAL '45 days'
);

-- Verificar o pagamento inserido
SELECT 
    customer_email,
    amount,
    status,
    payment_date,
    due_date,
    reference_month,
    CASE 
        WHEN payment_date IS NOT NULL AND (payment_date + INTERVAL '30 days') > NOW() THEN 'VÁLIDO'
        ELSE 'VENCIDO'
    END as payment_status,
    (payment_date + INTERVAL '30 days') as expires_at,
    EXTRACT(DAY FROM (payment_date + INTERVAL '30 days') - NOW()) as days_remaining
FROM monthly_fee_payments 
WHERE customer_email = 'admin@exemplo.com'
ORDER BY payment_date DESC;

-- Para limpar o teste depois, use:
-- DELETE FROM monthly_fee_payments WHERE customer_email = 'admin@exemplo.com' AND notes LIKE '%teste%';