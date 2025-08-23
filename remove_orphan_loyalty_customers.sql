-- Script para remover clientes órfãos da tabela loyalty_customers
-- Execute este script no seu banco de dados PostgreSQL

-- Verificar os registros órfãos antes da remoção (opcional)
SELECT lc.id, lc.customer_id, lc.total_points, lc.redeemed_points, lc.created_at 
FROM loyalty_customers lc 
LEFT JOIN customers c ON lc.customer_id = c.id 
WHERE c.id IS NULL 
ORDER BY lc.created_at;

-- Remover os 5 registros órfãos identificados
DELETE FROM loyalty_customers 
WHERE id IN (
    'f1d75113-e367-474d-9a1a-159438fcdb4c',
    '04ad413e-98a7-4f7f-abff-85729c1cd049', 
    'a18a1f29-6cf1-4c56-b8ef-1e96ba0f199f',
    'ba2691a9-f63f-4533-b677-2fe7986f9822',
    'ad229e79-6418-4645-a696-44ab7ea7f7f8'
);

-- Verificar se a remoção foi bem-sucedida (deve retornar 0 registros)
SELECT COUNT(*) as orphan_records_remaining
FROM loyalty_customers lc 
LEFT JOIN customers c ON lc.customer_id = c.id 
WHERE c.id IS NULL;

-- Mensagem de confirmação
SELECT '5 registros órfãos removidos com sucesso da tabela loyalty_customers' as status;