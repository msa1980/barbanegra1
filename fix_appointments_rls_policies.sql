-- Script para corrigir políticas RLS da tabela appointments
-- Este script resolve o erro 42501 (violação de RLS) ao criar agendamentos

-- 1. Remover todas as políticas existentes da tabela appointments
DROP POLICY IF EXISTS "public_read_access" ON appointments;
DROP POLICY IF EXISTS "public_insert_access" ON appointments;
DROP POLICY IF EXISTS "public_update_access" ON appointments;
DROP POLICY IF EXISTS "public_delete_access" ON appointments;
DROP POLICY IF EXISTS "Allow public access" ON appointments;
DROP POLICY IF EXISTS "Permitir leitura para todos" ON appointments;
DROP POLICY IF EXISTS "Permitir inserção para todos" ON appointments;
DROP POLICY IF EXISTS "Permitir atualização para todos" ON appointments;
DROP POLICY IF EXISTS "Permitir tudo para usuários autenticados" ON appointments;

-- 2. Criar novas políticas permissivas para acesso público
CREATE POLICY "appointments_select_policy" ON appointments
    FOR SELECT USING (true);

CREATE POLICY "appointments_insert_policy" ON appointments
    FOR INSERT WITH CHECK (true);

CREATE POLICY "appointments_update_policy" ON appointments
    FOR UPDATE USING (true);

CREATE POLICY "appointments_delete_policy" ON appointments
    FOR DELETE USING (true);

-- 3. Verificar se RLS está habilitado na tabela
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'appointments';

-- 4. Verificar as políticas criadas
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies 
WHERE tablename = 'appointments'
ORDER BY policyname;

-- 5. Testar inserção (descomente para testar)
-- INSERT INTO appointments (customer_id, employee_id, service_id, appointment_date, appointment_time, status)
-- VALUES (1, 1, 1, CURRENT_DATE + INTERVAL '1 day', '10:00:00', 'scheduled');

-- Instruções de execução:
-- 1. Acesse o Supabase Dashboard
-- 2. Vá para SQL Editor
-- 3. Cole e execute este script
-- 4. Verifique se as políticas foram criadas corretamente
-- 5. Teste a criação de agendamentos no sistema