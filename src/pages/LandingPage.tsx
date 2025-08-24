import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Scissors, Sparkles, Users, Shield, Calendar, Star, Clock, MapPin, Phone, Mail } from 'lucide-react';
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
    name: 'Salão de Beleza',
    address: 'Rua das Flores, 123 - Centro',
    phone: '(11) 99999-9999',
    email: 'contato@salao.com',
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
          name: data.name || 'Salão de Beleza',
          address: data.address || 'Rua das Flores, 123 - Centro',
          phone: data.phone || '(11) 99999-9999',
          email: data.email || 'contato@salao.com',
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
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-pink-50 to-purple-100">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-lg shadow-sm border-b border-gray-200/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="relative">
                {salonConfig.logoUrl ? (
                  <img 
                    src={salonConfig.logoUrl} 
                    alt={`Logo ${salonConfig.name}`}
                    className="h-10 w-10 object-cover rounded-full shadow-lg"
                  />
                ) : (
                  <>
                    <div className="absolute inset-0 bg-gradient-to-r from-rose-400 to-pink-500 rounded-full blur-lg opacity-75"></div>
                    <div className="relative p-2 bg-gradient-to-r from-rose-500 to-pink-600 rounded-full shadow-lg">
                      <Scissors className="h-6 w-6 text-white" />
                    </div>
                  </>
                )}
              </div>
              <div>
                <h1 className="text-xl font-bold bg-gradient-to-r from-rose-600 to-pink-600 bg-clip-text text-transparent">
                  {salonConfig.name}
                </h1>
                <p className="text-sm text-gray-600">Beleza & Estilo</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <Link to="/public-login">
                <Button variant="outline" size="sm" className="border-rose-200 text-rose-600 hover:bg-rose-50">
                  <Users className="h-4 w-4 mr-2" />
                  Área do Cliente
                </Button>
              </Link>
              <Link to="/admin-login">
                <Button variant="outline" size="sm" className="border-blue-200 text-blue-600 hover:bg-blue-50">
                  <Shield className="h-4 w-4 mr-2" />
                  Área Administrativa
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative py-20 px-4 sm:px-6 lg:px-8">
        {/* Floating elements */}
        <div className="absolute top-10 left-10 w-20 h-20 bg-rose-200/30 rounded-full blur-xl animate-pulse"></div>
        <div className="absolute top-40 right-20 w-32 h-32 bg-purple-200/20 rounded-full blur-2xl animate-bounce" style={{animationDuration: '3s'}}></div>
        <div className="absolute bottom-20 left-20 w-16 h-16 bg-pink-200/40 rounded-full blur-lg animate-pulse" style={{animationDelay: '1s'}}></div>
        
        <div className="max-w-7xl mx-auto text-center relative z-10">
          <div className="mb-8">
            <div className="flex justify-center mb-6">
              <div className="relative">
                {salonConfig.welcomeImageUrl ? (
                  <div className="relative">
                    <img 
                      src={salonConfig.welcomeImageUrl} 
                      alt="Imagem de boas-vindas"
                      className="h-24 w-24 object-cover rounded-full shadow-2xl"
                    />
                    <Sparkles className="absolute -top-2 -right-2 h-6 w-6 text-yellow-300 animate-spin" style={{animationDuration: '3s'}} />
                  </div>
                ) : (
                  <>
                    <div className="absolute inset-0 bg-gradient-to-r from-rose-400 to-purple-500 rounded-full blur-2xl opacity-50 animate-pulse"></div>
                    <div className="relative p-6 bg-gradient-to-r from-rose-500 to-purple-600 rounded-full shadow-2xl">
                      <Scissors className="h-12 w-12 text-white" />
                      <Sparkles className="absolute -top-2 -right-2 h-6 w-6 text-yellow-300 animate-spin" style={{animationDuration: '3s'}} />
                    </div>
                  </>
                )}
              </div>
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6">
              <span className="bg-gradient-to-r from-rose-600 via-pink-600 to-purple-600 bg-clip-text text-transparent">
                Bem-vindo ao
              </span>
              <br />
              <span className="bg-gradient-to-r from-purple-600 to-rose-600 bg-clip-text text-transparent">
                {salonConfig.name}
              </span>
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
              Transforme sua beleza com nossos serviços profissionais. 
              Agende online ou gerencie seu salão com nossa plataforma completa.
            </p>
          </div>
          
          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-16">
            <Link to="/public-login">
              <Button 
                size="lg" 
                className="w-full sm:w-auto bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700 text-white font-semibold px-8 py-4 rounded-xl shadow-lg hover:shadow-xl transform transition-all duration-300 hover:scale-105"
              >
                <Users className="h-5 w-5 mr-2" />
                Sou Cliente - Agendar Serviços
              </Button>
            </Link>
            <Link to="/admin-login">
              <Button 
                size="lg" 
                variant="outline"
                className="w-full sm:w-auto border-2 border-blue-500 text-blue-600 hover:bg-blue-50 font-semibold px-8 py-4 rounded-xl shadow-lg hover:shadow-xl transform transition-all duration-300 hover:scale-105"
              >
                <Shield className="h-5 w-5 mr-2" />
                Sou Funcionário - Área Admin
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-white/50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold bg-gradient-to-r from-rose-600 to-purple-600 bg-clip-text text-transparent mb-4">
              Por que escolher o {salonConfig.name}?
            </h2>
            <p className="text-gray-600 max-w-2xl mx-auto">
              Oferecemos uma experiência completa de beleza com tecnologia de ponta
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Para Clientes */}
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
              <CardHeader className="text-center">
                <div className="flex justify-center mb-4">
                  <div className="p-3 bg-gradient-to-r from-rose-500 to-pink-600 rounded-full">
                    <Calendar className="h-6 w-6 text-white" />
                  </div>
                </div>
                <CardTitle className="text-rose-600">Agendamento Online</CardTitle>
                <CardDescription>
                  Agende seus serviços de forma rápida e prática, 24 horas por dia
                </CardDescription>
              </CardHeader>
            </Card>
            
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
              <CardHeader className="text-center">
                <div className="flex justify-center mb-4">
                  <div className="p-3 bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full">
                    <Star className="h-6 w-6 text-white" />
                  </div>
                </div>
                <CardTitle className="text-purple-600">Serviços Premium</CardTitle>
                <CardDescription>
                  Profissionais qualificados e produtos de alta qualidade
                </CardDescription>
              </CardHeader>
            </Card>
            
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
              <CardHeader className="text-center">
                <div className="flex justify-center mb-4">
                  <div className="p-3 bg-gradient-to-r from-blue-500 to-cyan-600 rounded-full">
                    <Shield className="h-6 w-6 text-white" />
                  </div>
                </div>
                <CardTitle className="text-blue-600">Gestão Completa</CardTitle>
                <CardDescription>
                  Sistema administrativo completo para gerenciar seu salão
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold bg-gradient-to-r from-rose-600 to-purple-600 bg-clip-text text-transparent mb-4">
              Entre em Contato
            </h2>
            <p className="text-gray-600">
              Estamos aqui para cuidar da sua beleza
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg text-center">
              <CardContent className="pt-6">
                <div className="flex justify-center mb-4">
                  <div className="p-3 bg-gradient-to-r from-rose-500 to-pink-600 rounded-full">
                    <MapPin className="h-6 w-6 text-white" />
                  </div>
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">Endereço</h3>
                <p className="text-gray-600 text-sm">
                  {salonConfig.address}
                </p>
              </CardContent>
            </Card>
            
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg text-center">
              <CardContent className="pt-6">
                <div className="flex justify-center mb-4">
                  <div className="p-3 bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full">
                    <Phone className="h-6 w-6 text-white" />
                  </div>
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">Telefone</h3>
                <p className="text-gray-600 text-sm">
                  {salonConfig.phone}
                </p>
              </CardContent>
            </Card>
            
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg text-center">
              <CardContent className="pt-6">
                <div className="flex justify-center mb-4">
                  <div className="p-3 bg-gradient-to-r from-blue-500 to-cyan-600 rounded-full">
                    <Clock className="h-6 w-6 text-white" />
                  </div>
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">Horário</h3>
                <p className="text-gray-600 text-sm">
                  Seg-Sex: {salonConfig.opening_hours.segunda?.open || '08:00'} às {salonConfig.opening_hours.segunda?.close || '18:00'}
                </p>
                <p className="text-gray-600 text-sm">
                  Sáb: {salonConfig.opening_hours.sabado?.open || '08:00'} às {salonConfig.opening_hours.sabado?.close || '16:00'}
                </p>
                <p className="text-gray-600 text-sm">
                  Dom: {salonConfig.opening_hours.domingo?.closed ? 'Fechado' : `${salonConfig.opening_hours.domingo?.open || '09:00'} às ${salonConfig.opening_hours.domingo?.close || '15:00'}`}
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white/80 backdrop-blur-sm border-t border-gray-200/50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="flex items-center space-x-3 mb-4 md:mb-0">
              {salonConfig.logoUrl ? (
                <img 
                  src={salonConfig.logoUrl} 
                  alt={`Logo ${salonConfig.name}`}
                  className="h-8 w-8 object-cover rounded-full shadow-lg"
                />
              ) : (
                <div className="p-2 bg-gradient-to-r from-rose-500 to-pink-600 rounded-full">
                  <Scissors className="h-5 w-5 text-white" />
                </div>
              )}
              <div>
                <h3 className="font-bold bg-gradient-to-r from-rose-600 to-pink-600 bg-clip-text text-transparent">
                  {salonConfig.name}
                </h3>
                <p className="text-sm text-gray-600">Beleza & Estilo</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-6">
              <Link to="/public-login" className="text-sm text-gray-600 hover:text-rose-600 transition-colors">
                Área do Cliente
              </Link>
              <Link to="/admin-login" className="text-sm text-gray-600 hover:text-blue-600 transition-colors">
                Área Administrativa
              </Link>
            </div>
          </div>
          
          <div className="mt-6 pt-6 border-t border-gray-200 text-center">
            <p className="text-sm text-gray-500">
              © 2024 {salonConfig.name}. Todos os direitos reservados.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}