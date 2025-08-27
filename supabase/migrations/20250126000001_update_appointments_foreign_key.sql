-- Alterar comportamento ON DELETE da chave estrangeira appointments_employee_id_fkey
-- De SET NULL para CASCADE para que exclusões na tabela employees sejam automaticamente refletidas

-- Primeiro, remover a constraint existente
ALTER TABLE appointments DROP CONSTRAINT IF EXISTS appointments_employee_id_fkey;

-- Recriar a constraint com ON DELETE CASCADE
ALTER TABLE appointments 
ADD CONSTRAINT appointments_employee_id_fkey 
FOREIGN KEY (employee_id) 
REFERENCES employees(id) 
ON DELETE CASCADE;

-- Comentário: Agora quando um funcionário for excluído da tabela employees,
-- todos os agendamentos relacionados serão automaticamente excluídos também