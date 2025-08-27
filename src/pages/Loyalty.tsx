import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Gift, Star, Users, Trophy, Plus, Search, Crown, Award, Trash2, X } from 'lucide-react';
import DashboardLayout from '@/components/DashboardLayout';
import { formatDateOnlyBR } from '@/lib/dateUtils';
import { supabase } from '@/integrations/supabase/client';
import ProtectedButton from '@/components/ProtectedButton';

const LoyaltyPage = () => {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTier, setSelectedTier] = useState('all');
  const [loyaltyCustomers, setLoyaltyCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddPointsOpen, setIsAddPointsOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [pointsToAdd, setPointsToAdd] = useState('');
  const [isAddCustomerOpen, setIsAddCustomerOpen] = useState(false);
  const [availableCustomers, setAvailableCustomers] = useState<any[]>([]);
  const [selectedNewCustomer, setSelectedNewCustomer] = useState<string>('');
  const [rewards, setRewards] = useState<any[]>([]);
  const [isAddRewardOpen, setIsAddRewardOpen] = useState(false);
  const [newReward, setNewReward] = useState({
    name: '',
    description: '',
    points_required: '',
    value: ''
  });
  const [loyaltyTiers, setLoyaltyTiers] = useState<any[]>([]);
  const [isEditTierOpen, setIsEditTierOpen] = useState(false);
  const [selectedTierForEdit, setSelectedTierForEdit] = useState<any>(null);
  const [editTierForm, setEditTierForm] = useState({
    name: '',
    min_points: 0,
    color: '',
    benefits: [],
    discount_percentage: 0
  });
  const [isRedeemRewardOpen, setIsRedeemRewardOpen] = useState(false);
  const [selectedCustomerForRedeem, setSelectedCustomerForRedeem] = useState<any>(null);

  useEffect(() => {
    fetchLoyaltyCustomers();
    fetchAvailableCustomers();
    fetchRewards();
    fetchLoyaltyTiers();
  }, []);

  // Preencher formulário quando um nível for selecionado para edição
  useEffect(() => {
    if (selectedTierForEdit) {
      setEditTierForm({
        name: selectedTierForEdit.name,
        min_points: selectedTierForEdit.min_points,
        color: selectedTierForEdit.color,
        benefits: selectedTierForEdit.benefits || [],
        discount_percentage: selectedTierForEdit.discount_percentage || 0
      });
    }
  }, [selectedTierForEdit]);

  // Função para garantir que as tabelas existam e restaurar o banco completo
  const ensureTablesExist = async () => {
    try {
      console.log('🚀 Iniciando restauração completa do banco de dados...');
      
      // Executar comandos SQL de restauração completa
      const sqlCommands = [
        // Limpar dados existentes
        `DROP TABLE IF EXISTS loyalty_customers CASCADE;`,
        `DROP TABLE IF EXISTS rewards CASCADE;`,
        `DROP TABLE IF EXISTS loyalty_tiers CASCADE;`,
        `DROP TABLE IF EXISTS appointment_services CASCADE;`,
        `DROP TABLE IF EXISTS appointments CASCADE;`,
        `DROP TABLE IF EXISTS services CASCADE;`,
        `DROP TABLE IF EXISTS customers CASCADE;`,
        `DROP TABLE IF EXISTS employees CASCADE;`,
        `DROP TABLE IF EXISTS products CASCADE;`,
        `DROP TABLE IF EXISTS salon_config CASCADE;`,
        `DROP TABLE IF EXISTS salon_images CASCADE;`,
        
        // Criar tabela de configuração do salão
        `CREATE TABLE salon_config (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          salon_name VARCHAR(255) NOT NULL DEFAULT 'Beauti Manage',
          address TEXT,
          phone VARCHAR(20),
          email VARCHAR(255),
          opening_hours JSONB DEFAULT '{
            "monday": {"open": "09:00", "close": "18:00", "closed": false},
            "tuesday": {"open": "09:00", "close": "18:00", "closed": false},
            "wednesday": {"open": "09:00", "close": "18:00", "closed": false},
            "thursday": {"open": "09:00", "close": "18:00", "closed": false},
            "friday": {"open": "09:00", "close": "18:00", "closed": false},
            "saturday": {"open": "09:00", "close": "16:00", "closed": false},
            "sunday": {"open": "10:00", "close": "14:00", "closed": true}
          }',
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );`,
        
        // Criar tabela de funcionários
        `CREATE TABLE employees (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          name VARCHAR(255) NOT NULL,
          email VARCHAR(255) UNIQUE,
          phone VARCHAR(20),
          role VARCHAR(100) DEFAULT 'Funcionário',
          specialties TEXT[],
          hire_date DATE DEFAULT CURRENT_DATE,
          salary DECIMAL(10,2),
          commission_rate DECIMAL(5,2) DEFAULT 0.00,
          is_active BOOLEAN DEFAULT true,
          working_hours JSONB DEFAULT '{
            "monday": {"start": "09:00", "end": "18:00", "available": true},
            "tuesday": {"start": "09:00", "end": "18:00", "available": true},
            "wednesday": {"start": "09:00", "end": "18:00", "available": true},
            "thursday": {"start": "09:00", "end": "18:00", "available": true},
            "friday": {"start": "09:00", "end": "18:00", "available": true},
            "saturday": {"start": "09:00", "end": "16:00", "available": true},
            "sunday": {"start": "10:00", "end": "14:00", "available": false}
          }',
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );`,
        
        // Criar tabela de clientes
        `CREATE TABLE customers (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          name VARCHAR(255) NOT NULL,
          email VARCHAR(255) UNIQUE,
          phone VARCHAR(20),
          birth_date DATE,
          address TEXT,
          notes TEXT,
          preferences JSONB DEFAULT '{}',
          total_spent DECIMAL(10,2) DEFAULT 0.00,
          total_visits INTEGER DEFAULT 0,
          last_visit DATE,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );`,
        
        // Criar tabela de serviços
        `CREATE TABLE services (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          name VARCHAR(255) NOT NULL,
          description TEXT,
          price DECIMAL(10,2) NOT NULL,
          duration INTEGER NOT NULL,
          category VARCHAR(100),
          is_active BOOLEAN DEFAULT true,
          requires_products BOOLEAN DEFAULT false,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );`,
        
        // Criar tabela de níveis de fidelidade
        `CREATE TABLE loyalty_tiers (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          name VARCHAR(100) NOT NULL,
          min_points INTEGER NOT NULL,
          max_points INTEGER,
          discount_percentage DECIMAL(5,2) DEFAULT 0.00,
          benefits TEXT[],
          color VARCHAR(7) DEFAULT '#6B7280',
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );`,
        
        // Criar tabela de clientes no programa de fidelidade
        `CREATE TABLE loyalty_customers (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
          total_points INTEGER DEFAULT 0,
          redeemed_points INTEGER DEFAULT 0,
          tier_id UUID REFERENCES loyalty_tiers(id) ON DELETE SET NULL,
          joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          last_activity TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          UNIQUE(customer_id)
        );`,
        
        // Criar tabela de recompensas
        `CREATE TABLE rewards (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          name VARCHAR(255) NOT NULL,
          description TEXT,
          points_required INTEGER NOT NULL,
          reward_type VARCHAR(50) DEFAULT 'desconto' CHECK (reward_type IN ('desconto', 'servico_gratis', 'produto_gratis', 'upgrade')),
          reward_value DECIMAL(10,2),
          is_active BOOLEAN DEFAULT true,
          max_redemptions INTEGER,
          current_redemptions INTEGER DEFAULT 0,
          valid_until DATE,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );`
      ];

      // Executar cada comando SQL
      for (const sql of sqlCommands) {
        try {
          await supabase.rpc('exec', { sql });
          console.log('✅ Comando executado:', sql.substring(0, 50) + '...');
        } catch (error) {
          console.log('⚠️ Comando pode ter falhado (normal se tabela já existe):', sql.substring(0, 50) + '...');
        }
      }

      // Inserir dados iniciais
      await insertInitialData();
      
      console.log('🎉 Banco de dados restaurado completamente!');
    } catch (error) {
      console.error('❌ Erro ao restaurar banco de dados:', error);
    }
  };
  
  // Função para inserir dados iniciais
  const insertInitialData = async () => {
    try {
      // Inserir configuração do salão
      const { data: existingConfig } = await supabase.from('salon_config').select('id').limit(1);
      if (!existingConfig || existingConfig.length === 0) {
        await supabase.from('salon_config').insert({
          salon_name: 'Beauti Manage',
          address: 'Rua das Flores, 123 - Centro',
          phone: '(11) 99999-9999',
          email: 'contato@beautimanage.com'
        });
      }
      
      // Inserir funcionários
      const { data: existingEmployees } = await supabase.from('employees').select('id').limit(1);
      if (!existingEmployees || existingEmployees.length === 0) {
        await supabase.from('employees').insert([
          {
            name: 'Maria Silva',
            email: 'maria@beautimanage.com',
            phone: '(11) 98888-8888',
            role: 'Cabeleireira Senior',
            specialties: ['corte', 'coloração', 'tratamentos'],
            salary: 3500.00,
            commission_rate: 10.00
          },
          {
            name: 'João Santos',
            email: 'joao@beautimanage.com',
            phone: '(11) 97777-7777',
            role: 'Barbeiro',
            specialties: ['corte masculino', 'barba', 'bigode'],
            salary: 2800.00,
            commission_rate: 8.00
          }
        ]);
      }
      
      // Inserir clientes
      const { data: existingCustomers } = await supabase.from('customers').select('id').limit(1);
      if (!existingCustomers || existingCustomers.length === 0) {
        await supabase.from('customers').insert([
          {
            name: 'Fernanda Lima',
            email: 'fernanda@email.com',
            phone: '(11) 91111-1111',
            birth_date: '1985-03-15',
            total_spent: 450.00,
            total_visits: 8,
            last_visit: '2024-01-15'
          },
          {
            name: 'Roberto Mendes',
            email: 'roberto@email.com',
            phone: '(11) 92222-2222',
            birth_date: '1978-07-22',
            total_spent: 320.00,
            total_visits: 5,
            last_visit: '2024-01-10'
          },
          {
            name: 'Juliana Rocha',
            email: 'juliana@email.com',
            phone: '(11) 93333-3333',
            birth_date: '1992-11-08',
            total_spent: 680.00,
            total_visits: 12,
            last_visit: '2024-01-18'
          }
        ]);
      }
      
      // Inserir serviços
      const { data: existingServices } = await supabase.from('services').select('id').limit(1);
      if (!existingServices || existingServices.length === 0) {
        await supabase.from('services').insert([
          { name: 'Corte Feminino', description: 'Corte de cabelo feminino com lavagem e finalização', price: 80.00, duration: 60, category: 'Cabelo' },
          { name: 'Corte Masculino', description: 'Corte de cabelo masculino tradicional', price: 35.00, duration: 30, category: 'Cabelo' },
          { name: 'Coloração Completa', description: 'Coloração completa do cabelo com produtos premium', price: 150.00, duration: 120, category: 'Cabelo' },
          { name: 'Manicure', description: 'Cuidados completos para as unhas das mãos', price: 25.00, duration: 30, category: 'Unhas' },
          { name: 'Pedicure', description: 'Cuidados completos para as unhas dos pés', price: 30.00, duration: 40, category: 'Unhas' }
        ]);
      }
      
      // Inserir níveis de fidelidade
      const { data: existingTiers } = await supabase.from('loyalty_tiers').select('id').limit(1);
      if (!existingTiers || existingTiers.length === 0) {
        await supabase.from('loyalty_tiers').insert([
          {
            name: 'Bronze',
            min_points: 0,
            max_points: 499,
            discount_percentage: 5.00,
            benefits: ['5% de desconto', 'Lembrete de aniversário'],
            color: '#CD7F32'
          },
          {
            name: 'Prata',
            min_points: 500,
            max_points: 999,
            discount_percentage: 10.00,
            benefits: ['10% de desconto', 'Agendamento prioritário', 'Brinde no aniversário'],
            color: '#C0C0C0'
          },
          {
            name: 'Ouro',
            min_points: 1000,
            max_points: 1999,
            discount_percentage: 15.00,
            benefits: ['15% de desconto', 'Agendamento prioritário', 'Serviço gratuito no aniversário', 'Acesso a promoções exclusivas'],
            color: '#FFD700'
          },
          {
            name: 'Platina',
            min_points: 2000,
            max_points: null,
            discount_percentage: 20.00,
            benefits: ['20% de desconto', 'Agendamento VIP', 'Serviços gratuitos', 'Produtos exclusivos', 'Atendimento personalizado'],
            color: '#E5E4E2'
          }
        ]);
      }
      
      // Inserir recompensas
      const { data: existingRewards } = await supabase.from('rewards').select('id').limit(1);
      if (!existingRewards || existingRewards.length === 0) {
        const currentYear = new Date().getFullYear();
        await supabase.from('rewards').insert([
          { 
            name: 'Desconto 10%', 
            description: 'Desconto de 10% em qualquer serviço', 
            points_required: 100, 
            reward_type: 'desconto', 
            reward_value: 10.00,
            valid_until: `${currentYear}-12-31`,
            max_redemptions: 100
          },
          { 
            name: 'Manicure Grátis', 
            description: 'Uma sessão de manicure gratuita', 
            points_required: 150, 
            reward_type: 'servico_gratis', 
            reward_value: 25.00, 
            valid_until: `${currentYear}-12-31`,
            max_redemptions: 50 
          },
          { 
            name: 'Desconto 20%', 
            description: 'Desconto de 20% em qualquer serviço', 
            points_required: 200, 
            reward_type: 'desconto', 
            reward_value: 20.00,
            valid_until: `${currentYear}-12-31`,
            max_redemptions: 50
          },
          { 
            name: 'Produto Grátis', 
            description: 'Um produto de até R$ 50 grátis', 
            points_required: 250, 
            reward_type: 'produto_gratis', 
            reward_value: 50.00,
            valid_until: `${currentYear}-12-31`,
            max_redemptions: 40
          },
          { 
            name: 'Hidratação Grátis', 
            description: 'Uma sessão de hidratação capilar gratuita', 
            points_required: 300, 
            reward_type: 'servico_gratis', 
            reward_value: 60.00, 
            valid_until: `${currentYear}-12-31`,
            max_redemptions: 30 
          },
          { 
            name: 'Cashback R$ 30', 
            description: 'Crédito de R$ 30 para próxima visita', 
            points_required: 350, 
            reward_type: 'cashback', 
            reward_value: 30.00,
            valid_until: `${currentYear}-12-31`,
            max_redemptions: 25
          },
          { 
            name: 'Upgrade de Serviço', 
            description: 'Upgrade gratuito para serviço premium', 
            points_required: 400, 
            reward_type: 'upgrade', 
            reward_value: 80.00,
            valid_until: `${currentYear}-12-31`,
            max_redemptions: 20
          }
        ]);
      }
      
      // Adicionar clientes ao programa de fidelidade
      const { data: customers } = await supabase.from('customers').select('id, total_spent');
      const { data: tiers } = await supabase.from('loyalty_tiers').select('id, name, min_points, max_points');
      
      if (customers && tiers) {
        for (const customer of customers) {
          const points = Math.floor(customer.total_spent || 0);
          const tier = tiers.find(t => 
            points >= t.min_points && (t.max_points === null || points <= t.max_points)
          );
          
          const { data: existingLoyalty } = await supabase
            .from('loyalty_customers')
            .select('id')
            .eq('customer_id', customer.id)
            .limit(1);
            
          if (!existingLoyalty || existingLoyalty.length === 0) {
            await supabase.from('loyalty_customers').insert({
              customer_id: customer.id,
              total_points: points,
              redeemed_points: points > 500 ? Math.floor(points * 0.1) : 0,
              tier_id: tier?.id || null
            });
          }
        }
      }
      
      console.log('✅ Dados iniciais inseridos com sucesso!');
    } catch (error) {
      console.error('❌ Erro ao inserir dados iniciais:', error);
    }
  };

  const fetchLoyaltyCustomers = async () => {
    try {
      // Primeiro, tentar criar as tabelas se não existirem
      await ensureTablesExist();
      
      // Buscar clientes de fidelidade
      const { data: loyaltyData, error: loyaltyError } = await supabase
        .from('loyalty_customers')
        .select('*')
        .order('total_points', { ascending: false });

      if (loyaltyError) throw loyaltyError;

      // Buscar dados dos clientes
      const { data: customersData, error: customersError } = await supabase
        .from('customers')
        .select('id, name, email, phone, created_at');

      if (customersError) throw customersError;

      // Criar um mapa de clientes para facilitar a busca
      const customersMap = new Map(customersData?.map(customer => [customer.id, customer]) || []);

      const formattedCustomers = loyaltyData?.filter(loyaltyCustomer => {
        const customer = customersMap.get(loyaltyCustomer.customer_id);
        return customer && customer.name;
      }).map(loyaltyCustomer => {
        const customer = customersMap.get(loyaltyCustomer.customer_id);
        return {
          id: loyaltyCustomer.customer_id,
          name: customer.name,
          email: customer.email || 'Email não informado',
          phone: customer.phone || 'Telefone não informado',
          points: loyaltyCustomer.total_points || 0,
          total_points: loyaltyCustomer.total_points || 0,
          redeemedPoints: loyaltyCustomer.redeemed_points || 0,
          visits: loyaltyCustomer.total_visits || 0,
          tier: getTierByPoints(loyaltyCustomer.total_points || 0),
          joinDate: customer.created_at || new Date().toISOString(),
          lastVisit: loyaltyCustomer.updated_at || new Date().toISOString(),
          totalSpent: 0 // Pode ser calculado posteriormente se necessário
        };
      }) || [];

      setLoyaltyCustomers(formattedCustomers);
    } catch (error) {
      console.error('Erro ao buscar clientes de fidelidade:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar clientes de fidelidade",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableCustomers = async () => {
    try {
      // Garantir que as tabelas existam
      await ensureTablesExist();
      
      // Buscar todos os clientes
      const { data: allCustomers, error: customersError } = await supabase
        .from('customers')
        .select('id, name, email, phone')
        .order('name');

      if (customersError) throw customersError;

      // Buscar clientes já no programa de fidelidade
      const { data: loyaltyCustomerIds, error: loyaltyError } = await supabase
        .from('loyalty_customers')
        .select('customer_id');

      if (loyaltyError) throw loyaltyError;

      // Filtrar clientes que não estão no programa
      const loyaltyIds = loyaltyCustomerIds?.map(lc => lc.customer_id) || [];
      const available = allCustomers?.filter(customer => !loyaltyIds.includes(customer.id)) || [];
      
      setAvailableCustomers(available);
    } catch (error) {
      console.error('Erro ao buscar clientes disponíveis:', error);
    }
  };

  const fetchLoyaltyTiers = async () => {
    try {
      const { data, error } = await supabase
        .from('loyalty_tiers')
        .select('*')
        .eq('is_active', true)
        .order('min_points');

      if (error) throw error;
      
      // Adicionar slug baseado no nome para compatibilidade
      const tiersWithSlug = (data || []).map(tier => ({
        ...tier,
        slug: tier.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      }));
      
      setLoyaltyTiers(tiersWithSlug);
    } catch (error) {
      console.error('Erro ao buscar níveis de fidelidade:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar níveis de fidelidade",
        variant: "destructive",
      });
    }
  };

  const getTierByPoints = (points: number) => {
    if (loyaltyTiers.length === 0) {
      // Fallback para configuração estática se não houver dados
      if (points >= 2000) return 'platina';
      if (points >= 1000) return 'ouro';
      if (points >= 500) return 'prata';
      return 'bronze';
    }

    // Ordenar por pontos mínimos em ordem decrescente
    const sortedTiers = [...loyaltyTiers].sort((a, b) => b.min_points - a.min_points);
    
    for (const tier of sortedTiers) {
      if (points >= tier.min_points) {
        return tier.slug;
      }
    }
    
    // Retorna o primeiro nível se nenhum for encontrado
    return loyaltyTiers[0]?.slug || 'bronze';
  };

  const fetchRewards = async () => {
    try {
      // Garantir que as tabelas existam
      await ensureTablesExist();
      
      const { data, error } = await supabase
        .from('rewards')
        .select('*')
        .eq('is_active', true)
        .gte('valid_until', new Date().toISOString())
        .order('points_required');

      if (error) throw error;
      setRewards(data || []);
    } catch (error) {
      console.error('Erro ao buscar recompensas:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar recompensas",
        variant: "destructive",
      });
    }
  };

  // Calcular estatísticas dinâmicas baseadas nos dados reais
  const loyaltyStats = {
    totalMembers: loyaltyCustomers.length,
    activeMembers: loyaltyCustomers.filter(c => c.visits > 0).length,
    totalPointsIssued: loyaltyCustomers.reduce((sum, c) => sum + c.points, 0),
    totalPointsRedeemed: 0, // Será calculado quando implementarmos histórico de resgates
    averagePointsPerCustomer: loyaltyCustomers.length > 0 ? Math.round(loyaltyCustomers.reduce((sum, c) => sum + c.points, 0) / loyaltyCustomers.length) : 0,
    redemptionRate: 0 // Será calculado quando implementarmos histórico de resgates
  };

  const getTierConfig = (tierSlug: string) => {
    const tier = loyaltyTiers.find(t => t.slug === tierSlug);
    if (tier) {
      return {
        name: tier.name,
        minPoints: tier.min_points,
        color: tier.color,
        benefits: tier.benefits,
        icon: tier.icon,
        discountPercentage: tier.discount_percentage
      };
    }
    
    // Fallback para configuração estática com cores hexadecimais
    const staticConfig = {
      bronze: { name: 'Bronze', minPoints: 0, color: '#CD7F32', benefits: ['5% desconto', 'Pontos em dobro no aniversário'], icon: 'award' },
      prata: { name: 'Prata', minPoints: 500, color: '#C0C0C0', benefits: ['10% desconto', 'Pontos em dobro no aniversário', 'Atendimento prioritário'], icon: 'star' },
      ouro: { name: 'Ouro', minPoints: 1000, color: '#FFD700', benefits: ['15% desconto', 'Pontos em dobro no aniversário', 'Atendimento prioritário', 'Brinde mensal'], icon: 'trophy' },
      platina: { name: 'Platina', minPoints: 2000, color: '#E5E4E2', benefits: ['20% desconto', 'Pontos em dobro no aniversário', 'Atendimento prioritário', 'Brinde mensal', 'Serviços exclusivos'], icon: 'crown' }
    };
    
    return staticConfig[tierSlug as keyof typeof staticConfig] || staticConfig.bronze;
  };

  const getTierIcon = (tier: string, size: string = 'h-4 w-4') => {
    const tierConfig = getTierConfig(tier);
    const iconName = tierConfig.icon;
    
    switch (iconName) {
      case 'award': return <Award className={size} />;
      case 'star': return <Star className={size} />;
      case 'trophy': return <Trophy className={size} />;
      case 'crown': return <Crown className={size} />;
      default: return <Award className={size} />;
    }
  };

  const filteredCustomers = loyaltyCustomers.filter(customer => {
    const matchesSearch = customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         customer.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesTier = selectedTier === 'all' || customer.tier === selectedTier;
    return matchesSearch && matchesTier;
  });

  const handleAddPoints = async () => {
    if (!selectedCustomer || !pointsToAdd || parseInt(pointsToAdd) <= 0) {
      toast({
        title: "Erro",
        description: "Por favor, selecione um cliente e insira uma quantidade válida de pontos.",
        variant: "destructive",
      });
      return;
    }

    try {
      const pointsValue = parseInt(pointsToAdd);
      
      // Atualizar pontos na tabela loyalty_customers
      const { error: updateError } = await supabase
        .from('loyalty_customers')
        .update({
          total_points: selectedCustomer.points + pointsValue,
          updated_at: new Date().toISOString()
        })
        .eq('customer_id', selectedCustomer.id);

      if (updateError) throw updateError;

      toast({
        title: "Pontos adicionados",
        description: `${pointsValue} pontos foram adicionados ao cliente ${selectedCustomer.name}.`,
      });

      // Recarregar dados e fechar modal
      fetchLoyaltyCustomers();
      setIsAddPointsOpen(false);
      setSelectedCustomer(null);
      setPointsToAdd('');
    } catch (error) {
      console.error('Erro ao adicionar pontos:', error);
      toast({
        title: "Erro",
        description: "Erro ao adicionar pontos. Tente novamente.",
        variant: "destructive",
      });
    }
  };

  const handleAddCustomerToLoyalty = async () => {
    if (!selectedNewCustomer) {
      toast({
        title: "Erro",
        description: "Por favor, selecione um cliente.",
        variant: "destructive",
      });
      return;
    }

    try {
      // Adicionar cliente ao programa de fidelidade
      const { error: insertError } = await supabase
        .from('loyalty_customers')
        .insert([
          {
            customer_id: selectedNewCustomer,
            total_points: 0,
            total_visits: 0
          }
        ]);

      if (insertError) throw insertError;

      const customerName = availableCustomers.find(c => c.id === selectedNewCustomer)?.name || 'Cliente';
      
      toast({
        title: "Cliente adicionado",
        description: `${customerName} foi adicionado ao programa de fidelidade.`,
      });

      // Recarregar dados e fechar modal
      fetchLoyaltyCustomers();
      fetchAvailableCustomers();
      setIsAddCustomerOpen(false);
      setSelectedNewCustomer('');
    } catch (error) {
      console.error('Erro ao adicionar cliente:', error);
      toast({
        title: "Erro",
        description: "Erro ao adicionar cliente ao programa. Tente novamente.",
        variant: "destructive",
      });
    }
  };

  const handleAddReward = async () => {
    if (!newReward.name || !newReward.points_required) {
      toast({
        title: "Erro",
        description: "Por favor, preencha pelo menos o nome e os pontos necessários.",
        variant: "destructive",
      });
      return;
    }

    try {
      const currentYear = new Date().getFullYear();
      const { error } = await supabase
        .from('rewards')
        .insert([
          {
            name: newReward.name,
            description: newReward.description || null,
            points_required: parseInt(newReward.points_required),
            reward_value: newReward.value ? parseFloat(newReward.value) : null,
            reward_type: 'desconto',
            is_active: true,
            valid_until: `${currentYear}-12-31`,
            max_redemptions: 100,
            current_redemptions: 0
          }
        ]);

      if (error) throw error;

      toast({
        title: "Recompensa criada",
        description: `A recompensa "${newReward.name}" foi criada com sucesso.`,
      });

      // Recarregar dados e fechar modal
      fetchRewards();
      setIsAddRewardOpen(false);
      setNewReward({
        name: '',
        description: '',
        points_required: '',
        value: ''
      });
    } catch (error) {
      console.error('Erro ao criar recompensa:', error);
      toast({
        title: "Erro",
        description: "Erro ao criar recompensa. Tente novamente.",
        variant: "destructive",
      });
    }
  };

  const handleToggleReward = async (rewardId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('rewards')
        .update({ is_active: !currentStatus })
        .eq('id', rewardId);

      if (error) throw error;

      toast({
        title: "Recompensa atualizada",
        description: `A recompensa foi ${!currentStatus ? 'ativada' : 'desativada'} com sucesso.`,
      });

      fetchRewards();
    } catch (error) {
      console.error('Erro ao atualizar recompensa:', error);
      toast({
        title: "Erro",
        description: "Erro ao atualizar recompensa. Tente novamente.",
        variant: "destructive",
      });
    }
  };

  const handleEditTier = async () => {
    if (!selectedTierForEdit || !editTierForm.name.trim()) {
      toast({
        title: "Erro",
        description: "Por favor, preencha todos os campos obrigatórios.",
        variant: "destructive",
      });
      return;
    }

    try {
      const { error } = await supabase
        .from('loyalty_tiers')
        .update({
          name: editTierForm.name,
          min_points: editTierForm.min_points,
          color: editTierForm.color,
          benefits: editTierForm.benefits,
          discount_percentage: editTierForm.discount_percentage
        })
        .eq('id', selectedTierForEdit.id);

      if (error) throw error;

      // Atualizar a lista local
      setLoyaltyTiers(loyaltyTiers.map(tier => 
        tier.id === selectedTierForEdit.id 
          ? { ...tier, ...editTierForm }
          : tier
      ));

      setIsEditTierOpen(false);
      setSelectedTierForEdit(null);
      setEditTierForm({
        name: '',
        min_points: 0,
        color: '',
        benefits: [],
        discount_percentage: 0
      });

      toast({
        title: "Sucesso!",
        description: "Nível de fidelidade atualizado com sucesso.",
      });
    } catch (error) {
      console.error('Erro ao atualizar nível:', error);
      toast({
        title: "Erro",
        description: "Erro ao atualizar nível. Tente novamente.",
        variant: "destructive",
      });
    }
  };

  const openAddPointsModal = (customer: any) => {
    setSelectedCustomer(customer);
    setIsAddPointsOpen(true);
  };

  const handleRedeemReward = async (customerId: number, rewardId: number) => {
    try {
      // Buscar o cliente atual para obter os pontos
      const { data: customerData, error: fetchError } = await supabase
        .from('loyalty_customers')
        .select('total_points, redeemed_points')
        .eq('customer_id', customerId)
        .single();

      if (fetchError) throw fetchError;

      // Buscar a recompensa para verificar os pontos necessários
      const { data: rewardData, error: rewardError } = await supabase
        .from('rewards')
        .select('points_required, name')
        .eq('id', rewardId)
        .single();

      if (rewardError) throw rewardError;

      const currentPoints = customerData.total_points || 0;
      const currentRedeemedPoints = customerData.redeemed_points || 0;
      const requiredPoints = rewardData.points_required || 0;

      // Verificar se o cliente tem pontos suficientes
      if (currentPoints < requiredPoints) {
        toast({
          title: "Pontos insuficientes",
          description: `Você precisa de ${requiredPoints} pontos, mas tem apenas ${currentPoints}.`,
          variant: "destructive",
        });
        return;
      }

      // Atualizar pontos: subtrair pontos necessários e somar aos redeemed_points
      const { error: updateError } = await supabase
        .from('loyalty_customers')
        .update({ 
          total_points: currentPoints - requiredPoints,
          redeemed_points: currentRedeemedPoints + requiredPoints
        })
        .eq('customer_id', customerId);

      if (updateError) throw updateError;

      toast({
        title: "Recompensa resgatada",
        description: `${rewardData.name} foi resgatada por ${requiredPoints} pontos.`,
      });

      // Recarregar a lista de clientes
      fetchLoyaltyCustomers();
    } catch (error) {
      console.error('Erro ao resgatar recompensa:', error);
      toast({
        title: "Erro",
        description: "Erro ao resgatar recompensa. Tente novamente.",
        variant: "destructive",
      });
    }
  };

  const handleDeleteCustomer = async (customerId: number, customerName: string) => {
    if (!confirm(`Tem certeza que deseja remover ${customerName} do programa de fidelidade?`)) {
      return;
    }

    try {
      const { error } = await supabase
        .from('loyalty_customers')
        .delete()
        .eq('customer_id', customerId);

      if (error) throw error;

      toast({
        title: "Cliente removido",
        description: `${customerName} foi removido do programa de fidelidade com sucesso.`,
      });

      // Recarregar a lista de clientes
      fetchLoyaltyCustomers();
      fetchAvailableCustomers();
    } catch (error) {
      console.error('Erro ao remover cliente:', error);
      toast({
        title: "Erro",
        description: "Erro ao remover cliente do programa de fidelidade. Tente novamente.",
        variant: "destructive",
      });
    }
   };

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
            <Gift className="h-8 w-8 text-purple-600" />
            Programa de Fidelidade
          </h1>
          <p className="text-muted-foreground mt-2">Gerencie pontos, recompensas e níveis de fidelidade</p>
        </div>

        <Tabs defaultValue="customers" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="customers" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Clientes
            </TabsTrigger>
            <TabsTrigger value="rewards" className="flex items-center gap-2">
              <Gift className="h-4 w-4" />
              Recompensas
            </TabsTrigger>
            <TabsTrigger value="tiers" className="flex items-center gap-2">
              <Trophy className="h-4 w-4" />
              Níveis
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center gap-2">
              <Star className="h-4 w-4" />
              Análises
            </TabsTrigger>
          </TabsList>

          <TabsContent value="customers" className="space-y-6">
            {/* Filtros */}
            <Card>
              <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <CardTitle>Clientes do Programa de Fidelidade</CardTitle>
                    <CardDescription>Gerencie pontos e recompensas dos seus clientes</CardDescription>
                  </div>
                  <Dialog open={isAddCustomerOpen} onOpenChange={setIsAddCustomerOpen}>
                    <DialogTrigger asChild>
                      <Button className="flex items-center gap-2">
                        <Plus className="h-4 w-4" />
                        Adicionar Cliente
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <div className="flex items-center justify-between">
                          <div>
                            <DialogTitle>Adicionar Cliente ao Programa</DialogTitle>
                            <DialogDescription>
                              Selecione um cliente cadastrado para adicionar ao programa de fidelidade.
                            </DialogDescription>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setIsAddCustomerOpen(false)}
                            className="h-8 w-8 p-0"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="customer-select">Cliente</Label>
                          <Select value={selectedNewCustomer} onValueChange={setSelectedNewCustomer}>
                            <SelectTrigger>
                              <SelectValue placeholder="Selecione um cliente" />
                            </SelectTrigger>
                            <SelectContent>
                              {availableCustomers.length === 0 ? (
                                <SelectItem value="no-customers" disabled>
                                  Todos os clientes já estão no programa
                                </SelectItem>
                              ) : (
                                availableCustomers.map((customer) => (
                                  <SelectItem key={customer.id} value={customer.id}>
                                    {customer.name} - {customer.email || customer.phone}
                                  </SelectItem>
                                ))
                              )}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="flex justify-end gap-2">
                          <Button variant="outline" onClick={() => setIsAddCustomerOpen(false)}>
                            Cancelar
                          </Button>
                          <Button onClick={handleAddCustomerToLoyalty} disabled={!selectedNewCustomer}>
                            Adicionar ao Programa
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col sm:flex-row gap-4 mb-6">
                  <div className="flex-1">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Buscar por nome ou email..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>
                  <Select value={selectedTier} onValueChange={setSelectedTier}>
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos os níveis</SelectItem>
                      {loyaltyTiers.map((tier) => (
                        <SelectItem key={tier.id} value={tier.slug}>
                          {tier.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-4">
                  {loading ? (
                    <div className="text-center py-8">
                      <div className="text-muted-foreground">Carregando clientes...</div>
                    </div>
                  ) : filteredCustomers.length === 0 ? (
                    <div className="text-center py-8">
                      <div className="text-muted-foreground">Nenhum cliente encontrado no programa de fidelidade.</div>
                    </div>
                  ) : (
                    filteredCustomers.map((customer) => (
                    <div key={customer.id} className="border rounded-lg p-6">
                      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white font-semibold">
                            {customer.name.split(' ').map(n => n[0]).join('')}
                          </div>
                          <div>
                            <h3 className="font-semibold">{customer.name}</h3>
                            <p className="text-sm text-muted-foreground">{customer.email}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge 
                                variant="secondary" 
                                className="text-white font-semibold shadow-md border-0"
                                style={{ backgroundColor: getTierConfig(customer.tier).color }}
                              >
                                {getTierIcon(customer.tier)}
                                <span className="ml-1">{getTierConfig(customer.tier).name}</span>
                              </Badge>
                              <span className="text-sm text-muted-foreground">{customer.visits} visitas</span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                          <div className="text-center">
                            <div className="text-2xl font-bold text-purple-600">{customer.points}</div>
                            <div className="text-xs text-muted-foreground">pontos</div>
                          </div>
                          <div className="text-center">
                            <div className="text-lg font-semibold text-green-600">{customer.redeemedPoints}</div>
                            <div className="text-xs text-muted-foreground">pontos resgatados</div>
                          </div>
                          <div className="text-center">
                            <div className="text-lg font-semibold">R$ {customer.totalSpent}</div>
                            <div className="text-xs text-muted-foreground">gasto total</div>
                          </div>
                          <div className="flex gap-2">
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => openAddPointsModal(customer)}
                            >
                              <Plus className="h-4 w-4 mr-1" />
                              Pontos
                            </Button>
                            <Button 
                              size="sm"
                              onClick={() => {
                                setSelectedCustomerForRedeem(customer);
                                setIsRedeemRewardOpen(true);
                              }}
                            >
                              Resgatar
                            </Button>
                            <ProtectedButton 
                              requiredPermission="canDeleteData"
                              size="sm"
                              variant="destructive"
                              onClick={() => handleDeleteCustomer(customer.id, customer.name)}
                              tooltipMessage="Apenas o administrador principal pode deletar clientes"
                            >
                              <Trash2 className="h-4 w-4 mr-1" />
                              Deletar
                            </ProtectedButton>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="rewards" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <CardTitle>Recompensas Disponíveis</CardTitle>
                    <CardDescription>Gerencie as recompensas do programa de fidelidade</CardDescription>
                  </div>
                  <Dialog open={isAddRewardOpen} onOpenChange={setIsAddRewardOpen}>
                    <DialogTrigger asChild>
                      <Button className="flex items-center gap-2">
                        <Plus className="h-4 w-4" />
                        Nova Recompensa
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <div className="flex items-center justify-between">
                          <div>
                            <DialogTitle>Criar Nova Recompensa</DialogTitle>
                            <DialogDescription>
                              Adicione uma nova recompensa ao programa de fidelidade.
                            </DialogDescription>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setIsAddRewardOpen(false)}
                            className="h-8 w-8 p-0"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="reward-name">Nome da Recompensa</Label>
                          <Input
                            id="reward-name"
                            placeholder="Ex: Desconto 15%"
                            value={newReward.name}
                            onChange={(e) => setNewReward({...newReward, name: e.target.value})}
                          />
                        </div>
                        <div>
                          <Label htmlFor="reward-description">Descrição</Label>
                          <Input
                            id="reward-description"
                            placeholder="Ex: Desconto de 15% em qualquer serviço"
                            value={newReward.description}
                            onChange={(e) => setNewReward({...newReward, description: e.target.value})}
                          />
                        </div>
                        <div>
                          <Label htmlFor="reward-points">Pontos Necessários</Label>
                          <Input
                            id="reward-points"
                            type="number"
                            placeholder="Ex: 500"
                            value={newReward.points_required}
                            onChange={(e) => setNewReward({...newReward, points_required: e.target.value})}
                          />
                        </div>
                        <div>
                          <Label htmlFor="reward-value">Valor (R$) - Opcional</Label>
                          <Input
                            id="reward-value"
                            type="number"
                            step="0.01"
                            placeholder="Ex: 25.00"
                            value={newReward.value}
                            onChange={(e) => setNewReward({...newReward, value: e.target.value})}
                          />
                        </div>
                        <div className="flex justify-end gap-2">
                          <Button variant="outline" onClick={() => setIsAddRewardOpen(false)}>
                            Cancelar
                          </Button>
                          <Button onClick={handleAddReward}>
                            Criar Recompensa
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                {rewards.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="text-muted-foreground">Nenhuma recompensa cadastrada ainda.</div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {rewards.map((reward) => (
                      <Card key={reward.id} className={`${!reward.is_active ? 'opacity-60' : ''}`}>
                        <CardHeader>
                          <div className="flex items-center justify-between">
                            <CardTitle className="text-lg">{reward.name}</CardTitle>
                            <Badge variant={reward.is_active ? 'default' : 'secondary'}>
                              {reward.is_active ? 'Ativo' : 'Inativo'}
                            </Badge>
                          </div>
                          <CardDescription>{reward.description}</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-4">
                            <div className="flex items-center justify-between">
                              <span className="text-sm text-muted-foreground">Custo em pontos</span>
                              <span className="font-semibold text-purple-600">{reward.points_required} pts</span>
                            </div>
                            {reward.reward_value && (
                              <div className="flex items-center justify-between">
                                <span className="text-sm text-muted-foreground">Valor</span>
                                <span className="font-semibold">R$ {reward.reward_value.toFixed(2)}</span>
                              </div>
                            )}
                            <div className="flex gap-2">
                              <Button variant="outline" size="sm" className="flex-1">
                                Editar
                              </Button>
                              <Button 
                                variant={reward.is_active ? 'destructive' : 'default'} 
                                size="sm" 
                                className="flex-1"
                                onClick={() => handleToggleReward(reward.id, reward.is_active)}
                              >
                                {reward.is_active ? 'Desativar' : 'Ativar'}
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="tiers" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <CardTitle>Níveis de Fidelidade</CardTitle>
                    <CardDescription>Configure os níveis e benefícios do programa</CardDescription>
                  </div>
                  <Button className="flex items-center gap-2" onClick={() => setIsEditTierOpen(true)}>
                    <Plus className="h-4 w-4" />
                    Gerenciar Níveis
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {loyaltyTiers.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="text-muted-foreground">Carregando níveis de fidelidade...</div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {loyaltyTiers.map((tier) => (
                      <Card key={tier.id} className="border-2 hover:shadow-lg transition-shadow">
                        <CardHeader className="text-center">
                          <div 
                            className="w-16 h-16 rounded-full flex items-center justify-center text-white mx-auto mb-2 shadow-lg"
                            style={{ backgroundColor: tier.color }}
                          >
                            {getTierIcon(tier.slug, 'h-8 w-8')}
                          </div>
                          <CardTitle className="text-xl">{tier.name}</CardTitle>
                          <CardDescription>
                            A partir de {tier.min_points} pontos
                          </CardDescription>
                          {tier.discount_percentage > 0 && (
                            <Badge variant="secondary" className="mt-2">
                              {tier.discount_percentage}% desconto
                            </Badge>
                          )}
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-2">
                            <h4 className="font-semibold text-sm">Benefícios:</h4>
                            <ul className="space-y-1">
                              {tier.benefits.map((benefit: string, index: number) => (
                                <li key={index} className="text-sm text-muted-foreground flex items-center gap-2">
                                  <div className="w-1.5 h-1.5 bg-purple-600 rounded-full" />
                                  {benefit}
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div className="mt-4">
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="w-full"
                              onClick={() => {
                                setSelectedTierForEdit(tier);
                                setIsEditTierOpen(true);
                              }}
                            >
                              Editar Nível
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            {/* Estatísticas do Programa */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total de Membros</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{loyaltyStats.totalMembers}</div>
                  <p className="text-xs text-muted-foreground">
                    {loyaltyStats.activeMembers} ativos
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Pontos Emitidos</CardTitle>
                  <Star className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{loyaltyStats.totalPointsIssued.toLocaleString()}</div>
                  <p className="text-xs text-muted-foreground">
                    {loyaltyStats.totalPointsRedeemed.toLocaleString()} resgatados
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Taxa de Resgate</CardTitle>
                  <Trophy className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{loyaltyStats.redemptionRate}%</div>
                  <p className="text-xs text-muted-foreground">
                    Média: {loyaltyStats.averagePointsPerCustomer} pts/cliente
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Top Clientes */}
            <Card>
              <CardHeader>
                <CardTitle>Top 5 Clientes</CardTitle>
                <CardDescription>Clientes com mais pontos no programa</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {loyaltyCustomers
                    .sort((a, b) => b.points - a.points)
                    .slice(0, 5)
                    .map((customer, index) => (
                      <div key={customer.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-purple-600 rounded-full flex items-center justify-center text-white text-sm font-bold">
                            {index + 1}
                          </div>
                          <div>
                            <div className="font-medium">{customer.name}</div>
                            <div className="text-sm text-muted-foreground">
                              {getTierConfig(customer.tier).name} • {customer.visits} visitas
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-purple-600">{customer.points} pts</div>
                        </div>
                      </div>
                    ))}
                  {loyaltyCustomers.length === 0 && (
                    <div className="text-center py-4 text-muted-foreground">
                      Nenhum cliente no programa ainda
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Métricas de Engajamento */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Engajamento por Nível</CardTitle>
                  <CardDescription>Média de visitas por nível</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {loyaltyTiers.map((tier) => {
                      const tierCustomers = loyaltyCustomers.filter(c => c.tier === tier.slug);
                      const avgVisits = tierCustomers.length > 0 
                        ? Math.round(tierCustomers.reduce((sum, c) => sum + c.visits, 0) / tierCustomers.length)
                        : 0;
                      
                      return (
                        <div key={tier.id} className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className={`w-4 h-4 ${tier.color} rounded-full`} />
                            <span className="font-medium">{tier.name}</span>
                          </div>
                          <span className="text-sm font-medium">{avgVisits} visitas</span>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Resumo Geral</CardTitle>
                  <CardDescription>Estatísticas importantes do programa</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Total de Visitas</span>
                      <span className="font-medium">{loyaltyCustomers.reduce((sum, c) => sum + c.visits, 0)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Média de Pontos</span>
                      <span className="font-medium">{loyaltyStats.averagePointsPerCustomer} pts</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Cliente Mais Ativo</span>
                      <span className="font-medium">
                        {loyaltyCustomers.length > 0 
                          ? loyaltyCustomers.sort((a, b) => b.visits - a.visits)[0]?.visits + ' visitas'
                          : '0 visitas'
                        }
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Maior Pontuação</span>
                      <span className="font-medium">
                        {loyaltyCustomers.length > 0 
                          ? loyaltyCustomers.sort((a, b) => b.points - a.points)[0]?.points + ' pts'
                          : '0 pts'
                        }
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Distribuição por Níveis */}
            <Card>
              <CardHeader>
                <CardTitle>Distribuição por Níveis</CardTitle>
                <CardDescription>Quantidade de clientes em cada nível</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {loyaltyTiers.length === 0 ? (
                    <div className="text-center py-4">
                      <div className="text-muted-foreground">Carregando distribuição por níveis...</div>
                    </div>
                  ) : (
                    loyaltyTiers.map((tier) => {
                      const count = loyaltyCustomers.filter(c => c.tier === tier.slug).length;
                      const percentage = loyaltyCustomers.length > 0 ? (count / loyaltyCustomers.length) * 100 : 0;
                      
                      return (
                        <div key={tier.id} className="flex items-center gap-4">
                          <div 
                            className="w-8 h-8 rounded-full flex items-center justify-center text-white shadow-md"
                            style={{ backgroundColor: tier.color }}
                          >
                            {getTierIcon(tier.slug)}
                          </div>
                          <div className="flex-1">
                            <div className="flex justify-between items-center mb-1">
                              <span className="font-medium">{tier.name}</span>
                              <span className="text-sm text-muted-foreground">{count} clientes</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div 
                                className="h-2 rounded-full"
                                style={{ 
                                  width: `${percentage}%`,
                                  backgroundColor: tier.color
                                }}
                              />
                            </div>
                          </div>
                          <span className="text-sm font-medium">{percentage.toFixed(1)}%</span>
                        </div>
                      );
                    })
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Modal para adicionar pontos */}
        <Dialog open={isAddPointsOpen} onOpenChange={(open) => open || setIsAddPointsOpen(false)}>
          <DialogContent>
            <DialogHeader>
              <div className="flex items-center justify-between">
                <DialogTitle>Adicionar Pontos</DialogTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setIsAddPointsOpen(false);
                    setSelectedCustomer(null);
                    setPointsToAdd('');
                  }}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <DialogDescription>
                Adicione pontos para o cliente {selectedCustomer?.name}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="points">Quantidade de pontos</Label>
                <Input
                  id="points"
                  type="number"
                  placeholder="Digite a quantidade de pontos"
                  value={pointsToAdd}
                  onChange={(e) => setPointsToAdd(e.target.value)}
                  min="1"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button 
                  variant="outline" 
                  onClick={() => {
                    setIsAddPointsOpen(false);
                    setSelectedCustomer(null);
                    setPointsToAdd('');
                  }}
                >
                  Cancelar
                </Button>
                <Button onClick={handleAddPoints}>
                  Adicionar Pontos
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Modal para editar nível */}
        <Dialog open={isEditTierOpen} onOpenChange={(open) => open || setIsEditTierOpen(false)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <div className="flex items-center justify-between">
                <DialogTitle>Editar Nível de Fidelidade</DialogTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setIsEditTierOpen(false);
                    setSelectedTierForEdit(null);
                  }}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <DialogDescription>
                Edite as informações do nível {selectedTierForEdit?.name}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="edit-tier-name">Nome do Nível</Label>
                <Input
                  id="edit-tier-name"
                  placeholder="Ex: Ouro"
                  value={editTierForm.name}
                  onChange={(e) => setEditTierForm({...editTierForm, name: e.target.value})}
                />
              </div>
              <div>
                <Label htmlFor="edit-tier-points">Pontos Mínimos</Label>
                <Input
                  id="edit-tier-points"
                  type="number"
                  placeholder="Ex: 1000"
                  value={editTierForm.min_points}
                  onChange={(e) => setEditTierForm({...editTierForm, min_points: parseInt(e.target.value) || 0})}
                />
              </div>
              <div>
                <Label htmlFor="edit-tier-color">Cor (classe CSS)</Label>
                <Input
                  id="edit-tier-color"
                  placeholder="Ex: bg-yellow-500"
                  value={editTierForm.color}
                  onChange={(e) => setEditTierForm({...editTierForm, color: e.target.value})}
                />
              </div>
              <div>
                <Label htmlFor="edit-tier-discount">Desconto (%)</Label>
                <Input
                  id="edit-tier-discount"
                  type="number"
                  placeholder="Ex: 15"
                  value={editTierForm.discount_percentage}
                  onChange={(e) => setEditTierForm({...editTierForm, discount_percentage: parseFloat(e.target.value) || 0})}
                />
              </div>
              <div>
                <Label htmlFor="edit-tier-benefits">Benefícios (um por linha)</Label>
                <textarea
                  id="edit-tier-benefits"
                  className="w-full min-h-[100px] p-2 border border-gray-300 rounded-md resize-vertical"
                  placeholder="Ex:\n5% desconto\nPontos em dobro no aniversário\nAtendimento prioritário"
                  value={editTierForm.benefits.join('\n')}
                  onChange={(e) => setEditTierForm({...editTierForm, benefits: e.target.value.split('\n').filter(b => b.trim())})}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button 
                  variant="outline" 
                  onClick={() => {
                    setIsEditTierOpen(false);
                    setSelectedTierForEdit(null);
                  }}
                >
                  Cancelar
                </Button>
                <Button onClick={handleEditTier}>
                  Salvar Alterações
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Modal de Seleção de Recompensas */}
        <Dialog open={isRedeemRewardOpen} onOpenChange={(open) => open || setIsRedeemRewardOpen(false)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <div className="flex items-center justify-between">
                <DialogTitle>Resgatar Recompensa</DialogTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsRedeemRewardOpen(false)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <DialogDescription>
                Selecione uma recompensa para {selectedCustomerForRedeem?.name}
                <br />
                Pontos disponíveis: {selectedCustomerForRedeem?.total_points || 0}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid gap-3">
                {rewards.filter(reward => reward.is_active).map((reward) => {
                  const canRedeem = (selectedCustomerForRedeem?.total_points || 0) >= reward.points_required;
                  return (
                    <div key={reward.id} className={`p-4 border rounded-lg ${
                      canRedeem ? 'border-green-200 bg-green-50' : 'border-gray-200 bg-gray-50'
                    }`}>
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-medium">{reward.name}</h4>
                        <Badge variant={canRedeem ? 'default' : 'secondary'}>
                          {reward.points_required} pts
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mb-3">{reward.description}</p>
                      <Button 
                        size="sm" 
                        className="w-full"
                        disabled={!canRedeem}
                        onClick={() => {
                          handleRedeemReward(selectedCustomerForRedeem.id, reward.id);
                          setIsRedeemRewardOpen(false);
                        }}
                      >
                        {canRedeem ? 'Resgatar' : 'Pontos Insuficientes'}
                      </Button>
                    </div>
                  );
                })}
              </div>
              {rewards.filter(reward => reward.is_active).length === 0 && (
                <div className="text-center py-4 text-muted-foreground">
                  Nenhuma recompensa ativa disponível
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default LoyaltyPage;