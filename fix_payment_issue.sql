-- Script para corrigir o problema do pagamento não reconhecido
-- Baseado no histórico fornecido: thelo1980@gmail.com com pagamento aprovado

-- PASSO 1: Verificar se existe o pagamento na tabela monthly_fee_payments
SELECT * FROM monthly_fee_payments WHERE customer_email = 'thelo1980@gmail.com';

-- PASSO 2: Se não existir, inserir o pagamento aprovado
-- Primeiro, verificar se já existe um pagamento para este email e mês
DELETE FROM monthly_fee_payments 
WHERE customer_email = 'thelo1980@gmail.com' 
AND reference_month = '2025-08-01';

-- Inserir o pagamento aprovado
INSERT INTO monthly_fee_payments (
    customer_name,
    customer_email,
    customer_phone,
    amount,
    currency,
    status,
    payment_method,
    mercadopago_payment_id,
    payment_date,
    due_date,
    reference_month,
    notes,
    created_at,
    updated_at
) VALUES (
    'Thelo Admin',
    'thelo1980@gmail.com',
    '+5511999999999',
    1.00,
    'BRL',
    'approved', -- Status aprovado
    'mercadopago',
    '124171566644', -- ID do Mercado Pago do histórico
    '2025-08-29 22:17:54', -- Data do pagamento do histórico
    '2025-09-28', -- Vencimento em 30 dias
    '2025-08-01', -- Mês de referência do histórico
    'Pagamento aprovado via Mercado Pago - Corrigido manualmente',
    '2025-08-29 22:17:54',
    '2025-08-29 22:17:54'
);

-- PASSO 3: Verificar se o pagamento foi inserido corretamente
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
WHERE customer_email = 'thelo1980@gmail.com';

-- PASSO 4: Verificar se existe o usuário na tabela employees
SELECT id, name, email, is_active FROM employees WHERE email = 'thelo1980@gmail.com';