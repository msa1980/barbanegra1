// Script para restaurar o banco de dados completo
// Execute com: node restore_database.js

import { createClient } from '@supabase/supabase-js';

// Configurações do Supabase
const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://hfrlcolvnqhombilvulh.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhmcmxjb2x2bnFob21iaWx2dWxoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTU3OTI0MjcsImV4cCI6MjA3MTM2ODQyN30.R-n2HRUMh51_AxAtFPKGQ9DiIjpEcIp8wLQw-1wmW8g';

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Configurações do Supabase não encontradas!');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function restoreDatabase() {
  console.log('🚀 Iniciando restauração completa do banco de dados...');
  
  try {
    // 1. Criar tabelas principais
    console.log('📋 Criando tabelas principais...');
    
    const createTablesSQL = `
      -- Tabela de configuração do salão
      CREATE TABLE IF NOT EXISTS salon_config (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        salon_name VARCHAR(255) NOT NULL DEFAULT 'Meu Salão',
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
      );
      
      -- Tabela de funcionários
      CREATE TABLE IF NOT EXISTS employees (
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
      );
      
      -- Tabela de clientes
      CREATE TABLE IF NOT EXISTS customers (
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
      );
      
      -- Tabela de serviços
      CREATE TABLE IF NOT EXISTS services (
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
      );
      
      -- Tabela de níveis de fidelidade
      CREATE TABLE IF NOT EXISTS loyalty_tiers (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(100) NOT NULL,
        min_points INTEGER NOT NULL,
        max_points INTEGER,
        discount_percentage DECIMAL(5,2) DEFAULT 0.00,
        benefits TEXT[],
        color VARCHAR(7) DEFAULT '#6B7280',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
      
      -- Tabela de clientes no programa de fidelidade
      CREATE TABLE IF NOT EXISTS loyalty_customers (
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
      );
      
      -- Tabela de recompensas
      CREATE TABLE IF NOT EXISTS rewards (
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
      );
    `;
    
    await supabase.rpc('exec_sql', { sql_query: createTablesSQL });
    console.log('✅ Tabelas criadas com sucesso!');
    
    // 2. Inserir dados iniciais
    console.log('📊 Inserindo dados iniciais...');
    
    // Configuração do salão
    const { error: configError } = await supabase
      .from('salon_config')
      .upsert({
        salon_name: 'Beauti Manage',
        address: 'Rua das Flores, 123 - Centro',
        phone: '(11) 99999-9999',
        email: 'contato@beautimanage.com'
      });
    
    if (configError && !configError.message.includes('duplicate')) {
      console.error('Erro ao inserir configuração:', configError);
    }
    
    // Níveis de fidelidade
    const loyaltyTiers = [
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
    ];
    
    for (const tier of loyaltyTiers) {
      const { error } = await supabase
        .from('loyalty_tiers')
        .upsert(tier, { onConflict: 'name' });
      
      if (error && !error.message.includes('duplicate')) {
        console.error(`Erro ao inserir tier ${tier.name}:`, error);
      }
    }
    
    // Recompensas
    const rewards = [
      {
        name: 'Desconto 10%',
        description: 'Desconto de 10% em qualquer serviço',
        points_required: 100,
        reward_type: 'desconto',
        reward_value: 10.00
      },
      {
        name: 'Desconto 20%',
        description: 'Desconto de 20% em qualquer serviço',
        points_required: 200,
        reward_type: 'desconto',
        reward_value: 20.00
      },
      {
        name: 'Manicure Grátis',
        description: 'Uma sessão de manicure gratuita',
        points_required: 150,
        reward_type: 'servico_gratis',
        reward_value: 25.00,
        max_redemptions: 50
      },
      {
        name: 'Hidratação Grátis',
        description: 'Uma sessão de hidratação capilar gratuita',
        points_required: 300,
        reward_type: 'servico_gratis',
        reward_value: 60.00,
        max_redemptions: 30
      },
      {
        name: 'Upgrade para Corte Premium',
        description: 'Upgrade gratuito para corte premium',
        points_required: 250,
        reward_type: 'upgrade',
        reward_value: 30.00,
        max_redemptions: 20
      },
      {
        name: 'Kit de Produtos Capilares',
        description: 'Kit com shampoo e condicionador',
        points_required: 400,
        reward_type: 'produto_gratis',
        reward_value: 95.00,
        max_redemptions: 15
      },
      {
        name: 'Desconto 30%',
        description: 'Desconto de 30% em qualquer serviço (apenas Ouro/Platina)',
        points_required: 500,
        reward_type: 'desconto',
        reward_value: 30.00
      },
      {
        name: 'Limpeza de Pele Grátis',
        description: 'Uma sessão de limpeza de pele gratuita',
        points_required: 450,
        reward_type: 'servico_gratis',
        reward_value: 80.00,
        max_redemptions: 25
      }
    ];
    
    for (const reward of rewards) {
      const { error } = await supabase
        .from('rewards')
        .upsert(reward, { onConflict: 'name' });
      
      if (error && !error.message.includes('duplicate')) {
        console.error(`Erro ao inserir recompensa ${reward.name}:`, error);
      }
    }
    
    // Clientes de exemplo
    const customers = [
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
      },
      {
        name: 'Pedro Alves',
        email: 'pedro@email.com',
        phone: '(11) 94444-4444',
        birth_date: '1988-05-30',
        total_spent: 280.00,
        total_visits: 4,
        last_visit: '2024-01-12'
      },
      {
        name: 'Carla Souza',
        email: 'carla@email.com',
        phone: '(11) 95555-5555',
        birth_date: '1995-09-14',
        total_spent: 520.00,
        total_visits: 9,
        last_visit: '2024-01-16'
      },
      {
        name: 'Lucas Ferreira',
        email: 'lucas@email.com',
        phone: '(11) 96666-6666',
        birth_date: '1990-12-03',
        total_spent: 180.00,
        total_visits: 3,
        last_visit: '2024-01-08'
      },
      {
        name: 'Mariana Santos',
        email: 'mariana@email.com',
        phone: '(11) 97777-7777',
        birth_date: '1987-04-25',
        total_spent: 750.00,
        total_visits: 15,
        last_visit: '2024-01-20'
      },
      {
        name: 'Rafael Costa',
        email: 'rafael@email.com',
        phone: '(11) 98888-8888',
        birth_date: '1983-08-17',
        total_spent: 390.00,
        total_visits: 6,
        last_visit: '2024-01-14'
      }
    ];
    
    for (const customer of customers) {
      const { error } = await supabase
        .from('customers')
        .upsert(customer, { onConflict: 'email' });
      
      if (error && !error.message.includes('duplicate')) {
        console.error(`Erro ao inserir cliente ${customer.name}:`, error);
      }
    }
    
    // Adicionar clientes ao programa de fidelidade
    console.log('🎯 Adicionando clientes ao programa de fidelidade...');
    
    const { data: allCustomers } = await supabase
      .from('customers')
      .select('id, total_spent');
    
    const { data: tiers } = await supabase
      .from('loyalty_tiers')
      .select('id, name, min_points, max_points');
    
    if (allCustomers && tiers) {
      for (const customer of allCustomers) {
        const points = Math.floor(customer.total_spent);
        const redeemedPoints = customer.total_spent > 500 ? Math.floor(customer.total_spent * 0.1) : 0;
        
        let tierId = tiers.find(t => t.name === 'Bronze')?.id;
        
        if (customer.total_spent >= 2000) {
          tierId = tiers.find(t => t.name === 'Platina')?.id;
        } else if (customer.total_spent >= 1000) {
          tierId = tiers.find(t => t.name === 'Ouro')?.id;
        } else if (customer.total_spent >= 500) {
          tierId = tiers.find(t => t.name === 'Prata')?.id;
        }
        
        const { error } = await supabase
          .from('loyalty_customers')
          .upsert({
            customer_id: customer.id,
            total_points: points,
            redeemed_points: redeemedPoints,
            tier_id: tierId
          }, { onConflict: 'customer_id' });
        
        if (error && !error.message.includes('duplicate')) {
          console.error(`Erro ao adicionar cliente ${customer.id} ao programa:`, error);
        }
      }
    }
    
    console.log('🎉 Banco de dados restaurado com sucesso!');
    console.log('📊 Dados inseridos:');
    console.log('   - Configuração do salão');
    console.log('   - 4 níveis de fidelidade');
    console.log('   - 8 recompensas');
    console.log('   - 8 clientes de exemplo');
    console.log('   - Clientes adicionados ao programa de fidelidade');
    
  } catch (error) {
    console.error('❌ Erro durante a restauração:', error);
    process.exit(1);
  }
}

// Executar a restauração
restoreDatabase();