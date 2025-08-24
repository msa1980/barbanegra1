import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Calendar, Clock, User } from "lucide-react";

interface SimpleEmployee {
  id: string;
  name: string;
  specialties: string[];
}

interface SimpleService {
  id: string;
  name: string;
  price: number;
  duration_minutes: number;
}

const SimpleEnhancedBooking = () => {
  const [employees, setEmployees] = useState<SimpleEmployee[]>([]);
  const [services, setServices] = useState<SimpleService[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchData = async () => {
    try {
      setLoading(true);
      
      const [employeesResult, servicesResult] = await Promise.all([
        supabase.from('employees').select('id, name, specialties').eq('is_active', true),
        supabase.from('services').select('id, name, price, duration_minutes').eq('is_active', true)
      ]);

      if (employeesResult.error) throw employeesResult.error;
      if (servicesResult.error) throw servicesResult.error;

      if (employeesResult.data) {
        setEmployees(employeesResult.data as SimpleEmployee[]);
      }

      if (servicesResult.data) {
        setServices(servicesResult.data as SimpleService[]);
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar os dados.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <div className="container mx-auto p-6 space-y-8">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold tracking-tight">Agende seu Horário</h1>
        <p className="text-xl text-muted-foreground">
          Escolha o profissional e serviço de sua preferência
        </p>
      </div>

      {loading ? (
        <div className="grid md:grid-cols-2 gap-6">
          {[...Array(2)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="animate-pulse space-y-4">
                  <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/3"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {/* Profissionais */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Nossos Profissionais
              </CardTitle>
              <CardDescription>
                Escolha o profissional de sua preferência
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {employees.map((employee) => (
                <div key={employee.id} className="p-4 border rounded-lg">
                  <h3 className="font-semibold">{employee.name}</h3>
                  {employee.specialties && employee.specialties.length > 0 && (
                    <p className="text-sm text-muted-foreground">
                      Especialidades: {employee.specialties.join(', ')}
                    </p>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Serviços */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Nossos Serviços
              </CardTitle>
              <CardDescription>
                Conheça todos os nossos serviços
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {services.map((service) => (
                <div key={service.id} className="p-4 border rounded-lg">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-semibold">{service.name}</h3>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          {service.duration_minutes} min
                        </span>
                        <span className="font-semibold text-primary">
                          R$ {service.price.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      <div className="text-center">
        <Button size="lg" className="px-8">
          Fazer Agendamento
        </Button>
      </div>
    </div>
  );
};

export default SimpleEnhancedBooking;