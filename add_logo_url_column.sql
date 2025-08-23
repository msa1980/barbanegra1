-- Adicionar coluna logo_url à tabela salon_config
ALTER TABLE salon_config ADD COLUMN IF NOT EXISTS logo_url TEXT;

-- Comentário: Esta coluna armazenará a URL do logo do salão
-- que será exibida tanto na área administrativa quanto na página pública