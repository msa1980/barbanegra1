import React, { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { hashPassword } from '@/utils/setupPassword';
import { useToast } from '@/hooks/use-toast';

const DebugLogin = () => {
  const [email, setEmail] = useState('thelo1980@gmail.com');
  const [password, setPassword] = useState('msa198320');
  const [userInfo, setUserInfo] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const checkUser = async () => {
    setLoading(true);
    try {
      // Buscar usuário na tabela employees
      const { data: employee, error } = await supabase
        .from('employees')
        .select('*')
        .eq('email', email)
        .single();

      if (error) {
        console.error('Erro ao buscar usuário:', error);
        setUserInfo({ error: 'Usuário não encontrado na tabela employees' });
      } else {
        setUserInfo(employee);
      }
    } catch (error) {
      console.error('Erro:', error);
      setUserInfo({ error: 'Erro ao verificar usuário' });
    } finally {
      setLoading(false);
    }
  };

  const testPasswordHash = () => {
    const hashedPassword = hashPassword(password);
    console.log('Senha original:', password);
    console.log('Senha com hash:', hashedPassword);
    
    if (userInfo && userInfo.password) {
      console.log('Senha no banco:', userInfo.password);
      console.log('Senhas coincidem?', userInfo.password === hashedPassword);
      
      toast({
        title: "Teste de Hash",
        description: `Hash gerado: ${hashedPassword}\nSenha no banco: ${userInfo.password}\nCoincidem: ${userInfo.password === hashedPassword ? 'SIM' : 'NÃO'}`,
      });
    }
  };

  const updateUserPassword = async () => {
    if (!userInfo || !userInfo.id) {
      toast({
        title: "Erro",
        description: "Usuário não encontrado",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const hashedPassword = hashPassword(password);
      
      const { error } = await supabase
        .from('employees')
        .update({ password: hashedPassword })
        .eq('id', userInfo.id);

      if (error) {
        console.error('Erro ao atualizar senha:', error);
        toast({
          title: "Erro",
          description: "Erro ao atualizar senha",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Sucesso",
          description: "Senha atualizada com sucesso!",
        });
        // Recarregar dados do usuário
        await checkUser();
      }
    } catch (error) {
      console.error('Erro:', error);
      toast({
        title: "Erro",
        description: "Erro ao atualizar senha",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle>Debug de Login - thelo1980@gmail.com</CardTitle>
        <CardDescription>
          Ferramenta para debugar problemas de login do usuário administrativo
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="password">Senha</Label>
            <Input
              id="password"
              type="text"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        </div>

        <div className="flex gap-2">
          <Button onClick={checkUser} disabled={loading}>
            {loading ? 'Verificando...' : 'Verificar Usuário'}
          </Button>
          <Button onClick={testPasswordHash} variant="outline">
            Testar Hash
          </Button>
          <Button onClick={updateUserPassword} variant="secondary" disabled={loading}>
            Atualizar Senha
          </Button>
        </div>

        {userInfo && (
          <div className="mt-4 p-4 bg-gray-50 rounded">
            <h4 className="font-medium mb-2">Informações do Usuário:</h4>
            {userInfo.error ? (
              <Badge variant="destructive">{userInfo.error}</Badge>
            ) : (
              <div className="space-y-2">
                <p><strong>ID:</strong> {userInfo.id}</p>
                <p><strong>Nome:</strong> {userInfo.name}</p>
                <p><strong>Email:</strong> {userInfo.email}</p>
                <p><strong>Posição:</strong> {userInfo.position}</p>
                <p><strong>Ativo:</strong> {userInfo.is_active ? 'Sim' : 'Não'}</p>
                <p><strong>Senha no banco:</strong> {userInfo.password || 'Não definida'}</p>
                <p><strong>Hash da senha atual:</strong> {hashPassword(password)}</p>
                <div className="flex items-center gap-2">
                  <strong>Status da senha:</strong>
                  <Badge variant={userInfo.password === hashPassword(password) ? 'default' : 'destructive'}>
                    {userInfo.password === hashPassword(password) ? 'Correta' : 'Incorreta'}
                  </Badge>
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default DebugLogin;