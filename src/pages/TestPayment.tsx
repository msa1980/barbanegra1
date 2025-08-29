import React, { useState } from 'react';
import { checkUserMonthlyFeeStatus } from '../api/monthlyFeePayments';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';

const TestPayment: React.FC = () => {
  const [result, setResult] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { user, paymentStatus, checkPaymentStatus } = useAuth();

  const testPaymentCheck = async () => {
    setIsLoading(true);
    try {
      console.log('Testando verificação de pagamento para:', user?.email);
      
      if (user?.email) {
        const paymentResult = await checkUserMonthlyFeeStatus(user.email);
        console.log('Resultado da verificação:', paymentResult);
        setResult(paymentResult);
      } else {
        setResult({ error: 'Usuário não logado ou email não encontrado' });
      }
    } catch (error) {
      console.error('Erro no teste:', error);
      setResult({ error: String(error) });
    } finally {
      setIsLoading(false);
    }
  };

  const testDirectPaymentCheck = async () => {
    try {
      console.log('🧪 Testando verificação direta de pagamento...');
      console.log('📧 Email sendo testado: thelo1980@gmail.com');
      
      const result = await checkUserMonthlyFeeStatus('thelo1980@gmail.com');
      console.log('🎯 Resultado da verificação direta:', result);
      
      // Verificar também se o usuário está logado
      const authUser = JSON.parse(localStorage.getItem('auth_user') || 'null');
      const authSession = JSON.parse(localStorage.getItem('auth_session') || 'null');
      const authUserType = localStorage.getItem('auth_user_type');
      
      console.log('👤 Estado da autenticação:', {
        user: authUser,
        session: authSession,
        userType: authUserType
      });
      
      setTestResult(`
Verificação direta: ${JSON.stringify(result, null, 2)}

Estado da auth:
User: ${authUser?.email || 'Não logado'}
Type: ${authUserType || 'Não definido'}
Session válida: ${authSession ? 'Sim' : 'Não'}
       `);
    } catch (error) {
      console.error('❌ Erro no teste direto:', error);
      setTestResult(`Erro no teste direto: ${error.message}`);
    }
  };

  const forceRefreshAuth = async () => {
    setIsLoading(true);
    try {
      console.log('🔄 Forçando atualização do status de pagamento...');
      await checkPaymentStatus();
      console.log('✅ Status de pagamento atualizado');
    } catch (error) {
      console.error('❌ Erro ao atualizar status:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const clearCacheAndRefresh = () => {
    console.log('🧹 Limpando cache do localStorage...');
    localStorage.removeItem('auth_session');
    localStorage.removeItem('auth_user');
    localStorage.removeItem('auth_user_type');
    console.log('✅ Cache limpo. Recarregue a página para fazer login novamente.');
    setResult({ message: 'Cache limpo. Recarregue a página para fazer login novamente.' });
  };

  const forceLoginThelo = async () => {
    setIsLoading(true);
    try {
      console.log('🔐 Forçando login do usuário thelo1980@gmail.com...');
      
      // Simular login manual
      const mockUser = {
        id: '4a295978-76ba-4727-b16e-a9553e186d96',
        email: 'thelo1980@gmail.com',
        user_metadata: { name: 'Thelo Admin' }
      };

      const mockSession = {
        user: mockUser,
        access_token: 'mock_token',
        expires_at: Date.now() + 3600000 // 1 hora
      };

      // Salvar no localStorage
      localStorage.setItem('auth_session', JSON.stringify(mockSession));
      localStorage.setItem('auth_user', JSON.stringify(mockUser));
      localStorage.setItem('auth_user_type', 'admin');
      
      console.log('✅ Login forçado salvo no localStorage. Recarregue a página.');
      setResult({ message: 'Login forçado salvo. Recarregue a página para ver o efeito.' });
    } catch (error) {
      console.error('❌ Erro ao forçar login:', error);
      setResult({ error: 'Erro ao forçar login' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-6">
      <Card>
        <CardHeader>
          <CardTitle>Teste de Verificação de Pagamento</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-4 bg-gray-50 rounded">
            <h3 className="font-semibold mb-2">Status Atual:</h3>
            <p><strong>Email:</strong> {user?.email || 'Não logado'}</p>
            <p><strong>Status de Pagamento:</strong> {paymentStatus}</p>
          </div>
          
          <div className="flex gap-2">
            <Button 
              onClick={testPaymentCheck} 
              disabled={isLoading}
              className="flex-1"
            >
              {isLoading ? 'Testando...' : 'Testar Verificação'}
            </Button>
            
            <Button 
              onClick={testDirectPaymentCheck} 
              disabled={isLoading}
              variant="secondary"
              className="flex-1"
            >
              Teste Direto Thelo
            </Button>
            
            <Button 
              onClick={forceRefreshAuth} 
              disabled={isLoading}
              variant="outline"
              className="flex-1"
            >
              {isLoading ? 'Atualizando...' : 'Forçar Atualização'}
            </Button>
            
            <Button 
               onClick={clearCacheAndRefresh}
               variant="destructive"
               className="flex-1"
             >
               Limpar Cache
             </Button>
             
             <Button 
               onClick={forceLoginThelo}
               disabled={isLoading}
               variant="outline"
               className="flex-1"
             >
               {isLoading ? 'Forçando...' : 'Forçar Login Thelo'}
             </Button>
          </div>
          
          {result && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded">
              <h3 className="font-semibold mb-2">Resultado do Teste:</h3>
              <pre className="text-sm overflow-auto">
                {JSON.stringify(result, null, 2)}
              </pre>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default TestPayment;