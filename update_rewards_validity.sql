-- Atualizar datas de validade das recompensas para 2025
UPDATE rewards 
SET valid_until = '2025-12-31 23:59:59'
WHERE valid_until < '2025-01-01';

-- Verificar as recompensas atualizadas
SELECT id, name, points_required, is_active, valid_until 
FROM rewards 
WHERE is_active = true 
ORDER BY points_required;