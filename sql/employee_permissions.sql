-- Criar tabela de permissões de funcionários
CREATE TABLE IF NOT EXISTS employee_permissions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  permission_name VARCHAR(100) NOT NULL,
  granted BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(employee_id, permission_name)
);

-- Criar índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_employee_permissions_employee_id ON employee_permissions(employee_id);
CREATE INDEX IF NOT EXISTS idx_employee_permissions_permission_name ON employee_permissions(permission_name);

-- Função para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_employee_permissions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para atualizar updated_at
DROP TRIGGER IF EXISTS trigger_update_employee_permissions_updated_at ON employee_permissions;
CREATE TRIGGER trigger_update_employee_permissions_updated_at
  BEFORE UPDATE ON employee_permissions
  FOR EACH ROW
  EXECUTE FUNCTION update_employee_permissions_updated_at();

-- Inserir permissões padrão para funcionários existentes (apenas superadmin terá todas as permissões)
-- Os demais funcionários terão permissões básicas
INSERT INTO employee_permissions (employee_id, permission_name, granted)
SELECT 
  e.id,
  permission,
  CASE 
    WHEN e.position = 'superadmin' THEN true
    WHEN permission IN ('canViewAppointments', 'canManageAppointments') THEN true
    ELSE false
  END as granted
FROM employees e
CROSS JOIN (
  VALUES 
    ('canViewAppointments'),
    ('canManageAppointments'),
    ('canManageCustomers'),
    ('canManageServices'),
    ('canManageEmployees'),
    ('canManageFinances'),
    ('canManageLoyalty'),
    ('canViewReports'),
    ('canManageSettings'),
    ('canDeleteData')
) AS permissions(permission)
ON CONFLICT (employee_id, permission_name) DO NOTHING;

-- Comentários para documentação
COMMENT ON TABLE employee_permissions IS 'Tabela para armazenar permissões específicas de cada funcionário';
COMMENT ON COLUMN employee_permissions.employee_id IS 'ID do funcionário';
COMMENT ON COLUMN employee_permissions.permission_name IS 'Nome da permissão';
COMMENT ON COLUMN employee_permissions.granted IS 'Se a permissão está concedida ou não';