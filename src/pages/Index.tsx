import { Calendar, Users, Scissors, CreditCard, Gift, BarChart3, UserCheck, Clock, DollarSign, TrendingUp } from "lucide-react";
import { SalonHeader } from "@/components/SalonHeader";
import { FeatureCard } from "@/components/FeatureCard";
import { StatsCard } from "@/components/StatsCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";
import salonHero from "@/assets/salon-hero.jpg";

const Index = () => {
  const navigate = useNavigate();

  const handleFeatureClick = (feature: string) => {
    switch (feature) {
      case 'clients':
        navigate('/clients');
        break;
      case 'appointments':
        navigate('/appointments');
        break;
      case 'services':
        navigate('/services');
        break;
      case 'employees':
        navigate('/employees');
        break;
      default:
        console.log(`Feature ${feature} not implemented yet`);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <SalonHeader />
      
      {/* Hero Section */}
      <section className="relative bg-gradient-hero">
        <div className="absolute inset-0 bg-black/20"></div>
        <div 
          className="relative bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url(${salonHero})` }}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-primary/80 to-primary/40"></div>
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
            <div className="text-center text-white">
              <h1 className="text-4xl md:text-6xl font-bold mb-6 animate-fade-in">
                Sistema de Gestão
                <span className="block text-champagne">para Salão de Beleza</span>
              </h1>
              <p className="text-xl md:text-2xl mb-8 text-white/90 animate-slide-up max-w-3xl mx-auto">
                Gerencie agendamentos, clientes, funcionários e pagamentos com elegância e eficiência
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center animate-bounce-gentle">
                <Button variant="hero" size="lg" onClick={() => handleFeatureClick("appointments")}>
                  <Calendar className="h-5 w-5 mr-2" />
                  Novo Agendamento
                </Button>
                <Button variant="champagne" size="lg" onClick={() => handleFeatureClick("clients")}>
                  <Users className="h-5 w-5 mr-2" />
                  Gerenciar Clientes
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-12 -mt-8 relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatsCard
              title="Agendamentos Hoje"
              value="12"
              icon={Calendar}
              trend="+8% vs ontem"
              trendUp={true}
            />
            <StatsCard
              title="Clientes Ativos"
              value="248"
              icon={UserCheck}
              trend="+15% este mês"
              trendUp={true}
            />
            <StatsCard
              title="Receita Mensal"
              value="R$ 18.500"
              icon={DollarSign}
              trend="+12% vs mês anterior"
              trendUp={true}
            />
            <StatsCard
              title="Taxa de Ocupação"
              value="85%"
              icon={TrendingUp}
              trend="+5% esta semana"
              trendUp={true}
            />
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-4">Funcionalidades Principais</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Todas as ferramentas que você precisa para gerenciar seu salão com profissionalismo
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <FeatureCard
              title="Agendamentos"
              description="Gerencie horários, confirme consultas e otimize a agenda dos profissionais"
              icon={Calendar}
              buttonText="Gerenciar Agenda"
              onClick={() => handleFeatureClick("appointments")}
            />
            
            <FeatureCard
              title="Clientes"
              description="Cadastro completo com histórico de serviços e preferências pessoais"
              icon={Users}
              buttonText="Ver Clientes"
              onClick={() => handleFeatureClick("clients")}
            />
            
            <FeatureCard
              title="Serviços"
              description="Catálogo de serviços com preços, durações e especialidades"
              icon={Scissors}
              buttonText="Configurar Serviços"
              onClick={() => handleFeatureClick("services")}
            />
            
            <FeatureCard
              title="Pagamentos"
              description="Controle financeiro com múltiplas formas de pagamento"
              icon={CreditCard}
              buttonText="Ver Financeiro"
              onClick={() => handleFeatureClick("payments")}
            />
            
            <FeatureCard
              title="Fidelidade"
              description="Programa de pontos e recompensas para clientes especiais"
              icon={Gift}
              buttonText="Programa de Pontos"
              onClick={() => handleFeatureClick("loyalty")}
            />
            
            <FeatureCard
              title="Relatórios"
              description="Dashboard com métricas e insights para o seu negócio"
              icon={BarChart3}
              buttonText="Ver Relatórios"
              onClick={() => handleFeatureClick("reports")}
            />
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-gradient-hero">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <Card className="bg-gradient-card shadow-elegant border-0">
            <CardHeader>
              <CardTitle className="text-2xl md:text-3xl font-bold text-foreground">
                Pronto para começar?
              </CardTitle>
              <CardDescription className="text-lg text-muted-foreground">
                Configure o Supabase para ativar todas as funcionalidades do sistema
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-6">
                Para utilizar autenticação, banco de dados e todas as funcionalidades avançadas, 
                você precisa conectar seu projeto ao Supabase.
              </p>
              <Button variant="rose" size="lg" className="text-lg px-8">
                Conectar ao Supabase
              </Button>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
};

export default Index;
