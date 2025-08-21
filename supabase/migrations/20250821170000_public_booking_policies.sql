-- Políticas para permitir acesso público à página de agendamento

-- Permitir leitura pública de funcionários ativos
CREATE POLICY "Allow public read for active employees" ON public.employees 
FOR SELECT USING (active = true);

-- Permitir leitura pública de serviços ativos
CREATE POLICY "Allow public read for active services" ON public.services 
FOR SELECT USING (active = true);

-- Permitir inserção pública de clientes (para novos cadastros)
CREATE POLICY "Allow public insert for customers" ON public.customers 
FOR INSERT WITH CHECK (true);

-- Permitir atualização pública de clientes (para atualizar dados existentes)
CREATE POLICY "Allow public update for customers" ON public.customers 
FOR UPDATE USING (true);

-- Permitir leitura pública de clientes por email (para verificar se já existe)
CREATE POLICY "Allow public read customers by email" ON public.customers 
FOR SELECT USING (true);

-- Permitir inserção pública de agendamentos
CREATE POLICY "Allow public insert for appointments" ON public.appointments 
FOR INSERT WITH CHECK (true);

-- Permitir leitura pública de agendamentos (para verificar disponibilidade)
CREATE POLICY "Allow public read for appointments" ON public.appointments 
FOR SELECT USING (true);