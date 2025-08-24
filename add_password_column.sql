-- Script para adicionar coluna de senha na tabela employees
-- Execute este script no painel do Supabase ou via CLI

-- Adicionar coluna password à tabela employees
ALTER TABLE employees ADD COLUMN password VARCHAR(255);

-- Definir uma senha padrão para funcionários existentes (altere conforme necessário)
-- IMPORTANTE: Altere 'senha123' para uma senha segura de sua escolha
UPDATE employees SET password = 'senha123' WHERE password IS NULL;

-- Verificar se a coluna foi adicionada corretamente
SELECT id, name, email, password FROM employees;

-- Opcional: Criar um índice na coluna email para melhor performance nas consultas de login
CREATE INDEX IF NOT EXISTS idx_employees_email ON employees(email);

-- Verificar a estrutura atualizada da tabela
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'employees' 
ORDER BY ordinal_position;