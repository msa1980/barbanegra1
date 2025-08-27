-- Script para alterar comportamento ON DELETE da chave estrangeira appointments_employee_id_fkey
-- Execute este script no SQL Editor do Supabase Dashboard
-- https://supabase.com/dashboard -> Seu Projeto -> SQL Editor

-- Primeiro, remover a constraint existente
ALTER TABLE appointments DROP CONSTRAINT IF EXISTS appointments_employee_id_fkey;

-- Recriar a constraint com ON DELETE CASCADE
ALTER TABLE appointments 
ADD CONSTRAINT appointments_employee_id_fkey 
FOREIGN KEY (employee_id) 
REFERENCES employees(id) 
ON DELETE CASCADE;

-- Verificar se a alteração foi aplicada corretamente
SELECT 
    tc.constraint_name,
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name,
    rc.delete_rule
FROM 
    information_schema.table_constraints AS tc 
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name
      AND tc.table_schema = kcu.table_schema
    JOIN information_schema.constraint_column_usage AS ccu
      ON ccu.constraint_name = tc.constraint_name
      AND ccu.table_schema = tc.table_schema
    JOIN information_schema.referential_constraints AS rc
      ON tc.constraint_name = rc.constraint_name
      AND tc.table_schema = rc.constraint_schema
WHERE 
    tc.constraint_type = 'FOREIGN KEY' 
    AND tc.table_name = 'appointments'
    AND kcu.column_name = 'employee_id';

-- Comentário: Após executar este script, quando um funcionário for excluído da tabela employees,
-- todos os agendamentos relacionados serão automaticamente excluídos também (ON DELETE CASCADE)