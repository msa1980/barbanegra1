import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  Home, 
  Calendar, 
  Users, 
  Scissors, 
  CreditCard, 
  Gift, 
  BarChart3, 
  Settings, 
  LogOut,
  User,
  UserCheck
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { usePermissions } from '@/hooks/usePermissions';

interface SidebarProps {
  className?: string;
  onItemClick?: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ className = '', onItemClick }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, signOut, userType } = useAuth();
  const permissions = usePermissions();

  const allMenuItems = [
    { icon: Home, label: 'Dashboard', path: '/dashboard', permission: 'canViewAppointments' },
    { icon: Calendar, label: 'Agendamentos', path: '/appointments', permission: 'canManageAppointments' },
    { icon: Users, label: 'Clientes', path: '/clients', permission: 'canManageCustomers' },
    { icon: Scissors, label: 'Serviços', path: '/services', permission: 'canManageServices' },
    { icon: CreditCard, label: 'Financeiro', path: '/financial', permission: 'canManageFinances' },
    { icon: Gift, label: 'Fidelidade', path: '/loyalty', permission: 'canManageLoyalty' },
    { icon: BarChart3, label: 'Relatórios', path: '/reports', permission: 'canViewReports' },
    { icon: UserCheck, label: 'Funcionários', path: '/employees', permission: 'canManageEmployees' },
    { icon: Settings, label: 'Configurações', path: '/settings', permission: 'canManageSettings' },
  ];

  // Filtrar itens de menu baseado nas permissões do usuário
  const menuItems = allMenuItems.filter(item => {
    return permissions[item.permission as keyof typeof permissions];
  });

  const handleNavigation = (path: string) => {
    navigate(path);
    onItemClick?.(); // Close mobile menu when item is clicked
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div className={`bg-white border-r border-gray-200 h-screen w-64 sm:w-72 lg:w-64 flex flex-col ${className}`}>
      {/* Logo/Header */}
      <div className="p-4 sm:p-6 border-b border-gray-200">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-r from-purple-600 to-pink-600 rounded-lg flex items-center justify-center">
            <Scissors className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-gray-900">SalãoPro</h1>
            <p className="text-xs sm:text-sm text-gray-500">Sistema Profissional</p>
          </div>
        </div>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 px-3 sm:px-4 py-4 sm:py-6 space-y-1 sm:space-y-2">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          
          return (
            <Button
              key={item.path}
              variant="ghost"
              className={`w-full justify-start h-11 sm:h-12 px-3 sm:px-4 text-left text-sm sm:text-base font-medium transition-all duration-200 ${
                isActive 
                  ? 'bg-gradient-to-r from-purple-50 to-pink-50 text-purple-700 border-r-2 border-purple-600' 
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
              onClick={() => handleNavigation(item.path)}
            >
              <Icon className={`h-4 w-4 sm:h-5 sm:w-5 mr-2 sm:mr-3 ${
                isActive ? 'text-purple-600' : 'text-gray-400'
              }`} />
              <span className="truncate">{item.label}</span>
            </Button>
          );
        })}
        
        {/* Indicador de tipo de usuário */}
        {userType && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="px-3 py-2 text-xs text-gray-500 bg-gray-50 rounded-md">
              <span className="font-medium">
                {userType === 'superadmin' ? 'Super Administrador' : 
                 userType === 'admin' ? 'Funcionário' : 'Cliente'}
              </span>
            </div>
          </div>
        )}
      </nav>

      {/* User Profile & Logout */}
      <div className="p-3 sm:p-4 border-t border-gray-200">
        <div className="flex items-center space-x-2 sm:space-x-3 mb-3 sm:mb-4">
          <Avatar className="h-8 w-8 sm:h-10 sm:w-10">
            <AvatarFallback className="bg-gradient-to-r from-purple-600 to-pink-600 text-white">
              <User className="h-4 w-4 sm:h-5 sm:w-5" />
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-xs sm:text-sm font-medium text-gray-900 truncate">
              {user?.email?.split('@')[0] || 'Admin'}
            </p>
            <p className="text-xs text-gray-500 truncate">
              {user?.email || 'admin@salao.com'}
            </p>
            {userType && (
              <p className="text-xs text-purple-600 font-medium">
                {userType === 'superadmin' ? 'Super Admin' : 
                 userType === 'admin' ? 'Funcionário' : 'Cliente'}
              </p>
            )}
          </div>
        </div>
        
        <Button
          variant="ghost"
          className="w-full justify-start h-9 sm:h-10 px-2 sm:px-3 text-sm text-gray-600 hover:bg-red-50 hover:text-red-600 transition-colors"
          onClick={handleSignOut}
        >
          <LogOut className="h-4 w-4 mr-2 sm:mr-3" />
          <span className="truncate">Sair</span>
        </Button>
      </div>
    </div>
  );
};

export default Sidebar;