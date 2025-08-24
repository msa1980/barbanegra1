-- Adicionar colunas para horários específicos de agendamento
ALTER TABLE salon_config ADD COLUMN IF NOT EXISTS booking_hours JSONB;
ALTER TABLE salon_config ADD COLUMN IF NOT EXISTS booking_hours_last_updated TIMESTAMP WITH TIME ZONE;

-- Comentário: Estas colunas permitirão configurar horários específicos para agendamentos
-- que podem ser diferentes dos horários gerais de funcionamento do salão