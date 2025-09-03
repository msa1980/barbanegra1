import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { checkPaymentStatus as checkPaymentStatusAPI } from '../api/asaas';
import { checkUserMonthlyFeeStatus } from '../api/monthlyFeePayments';
import { hashPassword } from '@/utils/setupPassword';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  userType: 'superadmin' | 'admin' | 'customer' | null;
  employeeId: string | null;
  paymentStatus: 'valid' | 'expired' | 'none' | 'loading';
  daysRemaining: number;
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
  const [employeeId, setEmployeeId] = useState<string | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<'valid' | 'expired' | 'none' | 'loading'>('loading');
  const [daysRemaining, setDaysRemaining] = useState<number>(0);

  useEffect(() => {
    // Inicializar estado com persistência no localStorage
    const initializeAuth = async () => {
      try {
        // Verificar se há sessão salva no localStorage
        const savedSession = localStorage.getItem('auth_session');
        const savedUser = localStorage.getItem('auth_user');
        const savedUserType = localStorage.getItem('auth_user_type');
        const savedEmployeeId = localStorage.getItem('auth_employee_id');
        
        if (savedSession && savedUser && savedUserType) {
          const session = JSON.parse(savedSession);
          const user = JSON.parse(savedUser);
          const userType = savedUserType as 'superadmin' | 'admin' | 'customer';
          const employeeId = savedEmployeeId || null;
          
          console.log('🔍 [AuthContext] Sessão encontrada no localStorage:', { session, user, userType });
          
          // Verificar se a sessão não expirou (com margem de segurança de 24 horas)
          const now = Date.now();
          const marginMs = 24 * 60 * 60 * 1000; // 24 horas em milissegundos
          const sessionValid = !session.expires_at || (session.expires_at + marginMs) > now;
          console.log('⏰ [AuthContext] Verificação de expiração:', { expires_at: session.expires_at, now, sessionValid, margin: marginMs, expiresWithMargin: session.expires_at + marginMs });
          
          if (sessionValid) {
            console.log('✅ [AuthContext] Sessão válida, restaurando estado do usuário');
            setSession(session);
            setUser(user);
            setUserType(userType);
            setEmployeeId(employeeId);
            
            // Verificar status do pagamento para admins
            if (userType === 'admin' || userType === 'superadmin') {
              console.log('💰 [AuthContext] Verificando pagamento para admin/superadmin');
              checkPaymentStatusInternal(user.email || '');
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
            localStorage.removeItem('auth_employee_id');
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
        localStorage.removeItem('auth_employee_id');
        setSession(null);
        setUser(null);
        setUserType(null);
        setEmployeeId(null);
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();
  }, []);

  const checkPaymentStatusInternal = async (userEmail: string) => {
    console.log('🔍 [checkPaymentStatusInternal] Verificando status de pagamento para email:', userEmail);
    
    // Definir status como loading no início
    setPaymentStatus('loading');
    
    try {
      if (userEmail) {
        console.log('📧 [checkPaymentStatusInternal] Verificando com email:', userEmail);
        
        // Verificar na nova tabela de mensalidades
        const monthlyFeeResult = await checkUserMonthlyFeeStatus(userEmail);
        console.log('💰 [checkPaymentStatusInternal] Resultado da verificação de mensalidade:', monthlyFeeResult);
        
        if (monthlyFeeResult.hasValidPayment) {
          console.log('✅ [checkPaymentStatusInternal] Pagamento válido encontrado! Definindo status como valid');
          // Calcular dias restantes até o vencimento
          if (monthlyFeeResult.expiresAt) {
            const expiresAt = new Date(monthlyFeeResult.expiresAt);
            const now = new Date();
            const timeDiff = expiresAt.getTime() - now.getTime();
            const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));
            setDaysRemaining(Math.max(0, daysDiff));
            console.log('📅 Dias restantes:', daysDiff);
          }
          setPaymentStatus('valid');
          return;
        } else {
          console.log('❌ [checkPaymentStatusInternal] Nenhum pagamento válido encontrado');
          setPaymentStatus('expired');
          setDaysRemaining(0);
          return;
        }
      } else {
        console.log('⚠️ [checkPaymentStatusInternal] Email do usuário não disponível');
        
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
      }
    } catch (error) {
      console.error('❌ [checkPaymentStatusInternal] Erro ao verificar status de pagamento:', error);
      console.log('🚨 [checkPaymentStatusInternal] Definindo status como expired devido ao erro');
      setPaymentStatus('expired');
      setDaysRemaining(0);
    }
  };

  const checkPaymentStatus = async () => {
    // Apenas o usuário 'Administrador' precisa pagar mensalidade
    if (user && userType === 'superadmin') {
      await checkPaymentStatusInternal(user.email || '');
    }
  };

  // Efeito para verificar pagamento periodicamente
  useEffect(() => {
    // Apenas o usuário 'Administrador' precisa pagar mensalidade
    if (user && userType === 'superadmin') {
      // Verificar pagamento a cada 5 minutos
      const interval = setInterval(() => {
        checkPaymentStatusInternal(user.email || '');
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
      // Primeiro, verificar se é um funcionário (admin) - buscar apenas por email
      const { data: employee, error: employeeError } = await supabase
        .from('employees')
        .select('id, name, email, password')
        .eq('email', email)
        .single();

      if (employee && !employeeError) {
        // Validar senha usando hash
        const hashedInputPassword = hashPassword(password);
        if (employee.password !== hashedInputPassword) {
          return { error: { message: 'Email ou senha incorretos.' } };
        }
        
        // Definir estado baseado no nome do usuário
        const userTypeToSet = employee.name === 'Administrador' ? 'superadmin' : 'admin';
        
        // Criar uma sessão mockada válida
        const mockSession = {
          access_token: `mock_token_${Date.now()}`,
          refresh_token: `mock_refresh_${Date.now()}`,
          expires_in: 3600,
          expires_at: Math.floor(Date.now() / 1000) + 3600,
          token_type: 'bearer',
          user: {
            id: `employee_${employee.id}`,
            email: employee.email,
            user_metadata: { name: employee.name, employee_id: employee.id },
            app_metadata: {},
            aud: 'authenticated',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          }
        };
        
        const customUser = mockSession.user;
        
        setUser(customUser as any);
        setSession(mockSession as any);
        setUserType(userTypeToSet);
        setEmployeeId(employee.id);
        
        // Salvar no localStorage para persistência
        localStorage.setItem('auth_session', JSON.stringify(mockSession));
        localStorage.setItem('auth_user', JSON.stringify(customUser));
        localStorage.setItem('auth_user_type', userTypeToSet);
        localStorage.setItem('auth_employee_id', employee.id);

        // Verificar status do pagamento apenas para o Administrador
        if (userTypeToSet === 'superadmin') {
          checkPaymentStatusInternal(employee.email);
        } else {
          // Funcionários regulares não precisam pagar mensalidade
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
        // Criar uma sessão mockada válida para o cliente
        const mockSession = {
          access_token: `mock_token_${Date.now()}`,
          refresh_token: `mock_refresh_${Date.now()}`,
          expires_in: 3600,
          expires_at: Math.floor(Date.now() / 1000) + 3600,
          token_type: 'bearer',
          user: {
            id: `customer_${customer.id}`,
            email: customer.email,
            user_metadata: { name: customer.name, customer_id: customer.id },
            app_metadata: {},
            aud: 'authenticated',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          }
        };
        
        const customUser = mockSession.user;

        // Definir estado como customer
        setUser(customUser as any);
        setSession(mockSession as any);
        setUserType('customer');
        setEmployeeId(null);
        
        // Salvar no localStorage para persistência
        localStorage.setItem('auth_session', JSON.stringify(mockSession));
        localStorage.setItem('auth_user', JSON.stringify(customUser));
        localStorage.setItem('auth_user_type', 'customer');

        // Clientes não precisam de pagamento
        setPaymentStatus('none');

        return { error: null };
      }

      // Se não encontrou nem funcionário nem cliente
      return { error: { message: 'Email ou senha incorretos.' } };
      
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
        expires_in: 30 * 24 * 3600, // 30 dias em segundos
        expires_at: Date.now() + (30 * 24 * 3600000), // 30 dias em milissegundos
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
    setEmployeeId(null);
    setPaymentStatus('none');
    
    // Limpar localStorage
    localStorage.removeItem('auth_session');
    localStorage.removeItem('auth_user');
    localStorage.removeItem('auth_user_type');
    localStorage.removeItem('auth_employee_id');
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
    employeeId,
    paymentStatus,
    daysRemaining,
    signIn,
    signUp,
    signOut,
    checkUserType,
    checkPaymentStatus,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};