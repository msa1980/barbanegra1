-- Adicionar campo de horários de trabalho para funcionários
ALTER TABLE public.employees 
ADD COLUMN working_hours JSONB DEFAULT '{
    "segunda": {"open": "09:00", "close": "18:00", "closed": false},
    "terca": {"open": "09:00", "close": "18:00", "closed": false},
    "quarta": {"open": "09:00", "close": "18:00", "closed": false},
    "quinta": {"open": "09:00", "close": "18:00", "closed": false},
    "sexta": {"open": "09:00", "close": "18:00", "closed": false},
    "sabado": {"open": "09:00", "close": "16:00", "closed": false},
    "domingo": {"open": "09:00", "close": "16:00", "closed": true}
}';

-- Adicionar campo de posição/cargo se não existir
ALTER TABLE public.employees 
ADD COLUMN IF NOT EXISTS position TEXT;

-- Adicionar campo de data de contratação se não existir
ALTER TABLE public.employees 
ADD COLUMN IF NOT EXISTS hire_date DATE;

-- Atualizar funcionários existentes com horários padrão
UPDATE public.employees 
SET working_hours = '{
    "segunda": {"open": "09:00", "close": "18:00", "closed": false},
    "terca": {"open": "09:00", "close": "18:00", "closed": false},
    "quarta": {"open": "09:00", "close": "18:00", "closed": false},
    "quinta": {"open": "09:00", "close": "18:00", "closed": false},
    "sexta": {"open": "09:00", "close": "18:00", "closed": false},
    "sabado": {"open": "09:00", "close": "16:00", "closed": false},
    "domingo": {"open": "09:00", "close": "16:00", "closed": true}
}'
WHERE working_hours IS NULL;