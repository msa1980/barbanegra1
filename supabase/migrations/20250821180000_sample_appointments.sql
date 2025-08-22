-- Inserir dados de teste para agendamentos

-- Primeiro, inserir alguns clientes de teste
INSERT INTO public.customers (name, phone, email) VALUES
('Maria Santos', '(11) 99999-5555', 'maria.santos@email.com'),
('João Silva', '(11) 99999-6666', 'joao.silva@email.com'),
('Ana Oliveira', '(11) 99999-7777', 'ana.oliveira@email.com'),
('Carlos Lima', '(11) 99999-8888', 'carlos.lima@email.com');

-- Inserir agendamentos de teste para hoje com status 'concluido'
INSERT INTO public.appointments (customer_id, employee_id, service_id, appointment_date, status, notes)
SELECT 
    c.id as customer_id,
    e.id as employee_id,
    s.id as service_id,
    CURRENT_DATE + INTERVAL '10 hours' as appointment_date,
    'concluido' as status,
    'Agendamento de teste' as notes
FROM public.customers c, public.employees e, public.services s
WHERE c.name = 'Maria Santos' AND e.name = 'Maria Silva' AND s.name = 'Corte Feminino'
LIMIT 1;

INSERT INTO public.appointments (customer_id, employee_id, service_id, appointment_date, status, notes)
SELECT 
    c.id as customer_id,
    e.id as employee_id,
    s.id as service_id,
    CURRENT_DATE + INTERVAL '14 hours' as appointment_date,
    'concluido' as status,
    'Agendamento de teste' as notes
FROM public.customers c, public.employees e, public.services s
WHERE c.name = 'João Silva' AND e.name = 'João Santos' AND s.name = 'Corte Masculino'
LIMIT 1;

INSERT INTO public.appointments (customer_id, employee_id, service_id, appointment_date, status, notes)
VALUES (
    (SELECT id FROM public.customers WHERE name = 'Ana Oliveira'),
    (SELECT id FROM public.employees WHERE name = 'Ana Costa'),
    (SELECT id FROM public.services WHERE name = 'Manicure'),
    CURRENT_DATE + INTERVAL '16 hours',
    'concluido',
    'Agendamento de teste'
);

INSERT INTO public.appointments (customer_id, employee_id, service_id, appointment_date, status, notes)
SELECT 
    c.id as customer_id,
    e.id as employee_id,
    s.id as service_id,
    CURRENT_DATE + INTERVAL '18 hours' as appointment_date,
    'concluido' as status,
    'Agendamento de teste' as notes
FROM public.customers c, public.employees e, public.services s
WHERE c.name = 'Carlos Lima' AND e.name = 'Paula Oliveira' AND s.name = 'Limpeza de Pele'
LIMIT 1;