import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { setupEmployeePasswords } from '@/utils/setupPassword';
import { useToast } from '@/hooks/use-toast';

const TestEmployeePassword = () => {
  const [hasPasswordColumn, setHasPasswordColumn] = useState<boolean | null>(null);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSettingUp, setIsSettingUp] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const checkPasswordColumn = async () => {
    try {
      setLoading(true);
      
      // Tentar buscar funcionários com coluna password
      const { data, error } = await supabase
        .from('employees')
        .select('id, name, email, password')
        .limit(5);
      
      if (error) {
        console.error('Erro ao verificar coluna password:', error);
        setHasPasswordColumn(false);
        setEmployees([]);
      } else {
        setHasPasswordColumn(true);
        setEmployees(data || []);
      }
    } catch (error) {
      console.error('Erro:', error);
      setHasPasswordColumn(false);
      setEmployees([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSetupPasswords = async () => {
    setIsSettingUp(true);
    try {
      const success = await setupEmployeePasswords();
      if (success) {
        toast({
          title: "Sucesso",
          description: "Sistema de senhas configurado com sucesso!",
        });
        // Recarregar dados
        await checkPasswordColumn();
      } else {
        toast({
          title: "Erro",
          description: "Erro ao configurar sistema de senhas.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Erro ao configurar senhas:', error);
      toast({
        title: "Erro",
        description: "Erro ao configurar sistema de senhas.",
        variant: "destructive",
      });
    } finally {
      setIsSettingUp(false);
    }
  };

    checkPasswordColumn();
  }, []);

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {loading ? (
            <AlertCircle className="h-5 w-5 text-yellow-500" />
          ) : hasPasswordColumn ? (
            <CheckCircle className="h-5 w-5 text-green-500" />
          ) : (
            <XCircle className="h-5 w-5 text-red-500" />
          )}
          Status do Sistema de Senhas
        </CardTitle>
        <CardDescription>
          Verificação e configuração da coluna password na tabela employees
        </CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <p>Verificando sistema de senhas...</p>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Badge variant={hasPasswordColumn ? "default" : "destructive"}>
                  {hasPasswordColumn ? "Configurado" : "Não Configurado"}
                </Badge>
                <span className="text-sm text-gray-600">
                  {hasPasswordColumn 
                    ? "Coluna password existe na tabela employees" 
                    : "Coluna password NÃO existe na tabela employees"
                  }
                </span>
              </div>
              
              {!hasPasswordColumn && (
                <Button 
                  onClick={handleSetupPasswords}
                  disabled={isSettingUp}
                  size="sm"
                >
                  {isSettingUp ? "Configurando..." : "Configurar Senhas"}
                </Button>
              )}
            </div>
            
            {hasPasswordColumn && employees.length > 0 && (
              <div>
                <h4 className="font-medium mb-2">Funcionários ({employees.length}):</h4>
                <div className="space-y-2">
                  {employees.map((emp) => (
                    <div key={emp.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                      <div>
                        <span className="font-medium">{emp.name}</span>
                        <span className="text-gray-500 ml-2">({emp.email})</span>
                      </div>
                      <Badge variant={emp.password ? "default" : "secondary"}>
                        {emp.password ? "Com senha" : "Sem senha"}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default TestEmployeePassword;