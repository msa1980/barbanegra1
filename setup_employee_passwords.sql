-- Script para configurar sistema de senhas para funcionários
-- Execute este script no painel do Supabase

-- 1. Verificar se a coluna password já existe
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'employees' AND column_name = 'password') THEN
        -- Adicionar coluna password se não existir
        ALTER TABLE employees ADD COLUMN password VARCHAR(255);
        RAISE NOTICE 'Coluna password adicionada à tabela employees';
    ELSE
        RAISE NOTICE 'Coluna password já existe na tabela employees';
    END IF;
END $$;

-- 2. Criar função para hash de senhas (usando bcrypt se disponível, senão MD5)
CREATE OR REPLACE FUNCTION hash_password(plain_password TEXT)
RETURNS TEXT AS $$
BEGIN
    -- Por enquanto usaremos MD5, mas em produção deveria ser bcrypt
    RETURN MD5(plain_password || 'barbanegra_salt');
END;
$$ LANGUAGE plpgsql;

-- 3. Definir senhas padrão para funcionários existentes
-- IMPORTANTE: Altere as senhas conforme necessário
UPDATE employees 
SET password = hash_password('123456') 
WHERE password IS NULL OR password = '';

-- 4. Criar índice na coluna email para melhor performance
CREATE INDEX IF NOT EXISTS idx_employees_email ON employees(email);

-- 5. Verificar funcionários e suas senhas
SELECT 
    id,
    name,
    email,
    CASE 
        WHEN password IS NOT NULL AND password != '' THEN 'Tem senha'
        ELSE 'Sem senha'
    END as status_senha,
    created_at
FROM employees 
ORDER BY name;

-- 6. Verificar estrutura da tabela
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'employees' 
ORDER BY ordinal_position;

-- 7. Comentários para documentação
COMMENT ON COLUMN employees.password IS 'Senha hash do funcionário para login administrativo';

-- Instruções de uso:
-- 1. Execute este script no SQL Editor do Supabase
-- 2. Todos os funcionários terão senha padrão '123456'
-- 3. Altere as senhas através da interface administrativa
-- 4. As senhas são armazenadas com hash MD5 + salt