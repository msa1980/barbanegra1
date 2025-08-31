import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Scissors, Sparkles, Users, Shield, Calendar, Star, Clock, MapPin, Phone, Mail, Zap, Crown } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface SalonConfig {
  name: string;
  address: string;
  phone: string;
  email: string;
  logoUrl?: string;
  welcomeImageUrl?: string;
  opening_hours: {
    [key: string]: { open: string; close: string; closed: boolean };
  };
}

export default function LandingPage() {
  const [salonConfig, setSalonConfig] = useState<SalonConfig>({
    name: 'Barba Negra',
    address: 'Rua das Flores, 123 - Centro',
    phone: '(11) 99999-9999',
    email: 'contato@barbanegra.com',
    opening_hours: {
      segunda: { open: '08:00', close: '18:00', closed: false },
      terca: { open: '08:00', close: '18:00', closed: false },
      quarta: { open: '08:00', close: '18:00', closed: false },
      quinta: { open: '08:00', close: '18:00', closed: false },
      sexta: { open: '08:00', close: '18:00', closed: false },
      sabado: { open: '08:00', close: '16:00', closed: false },
      domingo: { open: '08:00', close: '16:00', closed: true }
    }
  });

  useEffect(() => {
    fetchSalonConfig();
  }, []);

  const fetchSalonConfig = async () => {
    try {
      const { data, error } = await supabase
        .from('salon_config')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
        console.error('Erro ao carregar configurações do salão:', error);
        return;
      }

      if (data) {
        setSalonConfig({
          name: data.name || 'Barba Negra',
          address: data.address || 'Rua das Flores, 123 - Centro',
          phone: data.phone || '(11) 99999-9999',
          email: data.email || 'contato@barbanegra.com',
          logoUrl: data.logo_url || '',
          welcomeImageUrl: data.welcome_image_url || '',
          opening_hours: data.opening_hours ? {
            segunda: data.opening_hours.monday || { open: '08:00', close: '18:00', closed: false },
            terca: data.opening_hours.tuesday || { open: '08:00', close: '18:00', closed: false },
            quarta: data.opening_hours.wednesday || { open: '08:00', close: '18:00', closed: false },
            quinta: data.opening_hours.thursday || { open: '08:00', close: '18:00', closed: false },
            sexta: data.opening_hours.friday || { open: '08:00', close: '18:00', closed: false },
            sabado: data.opening_hours.saturday || { open: '08:00', close: '16:00', closed: false },
            domingo: data.opening_hours.sunday || { open: '08:00', close: '16:00', closed: true }
          } : {
            segunda: { open: '08:00', close: '18:00', closed: false },
            terca: { open: '08:00', close: '18:00', closed: false },
            quarta: { open: '08:00', close: '18:00', closed: false },
            quinta: { open: '08:00', close: '18:00', closed: false },
            sexta: { open: '08:00', close: '18:00', closed: false },
            sabado: { open: '08:00', close: '16:00', closed: false },
            domingo: { open: '08:00', close: '16:00', closed: true }
          }
        });
      }
    } catch (error) {
      console.error('Erro ao carregar configurações do salão:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black">
      {/* Header */}
      <header className="bg-black/90 backdrop-blur-lg shadow-2xl border-b border-amber-500/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <div className="flex items-center space-x-4">
              <div className="relative">
                {salonConfig.logoUrl ? (
                  <img 
                    src={salonConfig.logoUrl} 
                    alt={`Logo ${salonConfig.name}`}
                    className="h-12 w-12 object-cover rounded-full shadow-2xl border-2 border-amber-500"
                  />
                ) : (
                  <>
                    <div className="absolute inset-0 bg-gradient-to-r from-amber-400 to-yellow-500 rounded-full blur-lg opacity-75"></div>
                    <div className="relative p-3 bg-gradient-to-r from-amber-500 to-yellow-600 rounded-full shadow-2xl border-2 border-amber-400">
                      <Scissors className="h-6 w-6 text-black" />
                    </div>
                  </>
                )}
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-amber-400 to-yellow-500 bg-clip-text text-transparent">
                  {salonConfig.name}
                </h1>
                <p className="text-sm text-gray-300">Barbearia & Estilo Masculino</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative py-24 px-4 sm:px-6 lg:px-8">
        {/* Background Pattern */}
        <div className="absolute inset-0 bg-[url('/src/assets/barba-negra-pattern.svg')] opacity-20"></div>
        
        {/* Floating elements */}
        <div className="absolute top-10 left-10 w-20 h-20 bg-amber-500/20 rounded-full blur-xl animate-pulse"></div>
        <div className="absolute top-40 right-20 w-32 h-32 bg-yellow-500/15 rounded-full blur-2xl animate-bounce" style={{animationDuration: '3s'}}></div>
        <div className="absolute bottom-20 left-20 w-16 h-16 bg-amber-400/30 rounded-full blur-lg animate-pulse" style={{animationDelay: '1s'}}></div>
        
        <div className="max-w-7xl mx-auto text-center relative z-10">
          <div className="mb-12">
            <div className="flex justify-center mb-8">
              <div className="relative">
                {salonConfig.welcomeImageUrl ? (
                  <div className="relative">
                    <img 
                      src={salonConfig.welcomeImageUrl} 
                      alt="Imagem de boas-vindas"
                      className="h-32 w-32 object-cover rounded-full shadow-2xl border-4 border-amber-500"
                    />
                    <Crown className="absolute -top-4 -right-4 h-8 w-8 text-amber-400 animate-pulse" />
                  </div>
                ) : (
                  <>
                    <div className="absolute inset-0 bg-gradient-to-r from-amber-400 to-yellow-500 rounded-full blur-2xl opacity-50 animate-pulse"></div>
                    <div className="relative p-8 bg-gradient-to-r from-amber-500 to-yellow-600 rounded-full shadow-2xl border-4 border-amber-400">
                      <Scissors className="h-16 w-16 text-black" />
                      <Crown className="absolute -top-4 -right-4 h-8 w-8 text-amber-300 animate-pulse" />
                    </div>
                  </>
                )}
              </div>
            </div>
            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold mb-8">
              <span className="bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 bg-clip-text text-transparent">
                Bem-vindo ao
              </span>
              <br />
              <span className="bg-gradient-to-r from-yellow-500 to-amber-400 bg-clip-text text-transparent">
                {salonConfig.name}
              </span>
            </h1>
            <p className="text-xl text-gray-300 mb-10 max-w-3xl mx-auto leading-relaxed">
              Onde a tradição encontra a modernidade. Transforme seu visual com nossos mestres barbeiros 
              e descubra o verdadeiro estilo masculino.
            </p>
          </div>
          
          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-6 justify-center items-center mb-20">
            <Link to="/public-login">
              <Button 
                size="lg" 
                className="w-full sm:w-auto bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-600 hover:to-yellow-700 text-black font-bold px-10 py-5 rounded-xl shadow-2xl hover:shadow-amber-500/25 transform transition-all duration-300 hover:scale-105 border-2 border-amber-400"
              >
                <Users className="h-6 w-6 mr-3" />
                Agendar Serviços
              </Button>
            </Link>
            <Link to="/admin-login">
              <Button 
                size="lg" 
                variant="outline"
                className="w-full sm:w-auto border-2 border-amber-500 text-amber-400 hover:bg-amber-500/10 font-bold px-10 py-5 rounded-xl shadow-2xl hover:shadow-amber-500/25 transform transition-all duration-300 hover:scale-105"
              >
                <Shield className="h-6 w-6 mr-3" />
                Área Administrativa
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-black/50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold bg-gradient-to-r from-amber-400 to-yellow-500 bg-clip-text text-transparent mb-6">
              Por que escolher o {salonConfig.name}?
            </h2>
            <p className="text-gray-300 max-w-3xl mx-auto text-lg">
              Excelência em cada detalhe, tradição em cada corte
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-10">
            {/* Agendamento Online */}
            <Card className="bg-gray-900/80 backdrop-blur-sm border border-amber-500/30 shadow-2xl hover:shadow-amber-500/25 transition-all duration-300 hover:scale-105 group">
              <CardHeader className="text-center">
                <div className="flex justify-center mb-6">
                  <div className="p-4 bg-gradient-to-r from-amber-500 to-yellow-600 rounded-full group-hover:scale-110 transition-transform duration-300">
                    <Calendar className="h-8 w-8 text-black" />
                  </div>
                </div>
                <CardTitle className="text-amber-400 text-xl">Agendamento Online</CardTitle>
                <CardDescription className="text-gray-300">
                  Agende seus serviços de forma rápida e prática, 24 horas por dia
                </CardDescription>
              </CardHeader>
            </Card>
            
            {/* Serviços Premium */}
            <Card className="bg-gray-900/80 backdrop-blur-sm border border-amber-500/30 shadow-2xl hover:shadow-amber-500/25 transition-all duration-300 hover:scale-105 group">
              <CardHeader className="text-center">
                <div className="flex justify-center mb-6">
                  <div className="p-4 bg-gradient-to-r from-yellow-500 to-amber-600 rounded-full group-hover:scale-110 transition-transform duration-300">
                    <Crown className="h-8 w-8 text-black" />
                  </div>
                </div>
                <CardTitle className="text-yellow-400 text-xl">Serviços Premium</CardTitle>
                <CardDescription className="text-gray-300">
                  Mestres barbeiros qualificados e produtos de alta qualidade
                </CardDescription>
              </CardHeader>
            </Card>
            
            {/* Gestão Completa */}
            <Card className="bg-gray-900/80 backdrop-blur-sm border border-amber-500/30 shadow-2xl hover:shadow-amber-500/25 transition-all duration-300 hover:scale-105 group">
              <CardHeader className="text-center">
                <div className="flex justify-center mb-6">
                  <div className="p-4 bg-gradient-to-r from-amber-600 to-yellow-700 rounded-full group-hover:scale-110 transition-transform duration-300">
                    <Zap className="h-8 w-8 text-black" />
                  </div>
                </div>
                <CardTitle className="text-amber-500 text-xl">Tecnologia Avançada</CardTitle>
                <CardDescription className="text-gray-300">
                  Sistema administrativo completo para gerenciar seu salão
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold bg-gradient-to-r from-amber-400 to-yellow-500 bg-clip-text text-transparent mb-6">
              Entre em Contato
            </h2>
            <p className="text-gray-300 text-lg">
              Estamos aqui para transformar seu visual
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-10">
            <Card className="bg-gray-900/80 backdrop-blur-sm border border-amber-500/30 shadow-2xl text-center group hover:scale-105 transition-transform duration-300">
              <CardContent className="pt-8">
                <div className="flex justify-center mb-6">
                  <div className="p-4 bg-gradient-to-r from-amber-500 to-yellow-600 rounded-full group-hover:scale-110 transition-transform duration-300">
                    <MapPin className="h-8 w-8 text-black" />
                  </div>
                </div>
                <h3 className="font-bold text-amber-400 mb-3 text-lg">Endereço</h3>
                <p className="text-gray-300 text-sm leading-relaxed">
                  {salonConfig.address}
                </p>
              </CardContent>
            </Card>
            
            <Card className="bg-gray-900/80 backdrop-blur-sm border border-amber-500/30 shadow-2xl text-center group hover:scale-105 transition-transform duration-300">
              <CardContent className="pt-8">
                <div className="flex justify-center mb-6">
                  <div className="p-4 bg-gradient-to-r from-yellow-500 to-amber-600 rounded-full group-hover:scale-110 transition-transform duration-300">
                    <Phone className="h-8 w-8 text-black" />
                  </div>
                </div>
                <h3 className="font-bold text-yellow-400 mb-3 text-lg">Telefone</h3>
                <p className="text-gray-300 text-sm leading-relaxed">
                  {salonConfig.phone}
                </p>
              </CardContent>
            </Card>
            
            <Card className="bg-gray-900/80 backdrop-blur-sm border border-amber-500/30 shadow-2xl text-center group hover:scale-105 transition-transform duration-300">
              <CardContent className="pt-8">
                <div className="flex justify-center mb-6">
                  <div className="p-4 bg-gradient-to-r from-amber-600 to-yellow-700 rounded-full group-hover:scale-110 transition-transform duration-300">
                    <Clock className="h-8 w-8 text-black" />
                  </div>
                </div>
                <h3 className="font-bold text-amber-500 mb-3 text-lg">Horário</h3>
                <p className="text-gray-300 text-sm leading-relaxed">
                  Seg-Sex: {salonConfig.opening_hours.segunda?.open || '08:00'} às {salonConfig.opening_hours.segunda?.close || '18:00'}
                </p>
                <p className="text-gray-300 text-sm leading-relaxed">
                  Sáb: {salonConfig.opening_hours.sabado?.open || '08:00'} às {salonConfig.opening_hours.sabado?.close || '16:00'}
                </p>
                <p className="text-gray-300 text-sm leading-relaxed">
                  Dom: {salonConfig.opening_hours.domingo?.closed ? 'Fechado' : `${salonConfig.opening_hours.domingo?.open || '09:00'} às ${salonConfig.opening_hours.domingo?.close || '15:00'}`}
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-black/90 backdrop-blur-sm border-t border-amber-500/30 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="flex items-center space-x-4 mb-6 md:mb-0">
              {salonConfig.logoUrl ? (
                <img 
                  src={salonConfig.logoUrl} 
                  alt={`Logo ${salonConfig.name}`}
                  className="h-10 w-10 object-cover rounded-full shadow-2xl border-2 border-amber-500"
                />
              ) : (
                <div className="p-2 bg-gradient-to-r from-amber-500 to-yellow-600 rounded-full border-2 border-amber-400">
                  <Scissors className="h-6 w-6 text-black" />
                </div>
              )}
              <div>
                <h3 className="font-bold bg-gradient-to-r from-amber-400 to-yellow-500 bg-clip-text text-transparent text-lg">
                  {salonConfig.name}
                </h3>
                <p className="text-sm text-gray-300">Barbearia & Estilo Masculino</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-8">
              <Link to="/public-login" className="text-sm text-gray-300 hover:text-amber-400 transition-colors duration-300 font-medium">
                Área do Cliente
              </Link>
              <Link to="/admin-login" className="text-sm text-gray-300 hover:text-amber-400 transition-colors duration-300 font-medium">
                Área Administrativa
              </Link>
            </div>
          </div>
          
          <div className="mt-8 pt-8 border-t border-amber-500/30 text-center">
            <p className="text-sm text-gray-400">
              © 2024 {salonConfig.name}. Todos os direitos reservados.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}