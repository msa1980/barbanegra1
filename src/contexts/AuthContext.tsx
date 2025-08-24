import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  userType: 'admin' | 'customer' | null;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signUp: (email: string, password: string, fullName?: string, phone?: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  checkUserType: () => Promise<'admin' | 'customer' | null>;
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
  const [userType, setUserType] = useState<'admin' | 'customer' | null>(null);

  useEffect(() => {
    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state changed:', event, session?.user?.email);
        
        if (event === 'SIGNED_OUT') {
          setSession(null);
          setUser(null);
          setUserType(null);
        } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
          setSession(session);
          setUser(session?.user ?? null);
          // Verificar tipo de usuário quando fizer login
          if (session?.user) {
            console.log('AuthContext: Verificando tipo de usuário após login');
            checkUserType(session.user).then((type) => {
              console.log('AuthContext: Definindo userType como:', type);
              setUserType(type);
            });
          }
        } else {
          setSession(session);
          setUser(session?.user ?? null);
          if (session?.user) {
            checkUserType(session.user).then(setUserType);
          }
        }
        
        setLoading(false);
      }
    );

    // Get initial session with error handling
    const initializeAuth = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('Error getting session:', error);
          // If there's an error getting session, clear any stored auth data
          await supabase.auth.signOut();
          setSession(null);
          setUser(null);
        } else {
          setSession(session);
          setUser(session?.user ?? null);
          // Verificar tipo de usuário na inicialização
          if (session?.user) {
            console.log('AuthContext: Verificando tipo de usuário na inicialização');
            checkUserType(session.user).then((type) => {
              console.log('AuthContext: Definindo userType na inicialização como:', type);
              setUserType(type);
            });
          }
        }
      } catch (error) {
        console.error('Failed to initialize auth:', error);
        setSession(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error };
  };

  const signUp = async (email: string, password: string, fullName?: string, phone?: string) => {
    const redirectUrl = `${window.location.origin}/`;
    
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl
      }
    });

    // Se o cadastro foi bem-sucedido, criar registro na tabela customers
    if (!error && data.user) {
      try {
        // Verificar se já existe um registro para este email
        const { data: existingCustomer } = await supabase
          .from('customers')
          .select('id')
          .eq('email', email)
          .single();

        // Se não existe, criar novo registro
        if (!existingCustomer) {
          const { error: customerError } = await supabase
            .from('customers')
            .insert([
              {
                name: fullName || 'Cliente',
                email: email,
                phone: phone || '',
                created_at: new Date().toISOString()
              }
            ]);
          
          if (customerError) {
            console.error('Erro ao criar registro do cliente:', customerError);
            // Retornar erro se não conseguir criar o registro do cliente
            return { error: { message: 'Erro ao criar conta do cliente. Tente novamente.' } };
          }
        }
      } catch (customerError) {
        console.error('Erro ao criar registro do cliente:', customerError);
        return { error: { message: 'Erro ao criar conta do cliente. Tente novamente.' } };
      }
    }

    return { error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const checkUserType = async (sessionUser?: User | null): Promise<'admin' | 'customer' | null> => {
    const currentUser = sessionUser || user;
    
    if (!currentUser?.email) {
      console.log('checkUserType: Nenhum usuário logado');
      return null;
    }

    console.log('checkUserType: Verificando tipo para email:', currentUser.email);

    try {
      // Primeiro verifica se o usuário existe na tabela customers
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('email', currentUser.email)
        .single();

      console.log('checkUserType: Resultado da consulta customers - customer:', customer, 'error:', customerError);

      if (!customerError && customer) {
        console.log('checkUserType: Usuário é CUSTOMER');
        return 'customer';
      }

      // Se não é customer, verifica se existe na tabela employees (admins)
      const { data: employee, error: employeeError } = await supabase
        .from('employees')
        .select('id')
        .eq('email', currentUser.email)
        .single();

      console.log('checkUserType: Resultado da consulta employees - employee:', employee, 'error:', employeeError);

      if (!employeeError && employee) {
        console.log('checkUserType: Usuário é ADMIN');
        return 'admin';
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
    signIn,
    signUp,
    signOut,
    checkUserType,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};