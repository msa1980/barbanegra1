-- Adicionar coluna duration_minutes na tabela services
-- Esta migração corrige o erro PGRST204 onde a coluna duration_minutes não é encontrada

ALTER TABLE services 
ADD COLUMN IF NOT EXISTS duration_minutes INTEGER;

-- Copiar valores da coluna 'duration' para 'duration_minutes'
-- Assumindo que 'duration' já está em minutos
UPDATE services 
SET duration_minutes = duration 
WHERE duration_minutes IS NULL AND duration IS NOT NULL;

-- Para serviços sem duração definida, usar valores padrão baseados na categoria
UPDATE services 
SET duration_minutes = CASE 
    WHEN category = 'Cabelo' THEN 45
    WHEN category = 'Unhas' THEN 30
    WHEN category = 'Estética' THEN 60
    WHEN category = 'Depilação' THEN 30
    ELSE 30
END
WHERE duration_minutes IS NULL;

-- Definir valor padrão para duration_minutes
ALTER TABLE services 
ALTER COLUMN duration_minutes SET DEFAULT 30;

-- Adicionar constraint para garantir que duration_minutes seja sempre positivo
ALTER TABLE services 
ADD CONSTRAINT check_duration_minutes_positive 
CHECK (duration_minutes > 0);