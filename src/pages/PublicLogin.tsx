import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Scissors, Sparkles, Lock, Mail, User, Phone, ArrowLeft, Crown } from 'lucide-react';

export default function PublicLogin() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const { user, userType, signIn, signUp } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  // Redirecionar apenas usuários já logados (não após registro)
  useEffect(() => {
    if (user && userType !== null && !isSignUp) {
      if (userType === 'customer') {
        navigate('/enhanced-booking', { replace: true });
      } else if (userType === 'admin' || userType === 'superadmin') {
        navigate('/dashboard', { replace: true });
      }
    }
  }, [user, userType, isSignUp, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = isSignUp 
        ? await signUp(email, password, fullName, phone)
        : await signIn(email, password);

      if (error) {
        toast({
          title: "Erro",
          description: error.message,
          variant: "destructive",
        });
      } else if (isSignUp) {
        toast({
          title: "Sucesso",
          description: "Conta criada com sucesso! Redirecionando para agendamento...",
        });
        // Redirecionar imediatamente após registro bem-sucedido
        setTimeout(() => {
          navigate('/enhanced-booking', { replace: true });
        }, 1000);
      } else {
        toast({
          title: "Sucesso",
          description: "Login realizado com sucesso! Redirecionando...",
        });
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Algo deu errado. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background with masculine gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-gray-900 via-gray-800 to-black"></div>
      
      {/* Background Pattern */}
      <div className="absolute inset-0 bg-[url('/src/assets/barba-negra-pattern.svg')] opacity-20"></div>
      
      {/* Floating elements for visual appeal */}
      <div className="absolute top-10 sm:top-20 left-5 sm:left-10 w-12 sm:w-20 h-12 sm:h-20 bg-amber-500/20 rounded-full blur-xl animate-pulse"></div>
      <div className="absolute top-20 sm:top-40 right-10 sm:right-20 w-20 sm:w-32 h-20 sm:h-32 bg-yellow-500/15 rounded-full blur-2xl animate-bounce" style={{animationDuration: '3s'}}></div>
      <div className="absolute bottom-10 sm:bottom-20 left-10 sm:left-20 w-10 sm:w-16 h-10 sm:h-16 bg-amber-400/30 rounded-full blur-lg animate-pulse" style={{animationDelay: '1s'}}></div>
      
      {/* Back to home button */}
      <div className="absolute top-4 left-4 z-20">
        <Link to="/" className="flex items-center gap-2 text-gray-300 hover:text-amber-400 transition-colors duration-300">
          <ArrowLeft className="h-4 w-4" />
          <span className="text-sm">Voltar ao início</span>
        </Link>
      </div>
      
      <div className="relative z-10 min-h-screen flex items-center justify-center p-3 sm:p-4">
        <Card className="w-full max-w-sm sm:max-w-md bg-black/80 backdrop-blur-lg shadow-2xl border border-amber-500/30 transform transition-all duration-500">
          <CardHeader className="text-center pb-6 sm:pb-8 px-4 sm:px-6">
            <div className="flex justify-center mb-4 sm:mb-6">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-amber-400 to-yellow-500 rounded-full blur-lg opacity-75 animate-pulse"></div>
                <div className="relative p-3 sm:p-4 bg-gradient-to-r from-amber-500 to-yellow-600 rounded-full shadow-lg border-2 border-amber-400">
                  <Scissors className="h-6 w-6 sm:h-8 sm:w-8 text-black" />
                  <Crown className="absolute -top-2 -right-2 h-4 w-4 sm:h-5 sm:w-5 text-amber-300 animate-pulse" />
                  <Sparkles className="absolute -top-1 -left-1 h-3 w-3 sm:h-4 sm:w-4 text-yellow-300 animate-spin" style={{animationDuration: '3s'}} />
                </div>
              </div>
            </div>
            <CardTitle className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-amber-400 to-yellow-500 bg-clip-text text-transparent mb-2">
              {isSignUp ? 'Criar Conta' : 'Área do Cliente'}
            </CardTitle>
            <CardDescription className="text-gray-300 text-sm sm:text-base px-2">
              {isSignUp 
                ? 'Crie sua conta e agende seus serviços de barbearia'
                : 'Acesse sua conta para agendar serviços masculinos'
              }
            </CardDescription>
          </CardHeader>
          <CardContent className="px-4 sm:px-8 pb-6 sm:pb-8">
            <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
              {isSignUp && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="fullName" className="text-gray-200 font-medium flex items-center gap-2 text-sm sm:text-base">
                      <User className="h-3 w-3 sm:h-4 sm:w-4 text-amber-400" />
                      Nome Completo *
                    </Label>
                    <Input
                      id="fullName"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Seu nome completo"
                      required
                      className="pl-3 sm:pl-4 pr-3 sm:pr-4 py-2.5 sm:py-3 border-2 border-gray-600 rounded-xl focus:border-amber-400 focus:ring-4 focus:ring-amber-100/20 transition-all duration-300 bg-gray-800/70 backdrop-blur-sm hover:bg-gray-800/90 text-white placeholder-gray-400 text-sm sm:text-base"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone" className="text-gray-200 font-medium flex items-center gap-2 text-sm sm:text-base">
                      <Phone className="h-3 w-3 sm:h-4 sm:w-4 text-amber-400" />
                      Telefone *
                    </Label>
                    <Input
                      id="phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => {
                        const value = e.target.value.replace(/\D/g, '');
                        let formattedValue = '';
                        if (value.length > 0) {
                          if (value.length <= 2) {
                            formattedValue = `(${value}`;
                          } else if (value.length <= 7) {
                            formattedValue = `(${value.slice(0, 2)}) ${value.slice(2)}`;
                          } else {
                            formattedValue = `(${value.slice(0, 2)}) ${value.slice(2, 7)}-${value.slice(7, 11)}`;
                          }
                        }
                        setPhone(formattedValue);
                      }}
                      placeholder="(00) 00000-0000"
                      maxLength={15}
                      required
                      className="pl-3 sm:pl-4 pr-3 sm:pr-4 py-2.5 sm:py-3 border-2 border-gray-600 rounded-xl focus:border-amber-400 focus:ring-4 focus:ring-amber-100/20 transition-all duration-300 bg-gray-800/70 backdrop-blur-sm hover:bg-gray-800/90 text-white placeholder-gray-400 text-sm sm:text-base"
                    />
                  </div>
                </>
              )}
              <div className="space-y-2">
                <Label htmlFor="email" className="text-gray-200 font-medium flex items-center gap-2 text-sm sm:text-base">
                  <Mail className="h-3 w-3 sm:h-4 sm:w-4 text-amber-400" />
                  Email *
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  required
                  className="pl-3 sm:pl-4 pr-3 sm:pr-4 py-2.5 sm:py-3 border-2 border-gray-600 rounded-xl focus:border-amber-400 focus:ring-4 focus:ring-amber-100/20 transition-all duration-300 bg-gray-800/70 backdrop-blur-sm hover:bg-gray-800/90 text-white placeholder-gray-400 text-sm sm:text-base"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-gray-200 font-medium flex items-center gap-2 text-sm sm:text-base">
                  <Lock className="h-3 w-3 sm:h-4 sm:w-4 text-amber-400" />
                  Senha *
                </Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Sua senha"
                  required
                  className="pl-3 sm:pl-4 pr-3 sm:pr-4 py-2.5 sm:py-3 border-2 border-gray-600 rounded-xl focus:border-amber-400 focus:ring-4 focus:ring-amber-100/20 transition-all duration-300 bg-gray-800/70 backdrop-blur-sm hover:bg-gray-800/90 text-white placeholder-gray-400 text-sm sm:text-base"
                />
              </div>
              <Button 
                type="submit" 
                className="w-full py-2.5 sm:py-3 bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-600 hover:to-yellow-700 text-black font-semibold rounded-xl shadow-lg hover:shadow-xl transform transition-all duration-300 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none text-sm sm:text-base border-2 border-amber-400" 
                disabled={loading}
              >
                {loading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 sm:w-4 sm:h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    <span className="text-sm sm:text-base">Processando...</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-3 w-3 sm:h-4 sm:w-4" />
                    <span className="text-sm sm:text-base">{isSignUp ? 'Criar Conta' : 'Entrar'}</span>
                  </div>
                )}
              </Button>
              <div className="text-center pt-3 sm:pt-4">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setIsSignUp(!isSignUp)}
                  className="text-xs sm:text-sm text-gray-300 hover:text-amber-400 transition-colors duration-300 hover:bg-amber-500/10 rounded-lg px-3 sm:px-4 py-2"
                >
                  {isSignUp 
                    ? 'Já tem uma conta? Entre aqui'
                    : 'Não tem conta? Crie uma aqui'
                  }
                </Button>
              </div>
            </form>
            
            {/* Link para login administrativo */}
            <div className="text-center pt-4 border-t border-gray-600 mt-6">
              <p className="text-xs text-gray-400 mb-2">Você é funcionário do salão?</p>
              <Link 
                to="/admin-login" 
                className="text-xs text-amber-400 hover:text-amber-300 underline transition-colors duration-300"
              >
                Acesse a área administrativa
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}