import { Calendar, Users, Scissors, CreditCard, Gift, BarChart3, LogOut, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { Link, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

interface SalonConfig {
  name: string;
  logoUrl?: string;
}

export const SalonHeader = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [salonConfig, setSalonConfig] = useState<SalonConfig>({
    name: 'Salão Elegance',
    logoUrl: ''
  });

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const fetchSalonConfig = async () => {
    try {
      const { data, error } = await supabase
        .from('salon_config')
        .select('name, logo_url')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
        console.error('Erro ao carregar configurações do salão:', error);
        return;
      }

      if (data) {
        setSalonConfig({
          name: data.name || 'Salão Elegance',
          logoUrl: data.logo_url || ''
        });
      }
    } catch (error) {
      console.error('Erro ao carregar configurações do salão:', error);
    }
  };

  useEffect(() => {
    fetchSalonConfig();
  }, []);

  return (
    <header className="bg-card/95 backdrop-blur-sm border-b border-border sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link to="/dashboard" className="flex items-center space-x-3">
            {salonConfig.logoUrl ? (
              <img 
                src={salonConfig.logoUrl} 
                alt={`Logo ${salonConfig.name}`}
                className="h-10 w-10 object-cover rounded-lg shadow-lg"
              />
            ) : (
              <div className="p-2 bg-primary/10 rounded-lg">
                <Scissors className="h-6 w-6 text-primary" />
              </div>
            )}
            <div>
              <h1 className="text-xl font-bold text-foreground">{salonConfig.name}</h1>
              <p className="text-sm text-muted-foreground">Sistema de Gestão</p>
            </div>
          </Link>
          
          <nav className="hidden md:flex items-center space-x-6">
            <Link to="/dashboard" className="text-foreground hover:text-primary transition-colors">Dashboard</Link>
            <Link to="/appointments" className="text-foreground hover:text-primary transition-colors">Agendamentos</Link>
            <Link to="/clients" className="text-foreground hover:text-primary transition-colors">Clientes</Link>
            <Link to="/services" className="text-foreground hover:text-primary transition-colors">Serviços</Link>
            <Link to="/employees" className="text-foreground hover:text-primary transition-colors">Funcionários</Link>
          </nav>
          
          <div className="flex items-center space-x-4">
            <Button variant="ghost" size="sm" className="md:hidden">
              <Menu className="h-5 w-5" />
            </Button>
            {user ? (
              <Button variant="ghost" size="sm" onClick={handleSignOut}>
                <LogOut className="h-4 w-4 mr-2" />
                Sair
              </Button>
            ) : (
              <Button variant="champagne" size="sm" asChild>
                <Link to="/auth">Entrar</Link>
              </Button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};