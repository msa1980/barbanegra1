// Mapeamento entre serviços e especialidades dos funcionários

// Função para mapear nomes de serviços para especialidades correspondentes
export const getSpecialtyForService = (serviceName: string): string[] => {
  const serviceSpecialtyMap: { [key: string]: string[] } = {
    // Serviços de Cabelo
    'Corte Feminino': ['corte'],
    'Corte Masculino': ['corte masculino', 'corte'],
    'Coloração Completa': ['coloração'],
    'Mechas': ['coloração'],
    'Escova Progressiva': ['tratamentos'],
    'Hidratação': ['tratamentos'],
    
    // Serviços de Unhas
    'Manicure': ['manicure'],
    'Pedicure': ['pedicure'],
    'Nail Art': ['nail art', 'manicure'],
    
    // Serviços de Estética
    'Limpeza de Pele': ['limpeza de pele'],
    'Massagem Relaxante': ['massagem'],
    'Depilação Pernas': ['depilação'],
    'Depilação Axilas': ['depilação'],
    'Sobrancelha': ['limpeza de pele'], // Sobrancelha geralmente é feita por esteticistas
    
    // Serviços de Barba (para barbeiros)
    'Barba': ['barba'],
    'Bigode': ['bigode']
  };
  
  return serviceSpecialtyMap[serviceName] || [];
};

// Função para verificar se um funcionário pode realizar um serviço
export const canEmployeePerformService = (employeeSpecialties: string[], serviceName: string): boolean => {
  const requiredSpecialties = getSpecialtyForService(serviceName);
  
  if (requiredSpecialties.length === 0) {
    // Se não há especialidades mapeadas, qualquer funcionário pode realizar
    return true;
  }
  
  // Verifica se o funcionário tem pelo menos uma das especialidades necessárias
  return requiredSpecialties.some(specialty => 
    employeeSpecialties.some(empSpecialty => 
      empSpecialty.toLowerCase().includes(specialty.toLowerCase()) ||
      specialty.toLowerCase().includes(empSpecialty.toLowerCase())
    )
  );
};

// Função para filtrar funcionários baseado nos serviços selecionados
export const filterEmployeesByServices = (
  employees: Array<{ id: string; name: string; specialties?: string[] }>,
  selectedServices: Array<{ name: string }>
): Array<{ id: string; name: string; specialties?: string[] }> => {
  if (selectedServices.length === 0) {
    // Se nenhum serviço foi selecionado, retorna todos os funcionários
    return employees;
  }
  
  return employees.filter(employee => {
    if (!employee.specialties || employee.specialties.length === 0) {
      // Se o funcionário não tem especialidades definidas, NÃO pode realizar nenhum serviço
      return false;
    }
    
    // Verifica se o funcionário pode realizar pelo menos um dos serviços selecionados
    return selectedServices.some(service => 
      canEmployeePerformService(employee.specialties!, service.name)
    );
  });
};