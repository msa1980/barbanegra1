import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { checkPaymentStatus as checkPaymentStatusAPI } from '../api/asaas';
import { checkUserMonthlyFeeStatus } from '../api/monthlyFeePayments';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  userType: 'superadmin' | 'admin' | 'customer' | null;
  paymentStatus: 'valid' | 'expired' | 'none' | 'loading';
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signUp: (email: string, password: string, fullName?: string, phone?: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  checkUserType: () => Promise<'superadmin' | 'admin' | 'customer' | null>;
  checkPaymentStatus: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [userType, setUserType] = useState<'superadmin' | 'admin' | 'customer' | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<'valid' | 'expired' | 'none' | 'loading'>('loading');

  useEffect(() => {
    // Inicializar estado com persistência no localStorage
    const initializeAuth = async () => {
      try {
        // Verificar se há sessão salva no localStorage
        const savedSession = localStorage.getItem('auth_session');
        const savedUser = localStorage.getItem('auth_user');
        const savedUserType = localStorage.getItem('auth_user_type');
        
        if (savedSession && savedUser && savedUserType) {
          const session = JSON.parse(savedSession);
          const user = JSON.parse(savedUser);
          const userType = savedUserType as 'superadmin' | 'admin' | 'customer';
          
          console.log('🔍 [AuthContext] Sessão encontrada no localStorage:', { session, user, userType });
          
          // Verificar se a sessão não expirou
          const now = Date.now();
          const sessionValid = session.expires_at && session.expires_at > now;
          console.log('⏰ [AuthContext] Verificação de expiração:', { expires_at: session.expires_at, now, sessionValid });
          
          if (sessionValid) {
            console.log('✅ [AuthContext] Sessão válida, restaurando estado do usuário');
            setSession(session);
            setUser(user);
            setUserType(userType);
            
            // Verificar status do pagamento para admins
            if (userType === 'admin' || userType === 'superadmin') {
              console.log('💰 [AuthContext] Verificando pagamento para admin/superadmin');
              checkPaymentStatusInternal(user.id);
            } else {
              console.log('👤 [AuthContext] Cliente não precisa de verificação de pagamento');
              setPaymentStatus('none'); // Clientes não precisam de pagamento
            }
          } else {
            console.log('❌ [AuthContext] Sessão expirada, limpando localStorage');
            // Sessão expirada, limpar localStorage
            localStorage.removeItem('auth_session');
            localStorage.removeItem('auth_user');
            localStorage.removeItem('auth_user_type');
            setPaymentStatus('none');
          }
        } else {
          setPaymentStatus('none');
        }
      } catch (error) {
        console.error('Failed to initialize auth:', error);
        // Limpar dados corrompidos do localStorage
        localStorage.removeItem('auth_session');
        localStorage.removeItem('auth_user');
        localStorage.removeItem('auth_user_type');
        setSession(null);
        setUser(null);
        setUserType(null);
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();
  }, []);

  const checkPaymentStatusInternal = async (userId: string) => {
    console.log('🔍 [checkPaymentStatusInternal] Verificando status de pagamento para userId:', userId);
    console.log('🔍 [checkPaymentStatusInternal] Email do usuário:', user?.email);
    
    // Definir status como loading no início
    setPaymentStatus('loading');
    
    try {
      if (user?.email) {
        console.log('📧 [checkPaymentStatusInternal] Verificando com email:', user.email);
        
        // Tentar primeiro com o novo sistema usando email
        const result = await checkUserMonthlyFeeStatus(user.email);
        console.log('💰 [checkPaymentStatusInternal] Resultado da verificação de mensalidade:', result);
        
        if (result.hasValidPayment) {
          console.log('✅ [checkPaymentStatusInternal] Pagamento válido encontrado! Definindo status como valid');
          setPaymentStatus('valid');
          return;
        } else {
          console.log('❌ [checkPaymentStatusInternal] Nenhum pagamento válido encontrado no novo sistema');
        }
      } else {
        console.log('⚠️ [checkPaymentStatusInternal] Email do usuário não disponível');
      }
      
      // Fallback para o sistema antigo usando userId
      console.log('🔄 [checkPaymentStatusInternal] Tentando sistema antigo com userId:', userId);
      const result = await checkPaymentStatusAPI(userId);
      console.log('🏦 [checkPaymentStatusInternal] Resultado do sistema antigo:', result);
      
      if (result.success && result.data?.status === 'VALID') {
        console.log('✅ [checkPaymentStatusInternal] Pagamento válido no sistema antigo! Definindo status como valid');
        setPaymentStatus('valid');
      } else {
        console.log('❌ [checkPaymentStatusInternal] Pagamento expirado ou inválido. Definindo status como expired');
        setPaymentStatus('expired');
      }
    } catch (error) {
      console.error('❌ [checkPaymentStatusInternal] Erro ao verificar status de pagamento:', error);
      console.log('🚨 [checkPaymentStatusInternal] Definindo status como expired devido ao erro');
      setPaymentStatus('expired');
    }
  };

  const checkPaymentStatus = async () => {
    if (user && (userType === 'admin' || userType === 'superadmin')) {
      await checkPaymentStatusInternal(user.id);
    }
  };

  // Efeito para verificar pagamento periodicamente
  useEffect(() => {
    if (user && (userType === 'admin' || userType === 'superadmin')) {
      // Verificar pagamento a cada 5 minutos
      const interval = setInterval(() => {
        checkPaymentStatusInternal(user.id);
      }, 5 * 60 * 1000);

      return () => clearInterval(interval);
    }
  }, [user, userType]);

  

  const signIn = async (email: string, password: string) => {
    // Remover autenticação do Supabase Auth - usar apenas tabela customers
    // const { error } = await supabase.auth.signInWithPassword({
    //   email,
    //   password,
    // });
    // return { error };

    try {
      // Primeiro, verificar se é um funcionário (admin)
      const { data: employee, error: employeeError } = await supabase
        .from('employees')
        .select('id, name, email')
        .eq('email', email)
        .single();

      if (employee && !employeeError) {
        // É um funcionário/admin
        const mockUser = {
          id: employee.id,
          email: employee.email,
          user_metadata: { name: employee.name }
        };

        const mockSession = {
          user: mockUser,
          access_token: 'mock_token',
          expires_at: Date.now() + 3600000 // 1 hora
        };

        // Definir estado baseado no nome do usuário
        const userTypeToSet = employee.name === 'Administrador' ? 'superadmin' : 'admin';
        setUser(mockUser as any);
        setSession(mockSession as any);
        setUserType(userTypeToSet);
        
        // Salvar no localStorage para persistência
        localStorage.setItem('auth_session', JSON.stringify(mockSession));
        localStorage.setItem('auth_user', JSON.stringify(mockUser));
        localStorage.setItem('auth_user_type', userTypeToSet);

        // Verificar status do pagamento para admins
        if (userTypeToSet === 'admin' || userTypeToSet === 'superadmin') {
          checkPaymentStatusInternal(employee.id);
        } else {
          setPaymentStatus('none');
        }

        return { error: null };
      }

      // Se não é funcionário, verificar se é cliente
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id, name, email')
        .eq('email', email)
        .single();

      if (customer && !customerError) {
        // É um cliente
        const mockUser = {
          id: customer.id,
          email: customer.email,
          user_metadata: { name: customer.name }
        };

        const mockSession = {
          user: mockUser,
          access_token: 'mock_token',
          expires_at: Date.now() + 3600000 // 1 hora
        };

        // Definir estado como customer
        setUser(mockUser as any);
        setSession(mockSession as any);
        setUserType('customer');
        
        // Salvar no localStorage para persistência
        localStorage.setItem('auth_session', JSON.stringify(mockSession));
        localStorage.setItem('auth_user', JSON.stringify(mockUser));
        localStorage.setItem('auth_user_type', 'customer');

        // Clientes não precisam de pagamento
        setPaymentStatus('none');

        return { error: null };
      }

      // Se não encontrou nem funcionário nem cliente
      return { error: { message: 'Email não encontrado.' } };
      
    } catch (error) {
      console.error('Erro no login:', error);
      return { error: { message: 'Erro ao fazer login. Tente novamente.' } };
    }
  };

  const signUp = async (email: string, password: string, fullName?: string, phone?: string) => {
    // Remover criação no Firebase/Supabase Auth - usar apenas tabela customers
    // const redirectUrl = `${window.location.origin}/`;
    // 
    // const { data, error } = await supabase.auth.signUp({
    //   email,
    //   password,
    //   options: {
    //     emailRedirectTo: redirectUrl
    //   }
    // });

    // Criar registro apenas na tabela customers
    try {
      // Verificar se já existe um registro para este email
      const { data: existingCustomer } = await supabase
        .from('customers')
        .select('id')
        .eq('email', email)
        .single();

      // Se já existe, retornar erro
      if (existingCustomer) {
        return { error: { message: 'Já existe uma conta com este email.' } };
      }

      // Criar novo registro na tabela customers
      const { data: newCustomer, error: customerError } = await supabase
        .from('customers')
        .insert([
          {
            name: fullName || 'Cliente',
            email: email,
            phone: phone || '',
            created_at: new Date().toISOString()
          }
        ])
        .select()
        .single();
      
      if (customerError) {
        console.error('Erro ao criar registro do cliente:', customerError);
        return { error: { message: 'Erro ao criar conta do cliente. Tente novamente.' } };
      }

      // Simular usuário logado após cadastro bem-sucedido
      const mockUser = {
        id: newCustomer.id,
        email: newCustomer.email,
        user_metadata: { full_name: newCustomer.name },
        app_metadata: {},
        aud: 'authenticated',
        created_at: newCustomer.created_at
      } as User;

      const mockSession = {
        access_token: 'mock-token',
        refresh_token: 'mock-refresh-token',
        expires_in: 3600,
        token_type: 'bearer',
        user: mockUser
      } as Session;

      // Definir estado do usuário
      setUser(mockUser);
      setSession(mockSession);
      setUserType('customer');
      
      // Salvar no localStorage para persistência
      localStorage.setItem('auth_session', JSON.stringify(mockSession));
      localStorage.setItem('auth_user', JSON.stringify(mockUser));
      localStorage.setItem('auth_user_type', 'customer');

      // Retornar sucesso
      return { error: null };
      
    } catch (customerError) {
      console.error('Erro ao criar registro do cliente:', customerError);
      return { error: { message: 'Erro ao criar conta do cliente. Tente novamente.' } };
    }
  };

  const signOut = async () => {
    // Remover logout do Supabase Auth - limpar estado manualmente
    // await supabase.auth.signOut();
    
    // Limpar estado manualmente
    setUser(null);
    setSession(null);
    setUserType(null);
    setPaymentStatus('none');
    
    // Limpar localStorage
    localStorage.removeItem('auth_session');
    localStorage.removeItem('auth_user');
    localStorage.removeItem('auth_user_type');
  };

  const checkUserType = async (currentUser?: User): Promise<'superadmin' | 'admin' | 'customer' | null> => {
    const userToCheck = currentUser || user;
    
    if (!userToCheck || !userToCheck.email) {
      console.log('checkUserType: Nenhum usuário logado');
      return null;
    }

    console.log('checkUserType: Verificando tipo para email:', userToCheck.email);

    try {
      // Primeiro verifica se o usuário existe na tabela customers
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('email', userToCheck.email)
        .single();

      console.log('checkUserType: Resultado da consulta customers - customer:', customer, 'error:', customerError);

      if (!customerError && customer) {
        console.log('checkUserType: Usuário é CUSTOMER');
        return 'customer';
      }

      // Se não é customer, verifica se existe na tabela employees (admins)
      const { data: employee, error: employeeError } = await supabase
        .from('employees')
        .select('id, name')
        .eq('email', userToCheck.email)
        .single();

      console.log('checkUserType: Resultado da consulta employees - employee:', employee, 'error:', employeeError);

      if (!employeeError && employee) {
        const userTypeToReturn = employee.name === 'Administrador' ? 'superadmin' : 'admin';
        console.log('checkUserType: Usuário é', userTypeToReturn.toUpperCase());
        return userTypeToReturn;
      }

      // Se não está em nenhuma tabela, retorna null
      console.log('checkUserType: Usuário não encontrado em nenhuma tabela');
      return null;
    } catch (error) {
      console.error('Erro ao verificar tipo de usuário:', error);
      return null; // Retorna null em caso de erro
    }
  };

  const value = {
    user,
    session,
    loading,
    userType,
    paymentStatus,
    signIn,
    signUp,
    signOut,
    checkUserType,
    checkPaymentStatus,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};