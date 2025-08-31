-- Script para corrigir o registro de pagamento com dados incompletos
-- Execute este script no Supabase SQL Editor

UPDATE monthly_fee_payments 
SET 
  customer_name = 'Simone',
  customer_email = 'thelo1980@gmail.com',
  updated_at = NOW()
WHERE 
  id = 'e830cf44-c472-4c9b-ad06-5db852c541b1' 
  AND customer_name = 'null ';

-- Verificar se a atualização foi bem-sucedida
SELECT 
  id,
  customer_name,
  customer_email,
  amount,
  status,
  payment_date,
  updated_at
FROM monthly_fee_payments 
WHERE id = 'e830cf44-c472-4c9b-ad06-5db852c541b1';