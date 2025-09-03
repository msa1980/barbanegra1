import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Scissors, Clock, Check, Sparkles, User } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { canEmployeePerformService } from '@/utils/serviceSpecialtyMapping';

interface Service {
  id: string;
  name: string;
  price: number;
  duration_minutes: number;
  description?: string;
  category?: string;
}

interface Employee {
  id: string;
  name: string;
  specialties?: string[];
}

interface ServiceSelectorProps {
  services: Service[];
  selectedServices: string[];
  onServiceToggle: (serviceId: string) => void;
  employees?: Employee[];
  loading?: boolean;
}

const ServiceSelector: React.FC<ServiceSelectorProps> = ({
  services,
  selectedServices,
  onServiceToggle,
  employees = [],
  loading = false
}) => {
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [filteredServices, setFilteredServices] = useState<Service[]>([]);

  useEffect(() => {
    const uniqueCategories = Array.from(new Set(services.map(s => s.category || 'Outros')));
    setCategories(['all', ...uniqueCategories]);
  }, [services]);

  useEffect(() => {
    if (selectedCategory === 'all') {
      setFilteredServices(services);
    } else {
      setFilteredServices(services.filter(s => (s.category || 'Outros') === selectedCategory));
    }
  }, [services, selectedCategory]);

  // Função para obter duração padrão baseada na categoria
  const getDefaultDuration = (service: Service): number => {
    if (service.duration_minutes && service.duration_minutes > 0) {
      return service.duration_minutes;
    }
    
    // Valores padrão por categoria
    const categoryDefaults: { [key: string]: number } = {
      'Cabelo': 45,
      'Sobrancelha': 15,
      'Barba': 30,
      'Unhas': 30,
      'Estética': 60,
      'Depilação': 30,
      'Outros': 30
    };
    
    const category = service.category || 'Outros';
    return categoryDefaults[category] || 30;
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(price);
  };

  const getCategoryIcon = (category: string) => {
    switch (category.toLowerCase()) {
      case 'cabelo':
        return <Scissors className="w-4 h-4" />;
      case 'unhas':
        return <Sparkles className="w-4 h-4" />;
      default:
        return <Scissors className="w-4 h-4" />;
    }
  };

  // Função para obter profissionais especializados em um serviço
  const getSpecializedEmployees = (service: Service): Employee[] => {
    if (!employees || employees.length === 0) return [];
    
    return employees.filter(employee => {
      if (!employee.specialties || employee.specialties.length === 0) {
        // Se o funcionário não tem especialidades definidas, pode realizar qualquer serviço
        return true;
      }
      return canEmployeePerformService(employee.specialties, service.name);
    });
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex gap-2 mb-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-8 bg-gray-200 rounded-full w-20 animate-pulse" />
          ))}
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-32 bg-gray-200 rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header com animação */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center"
      >
        <h2 className="text-2xl font-bold text-amber-400 mb-2">Escolha seus Serviços</h2>
        <p className="text-amber-300">Selecione os serviços que deseja agendar</p>
      </motion.div>

      {/* Filtros de categoria */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="flex flex-wrap gap-2 justify-center"
      >
        {categories.map((category) => (
          <Button
            key={category}
            type="button"
            variant={selectedCategory === category ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedCategory(category)}
            className={`transition-all duration-300 ${
              selectedCategory === category
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700'
                : 'hover:bg-purple-50 hover:border-purple-300'
            }`}
          >
            {category !== 'all' && getCategoryIcon(category)}
            <span className="ml-1">
              {category === 'all' ? 'Todos' : category}
            </span>
          </Button>
        ))}
      </motion.div>

      {/* Grid de serviços */}
      <motion.div
        layout
        className="grid md:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        <AnimatePresence>
          {filteredServices.map((service, index) => {
            const isSelected = selectedServices.includes(service.id);
            return (
              <motion.div
                key={service.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Card
                  className={`cursor-pointer transition-all duration-300 hover:shadow-lg ${
                    isSelected
                      ? 'ring-2 ring-purple-500 bg-gradient-to-br from-purple-50 to-pink-50'
                      : 'hover:shadow-md hover:border-purple-200'
                  }`}
                  onClick={() => onServiceToggle(service.id)}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg flex items-center gap-2">
                          {getCategoryIcon(service.category || 'Outros')}
                          {service.name}
                          {isSelected && (
                            <motion.div
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              className="ml-auto"
                            >
                              <Check className="w-5 h-5 text-green-600" />
                            </motion.div>
                          )}
                        </CardTitle>
                        {service.category && (
                          <Badge variant="secondary" className="mt-1">
                            {service.category}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    {service.description && (
                      <CardDescription className="mb-3 text-sm">
                        {service.description}
                      </CardDescription>
                    )}
                    
                    {/* Profissionais especializados */}
                    {(() => {
                      const specializedEmployees = getSpecializedEmployees(service);
                      return specializedEmployees.length > 0 && (
                        <div className="mb-3">
                          <div className="flex items-center gap-1 text-xs text-gray-500 mb-1">
                            <User className="w-3 h-3" />
                            <span>Profissionais especializados:</span>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {specializedEmployees.slice(0, 3).map(employee => (
                              <Badge 
                                key={employee.id} 
                                variant="outline" 
                                className="text-xs px-2 py-0.5 bg-blue-50 text-blue-700 border-blue-200"
                              >
                                {employee.name}
                              </Badge>
                            ))}
                            {specializedEmployees.length > 3 && (
                              <Badge 
                                variant="outline" 
                                className="text-xs px-2 py-0.5 bg-gray-50 text-gray-600 border-gray-200"
                              >
                                +{specializedEmployees.length - 3} outros
                              </Badge>
                            )}
                          </div>
                        </div>
                      );
                    })()}
                    
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1 text-sm text-gray-600">
                          <Clock className="w-4 h-4" />
                          <span>{getDefaultDuration(service)}min</span>
                        </div>
                        <div className="flex items-center gap-1 text-sm font-semibold text-purple-600">
                          <span>{formatPrice(service.price)}</span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </motion.div>

      {/* Resumo dos serviços selecionados */}
      <AnimatePresence>
        {selectedServices.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            className="bg-gradient-to-r from-purple-50 to-pink-50 p-4 rounded-lg border border-purple-200"
          >
            <h3 className="font-semibold text-gray-900 mb-2">Serviços Selecionados ({selectedServices.length})</h3>
            <div className="space-y-2">
              {selectedServices.map(serviceId => {
                const service = services.find(s => s.id === serviceId);
                return service ? (
                  <motion.div
                    key={serviceId}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex justify-between items-center text-sm"
                  >
                    <span className="flex items-center gap-2">
                      {getCategoryIcon(service.category || 'Outros')}
                      {service.name}
                    </span>
                    <span className="font-medium text-purple-600">
                      {formatPrice(service.price)}
                    </span>
                  </motion.div>
                ) : null;
              })}
              <div className="border-t pt-2 flex justify-between font-semibold">
                <span>Total:</span>
                <span className="text-purple-600">
                  {formatPrice(
                    selectedServices.reduce((total, serviceId) => {
                      const service = services.find(s => s.id === serviceId);
                      return total + (service?.price || 0);
                    }, 0)
                  )}
                </span>
              </div>
              <div className="text-xs text-gray-500">
                Duração total: {selectedServices.reduce((total, serviceId) => {
                  const service = services.find(s => s.id === serviceId);
                  return total + (service ? getDefaultDuration(service) : 0);
                }, 0)} minutos
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ServiceSelector;