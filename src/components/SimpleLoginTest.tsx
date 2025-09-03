import React, { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { hashPassword } from '@/utils/setupPassword';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';

const SimpleLoginTest: React.FC = () => {
  const [email, setEmail] = useState('thelo1980@gmail.com');
  const [password, setPassword] = useState('msa198320');
  const [result, setResult] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const testLogin = async () => {
    setLoading(true);
    setResult('Testando login...');
    
    try {
      // 1. Buscar usuário no banco
      const { data: user, error: userError } = await supabase
        .from('employees')
        .select('*')
        .eq('email', email)
        .single();

      if (userError) {
        setResult(`Erro ao buscar usuário: ${userError.message}`);
        return;
      }

      if (!user) {
        setResult('Usuário não encontrado');
        return;
      }

      // 2. Verificar se tem coluna password
      if (!user.password) {
        setResult('Usuário encontrado mas sem senha configurada');
        return;
      }

      // 3. Testar hash da senha
      const hashedPassword = hashPassword(password);
      
      setResult(`
Usuário encontrado: ${user.name}
Email: ${user.email}
Senha no banco: ${user.password}
Senha digitada: ${password}
Hash calculado: ${hashedPassword}
Senhas coincidem: ${user.password === hashedPassword ? 'SIM ✅' : 'NÃO ❌'}
Status ativo: ${user.is_active ? 'SIM' : 'NÃO'}
`);

    } catch (error) {
      setResult(`Erro: ${error}`);
    } finally {
      setLoading(false);
    }
  };

  const updatePassword = async () => {
    setLoading(true);
    setResult('Atualizando senha...');
    
    try {
      const hashedPassword = hashPassword(password);
      
      const { error } = await supabase
        .from('employees')
        .update({ password: hashedPassword })
        .eq('email', email);

      if (error) {
        setResult(`Erro ao atualizar senha: ${error.message}`);
        return;
      }

      setResult('Senha atualizada com sucesso! Teste o login novamente.');
    } catch (error) {
      setResult(`Erro: ${error}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>🔍 Teste Simples de Login</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <label>Email:</label>
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        
        <div className="space-y-2">
          <label>Senha:</label>
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        
        <div className="flex gap-2">
          <Button onClick={testLogin} disabled={loading}>
            {loading ? 'Testando...' : 'Testar Login'}
          </Button>
          <Button onClick={updatePassword} disabled={loading} variant="outline">
            Atualizar Senha
          </Button>
        </div>
        
        {result && (
          <div className="mt-4 p-4 bg-gray-100 rounded-lg">
            <pre className="whitespace-pre-wrap text-sm">{result}</pre>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default SimpleLoginTest;