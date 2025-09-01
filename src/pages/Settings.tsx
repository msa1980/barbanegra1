import { useState, useEffect } from "react";
import { Trash2, Edit, Plus, Clock, Users, Package, User, Mail, Phone, Briefcase, Upload, Image, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from '@/hooks/use-toast';
import { usePaymentMethods } from '@/contexts/PaymentMethodsContext';
import { supabase } from "@/integrations/supabase/client";
import { uploadImage, validateImageFile, createPreviewUrl, revokePreviewUrl } from '@/lib/imageUpload';
import DashboardLayout from "@/components/DashboardLayout";
import { formatDateOnlyBR } from "@/lib/dateUtils";
import { translateDay } from "@/lib/dayTranslation";
import { useAuth } from "@/contexts/AuthContext";
import ProtectedButton from "@/components/ProtectedButton";
import MonthlyFeeSettings from "@/components/MonthlyFeeSettings";

interface Product {
  id: string;
  name: string;
  description?: string;
  category?: string;
  brand?: string;
  stock_quantity: number;
  min_stock_level: number;
  cost?: number;
  price: number;
  supplier?: string;
  barcode?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface PaymentMethod {
  id: string;
  name: string;
  active: boolean;
}

interface SalonConfig {
  name: string;
  address: string;
  phone: string;
  email: string;
  logoUrl: string;
  welcomeImageUrl: string;
  openingHours: {
    [key: string]: { open: string; close: string; closed: boolean };
  };
  allowOnlineBooking: boolean;
  requireConfirmation: boolean;
  cancelationPolicy: string;
  loyaltyPointsPerReal: number;
  lowStockAlert: boolean;
  lowStockThreshold: number;
}

interface Employee {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  position?: string;
  specialties: string[];
  hire_date?: string;
  schedule: {
    [key: string]: { open: string; close: string; closed: boolean };
  };
  is_active: boolean;
  created_at: string;
}

const Settings = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const { paymentMethods, setPaymentMethods } = usePaymentMethods();
  
  // Converter formato do contexto para o formato esperado pelo Settings
  const settingsPaymentMethods = paymentMethods.map((method, index) => ({
    id: (index + 1).toString(),
    name: method.label,
    active: method.active
  }));
  const [salonConfig, setSalonConfig] = useState<SalonConfig>({
    name: 'Salão de Beleza',
    address: '',
    phone: '',
    email: '',
    logoUrl: '',
    welcomeImageUrl: '',
    openingHours: {
      segunda: { open: '09:00', close: '18:00', closed: false },
      terca: { open: '09:00', close: '18:00', closed: false },
      quarta: { open: '09:00', close: '18:00', closed: false },
      quinta: { open: '09:00', close: '18:00', closed: false },
      sexta: { open: '09:00', close: '18:00', closed: false },
      sabado: { open: '09:00', close: '16:00', closed: false },
      domingo: { open: '09:00', close: '16:00', closed: true }
    },
    allowOnlineBooking: true,
    requireConfirmation: false,
    cancelationPolicy: 'Cancelamentos até 2 horas antes do agendamento.',
    loyaltyPointsPerReal: 1,
    lowStockAlert: true,
    lowStockThreshold: 10
  });

  const [isProductDialogOpen, setIsProductDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productsLoading, setProductsLoading] = useState(false);
  const [isBookingHoursDialogOpen, setIsBookingHoursDialogOpen] = useState(false);
  const [bookingHours, setBookingHours] = useState({
    segunda: { open: '09:00', close: '18:00', closed: false },
    terca: { open: '09:00', close: '18:00', closed: false },
    quarta: { open: '09:00', close: '18:00', closed: false },
    quinta: { open: '09:00', close: '18:00', closed: false },
    sexta: { open: '09:00', close: '18:00', closed: false },
    sabado: { open: '09:00', close: '16:00', closed: false },
    domingo: { open: '09:00', close: '16:00', closed: true }
  });
  const [productFormData, setProductFormData] = useState({
    name: '',
    description: '',
    category: '',
    brand: '',
    stock_quantity: 0,
    min_stock_level: 0,
    cost: 0,
    price: 0,
    supplier: '',
    barcode: ''
  });

  // Estados para funcionários
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isEmployeeDialogOpen, setIsEmployeeDialogOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  
  // Estados para upload de imagens
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [welcomeImageFile, setWelcomeImageFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string>('');
  const [welcomeImagePreview, setWelcomeImagePreview] = useState<string>('');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingWelcomeImage, setUploadingWelcomeImage] = useState(false);
  const [employeeFormData, setEmployeeFormData] = useState({
    name: "",
    email: "",
    phone: "",
    position: "",
    specialties: "",
    hire_date: "",
    schedule: {
      segunda: { open: '09:00', close: '18:00', closed: false },
      terca: { open: '09:00', close: '18:00', closed: false },
      quarta: { open: '09:00', close: '18:00', closed: false },
      quinta: { open: '09:00', close: '18:00', closed: false },
      sexta: { open: '09:00', close: '18:00', closed: false },
      sabado: { open: '09:00', close: '16:00', closed: false },
      domingo: { open: '09:00', close: '16:00', closed: true }
    }
  });
  const [employeesLoading, setEmployeesLoading] = useState(false);

  // Estado para alteração de senha
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const { toast } = useToast();
  const { user } = useAuth();

  useEffect(() => {
    fetchProducts();
    fetchSalonConfig();
    fetchEmployees();
  }, []);

  const handleGeneralSettingsSave = async () => {
    try {
      const { error } = await supabase
        .from('salon_config')
        .upsert({
          name: salonConfig.name,
          address: salonConfig.address,
          phone: salonConfig.phone,
          email: salonConfig.email,
          logo_url: salonConfig.logoUrl,
          welcome_image_url: salonConfig.welcomeImageUrl,
          opening_hours: salonConfig.openingHours
        });

      if (error) throw error;

      toast({
        title: "Configurações gerais salvas",
        description: "As configurações gerais foram atualizadas com sucesso.",
      });
    } catch (error) {
      console.error('Erro ao salvar configurações gerais:', error);
      toast({
        title: "Erro",
        description: "Não foi possível salvar as configurações gerais.",
        variant: "destructive"
      });
    }
  };

  const handlePasswordChange = async () => {
    try {
      // Validações
      if (passwordForm.newPassword !== passwordForm.confirmPassword) {
        toast({
          title: "Erro",
          description: "A nova senha e a confirmação não coincidem.",
          variant: "destructive"
        });
        return;
      }

      if (passwordForm.newPassword.length < 6) {
        toast({
          title: "Erro",
          description: "A nova senha deve ter pelo menos 6 caracteres.",
          variant: "destructive"
        });
        return;
      }

      if (!user?.email) {
        toast({
          title: "Erro",
          description: "Usuário não encontrado.",
          variant: "destructive"
        });
        return;
      }

      // Verificar senha atual
      const { data: currentEmployee, error: fetchError } = await supabase
        .from('employees')
        .select('*')
        .eq('email', user.email)
        .eq('password', passwordForm.currentPassword)
        .single();

      if (fetchError || !currentEmployee) {
        toast({
          title: "Erro",
          description: "Senha atual incorreta.",
          variant: "destructive"
        });
        return;
      }

      // Atualizar senha
      const { error: updateError } = await supabase
        .from('employees')
        .update({ password: passwordForm.newPassword })
        .eq('email', user.email);

      if (updateError) {
        throw updateError;
      }

      // Limpar formulário
      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });

      toast({
        title: "Senha alterada",
        description: "Sua senha foi alterada com sucesso.",
      });
    } catch (error) {
      console.error('Erro ao alterar senha:', error);
      toast({
        title: "Erro",
        description: "Não foi possível alterar a senha. Tente novamente.",
        variant: "destructive"
      });
    }
  };

  const handleBookingHourChange = (day: string, field: 'open' | 'close' | 'closed', value: string | boolean) => {
    setBookingHours(prev => ({
      ...prev,
      [day]: {
        ...prev[day],
        [field]: value
      }
    }));
  };

  const handleOpeningHoursSave = async () => {
    // Validar se pelo menos um horário foi selecionado para cada dia não fechado
    const daysWithoutSelection = [];
    
    Object.entries(salonConfig.openingHours).forEach(([day, hours]) => {
      if (!hours.closed && (!hours.selectedTimes || hours.selectedTimes.length === 0)) {
        const dayNames: { [key: string]: string } = {
          segunda: 'Segunda-feira',
          terca: 'Terça-feira',
          quarta: 'Quarta-feira',
          quinta: 'Quinta-feira',
          sexta: 'Sexta-feira',
          sabado: 'Sábado',
          domingo: 'Domingo'
        };
        daysWithoutSelection.push(dayNames[day] || day);
      }
    });
    
    if (daysWithoutSelection.length > 0) {
      toast({
        title: "Seleção de horários obrigatória",
        description: `Por favor, selecione pelo menos um horário para: ${daysWithoutSelection.join(', ')}.`,
        variant: "destructive"
      });
      return; // Impede o salvamento e mantém o diálogo aberto
    }
    
    try {
      const { error } = await supabase
        .from('salon_config')
        .upsert({
          name: salonConfig.name,
          address: salonConfig.address,
          phone: salonConfig.phone,
          email: salonConfig.email,
          logo_url: salonConfig.logoUrl,
          welcome_image_url: salonConfig.welcomeImageUrl,
          opening_hours: salonConfig.openingHours,
          allow_online_booking: salonConfig.allowOnlineBooking,
          require_confirmation: salonConfig.requireConfirmation,
          cancelation_policy: salonConfig.cancelationPolicy,
          loyalty_points_rate: salonConfig.loyaltyPointsPerReal,
          low_stock_alert: salonConfig.lowStockAlert,
          low_stock_threshold: salonConfig.lowStockThreshold
        });

      if (error) throw error;

      toast({
        title: "Horários de funcionamento salvos",
        description: "Os horários de funcionamento foram atualizados com sucesso.",
      });
    } catch (error) {
      console.error('Erro ao salvar horários de funcionamento:', error);
      toast({
        title: "Erro",
        description: "Não foi possível salvar os horários de funcionamento.",
        variant: "destructive"
      });
    }
  };

  const handleConfigureBookingHours = () => {
    // Inicializar com os horários atuais do salão
    setBookingHours(salonConfig.openingHours);
    setIsBookingHoursDialogOpen(true);
  };

  const handleSaveBookingHours = async () => {
    try {
      const updatedOpeningHours = {
        ...salonConfig.openingHours,
        booking_hours: bookingHours,
        booking_hours_last_updated: new Date().toISOString(),
        booking_hours_configured: true
      };

      const { error } = await supabase
        .from('salon_config')
        .upsert({
          opening_hours: updatedOpeningHours
        });

      if (error) throw error;

      setSalonConfig(prev => ({
        ...prev,
        openingHours: updatedOpeningHours
      }));

      setIsBookingHoursDialogOpen(false);
      
      toast({
        title: "Horários de agendamento configurados",
        description: "Os horários específicos para agendamento foram configurados com sucesso.",
      });
    } catch (error) {
      console.error('Erro ao configurar horários de agendamento:', error);
      toast({
        title: "Erro",
        description: "Não foi possível configurar os horários de agendamento.",
        variant: "destructive"
      });
    }
  };

  const handleBookingSettingsSave = async () => {
    toast({
      title: "Configurações de agendamento salvas",
      description: "As configurações de agendamento foram atualizadas com sucesso.",
    });
  };

  const handlePaymentMethodsSave = () => {
    toast({
      title: "Métodos de pagamento salvos",
      description: "Os métodos de pagamento foram atualizados com sucesso.",
    });
  };

  const handleLoyaltySettingsSave = () => {
    toast({
      title: "Configurações de fidelidade salvas",
      description: "As configurações de fidelidade foram atualizadas com sucesso.",
    });
  };

  const handleStockSettingsSave = () => {
    toast({
      title: "Configurações de estoque salvas",
      description: "As configurações de estoque foram atualizadas com sucesso.",
    });
  };

  // Função para carregar configurações do salão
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
          name: data.name || 'Salão Beleza & Estilo',
          address: data.address || 'Rua das Flores, 123 - Centro',
          phone: data.phone || '(11) 99999-9999',
          email: data.email || 'contato@salao.com',
          logoUrl: data.logo_url || '',
          welcomeImageUrl: data.welcome_image_url || '',
          openingHours: data.opening_hours || {
            segunda: { open: '09:00', close: '18:00', closed: false },
            terca: { open: '09:00', close: '18:00', closed: false },
            quarta: { open: '09:00', close: '18:00', closed: false },
            quinta: { open: '09:00', close: '18:00', closed: false },
            sexta: { open: '09:00', close: '18:00', closed: false },
            sabado: { open: '09:00', close: '16:00', closed: false },
            domingo: { open: '09:00', close: '16:00', closed: true }
          },
          allowOnlineBooking: data.allow_online_booking ?? true,
          requireConfirmation: data.require_confirmation ?? false,
          cancelationPolicy: data.cancelation_policy || 'Cancelamentos até 2 horas antes do agendamento.',
          loyaltyPointsPerReal: data.loyalty_points_rate || 1,
          lowStockAlert: data.low_stock_alert ?? true,
          lowStockThreshold: data.low_stock_threshold || 10
        });
      } else {
        // Configuração padrão se não houver dados
        setSalonConfig({
          name: 'Salão Beleza & Estilo',
          address: 'Rua das Flores, 123 - Centro',
          phone: '(11) 99999-9999',
          email: 'contato@salao.com',
          logoUrl: '',
          welcomeImageUrl: '',
          openingHours: {
            segunda: { open: '09:00', close: '18:00', closed: false },
            terca: { open: '09:00', close: '18:00', closed: false },
            quarta: { open: '09:00', close: '18:00', closed: false },
            quinta: { open: '09:00', close: '18:00', closed: false },
            sexta: { open: '09:00', close: '18:00', closed: false },
            sabado: { open: '09:00', close: '16:00', closed: false },
            domingo: { open: '09:00', close: '16:00', closed: true }
          },
          allowOnlineBooking: true,
          requireConfirmation: false,
          cancelationPolicy: 'Cancelamentos até 2 horas antes do agendamento.',
          loyaltyPointsPerReal: 1,
          lowStockAlert: true,
          lowStockThreshold: 10
        });
      }
    } catch (error) {
      console.error('Erro ao carregar configurações do salão:', error);
    }
  };

  // Funções para upload de imagens
  const handleLogoFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const validation = validateImageFile(file);
    if (!validation.valid) {
      toast({
        title: "Erro",
        description: validation.error,
        variant: "destructive"
      });
      return;
    }

    setLogoFile(file);
    const previewUrl = createPreviewUrl(file);
    setLogoPreview(previewUrl);
  };

  const handleWelcomeImageFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const validation = validateImageFile(file);
    if (!validation.valid) {
      toast({
        title: "Erro",
        description: validation.error,
        variant: "destructive"
      });
      return;
    }

    setWelcomeImageFile(file);
    const previewUrl = createPreviewUrl(file);
    setWelcomeImagePreview(previewUrl);
  };

  const handleLogoUpload = async () => {
    if (!logoFile) return;

    setUploadingLogo(true);
    try {
      const result = await uploadImage(logoFile, 'logos');
      
      if (result.success && result.url) {
        setSalonConfig(prev => ({ ...prev, logoUrl: result.url! }));
        setLogoFile(null);
        if (logoPreview) {
          revokePreviewUrl(logoPreview);
          setLogoPreview('');
        }
        toast({
          title: "Sucesso",
          description: "Logo enviado com sucesso!"
        });
      } else {
        toast({
          title: "Erro",
          description: result.error || "Erro ao enviar logo",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Erro no upload do logo:', error);
      toast({
        title: "Erro",
        description: "Erro inesperado ao enviar logo",
        variant: "destructive"
      });
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleWelcomeImageUpload = async () => {
    if (!welcomeImageFile) return;

    setUploadingWelcomeImage(true);
    try {
      const result = await uploadImage(welcomeImageFile, 'welcome-images');
      
      if (result.success && result.url) {
        setSalonConfig(prev => ({ ...prev, welcomeImageUrl: result.url! }));
        setWelcomeImageFile(null);
        if (welcomeImagePreview) {
          revokePreviewUrl(welcomeImagePreview);
          setWelcomeImagePreview('');
        }
        toast({
          title: "Sucesso",
          description: "Imagem de boas-vindas enviada com sucesso!"
        });
      } else {
        toast({
          title: "Erro",
          description: result.error || "Erro ao enviar imagem",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Erro no upload da imagem de boas-vindas:', error);
      toast({
        title: "Erro",
        description: "Erro inesperado ao enviar imagem",
        variant: "destructive"
      });
    } finally {
      setUploadingWelcomeImage(false);
    }
  };

  // Funções para gerenciar produtos
  const fetchProducts = async () => {
    setProductsLoading(true);
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('is_active', true)
        .order('name');

      if (error) {
        console.error('Erro ao carregar produtos:', error);
        toast({
          title: "Erro",
          description: "Não foi possível carregar os produtos.",
          variant: "destructive",
        });
        setProducts([]);
        return;
      }

      setProducts(data || []);
    } catch (error) {
      console.error('Erro ao carregar produtos:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar os produtos.",
        variant: "destructive",
      });
      setProducts([]);
    } finally {
      setProductsLoading(false);
    }
  };

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    console.log('handleProductSubmit iniciado', { productFormData, editingProduct });
    
    if (!productFormData.name.trim()) {
      toast({
        title: "Erro",
        description: "Nome do produto é obrigatório.",
        variant: "destructive",
      });
      return;
    }

    try {
      // Corrigindo nomes das colunas conforme estrutura real do banco
      const productData = {
        name: productFormData.name.trim(),
        description: productFormData.description.trim() || null,
        category: productFormData.category.trim() || null,
        brand: productFormData.brand.trim() || null,
        stock_quantity: productFormData.stock_quantity || 0,
        min_stock_level: productFormData.min_stock_level || 5,
        price: productFormData.price || 0,
        cost: productFormData.cost || null,
        supplier: productFormData.supplier.trim() || null,
        barcode: productFormData.barcode.trim() || null,
        is_active: true
      };
      
      console.log('ProductData sendo enviado (sem purchase_price):', productData);

      if (editingProduct) {
        const { error } = await supabase
          .from('products')
          .update(productData)
          .eq('id', editingProduct.id);

        if (error) {
          console.error('Erro ao atualizar produto:', error);
          toast({
            title: "Erro",
            description: "Não foi possível atualizar o produto.",
            variant: "destructive",
          });
          return;
        }

        toast({
          title: "Sucesso",
          description: "Produto atualizado com sucesso!",
        });
      } else {
        console.log('Tentando inserir produto no banco...', productData);
        const { data, error } = await supabase
          .from('products')
          .insert([productData])
          .select();

        console.log('Resultado da inserção:', { data, error });

        if (error) {
          console.error('Erro ao criar produto:', error);
          toast({
            title: "Erro",
            description: `Não foi possível cadastrar o produto: ${error.message}`,
            variant: "destructive",
          });
          return;
        }

        console.log('Produto cadastrado com sucesso!');
        toast({
          title: "Sucesso",
          description: "Produto cadastrado com sucesso!",
        });
      }

      setIsProductDialogOpen(false);
      setEditingProduct(null);
      resetProductForm();
      fetchProducts();
    } catch (error) {
      console.error('Error saving product:', error);
      toast({
        title: "Erro",
        description: "Não foi possível salvar o produto.",
        variant: "destructive",
      });
    }
  };

  const handleProductEdit = (product: Product) => {
    setEditingProduct(product);
    setProductFormData({
      name: product.name || '',
      description: product.description || '',
      category: product.category || '',
      brand: product.brand || '',
      stock_quantity: product.stock_quantity || 0,
      min_stock_level: product.min_stock_level || 0,
      cost: product.cost || 0,
      price: product.price || 0,
      supplier: product.supplier || '',
      barcode: product.barcode || ''
    });
    setIsProductDialogOpen(true);
  };

  const handleProductDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este produto?')) return;
    
    try {
      const { error } = await supabase
        .from('products')
        .update({ is_active: false })
        .eq('id', id);

      if (error) {
        console.error('Erro ao excluir produto:', error);
        toast({
          title: "Erro",
          description: "Não foi possível excluir o produto.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Sucesso",
        description: "Produto excluído com sucesso!",
      });
      fetchProducts();
    } catch (error) {
      console.error('Error deleting product:', error);
      toast({
        title: "Erro",
        description: "Não foi possível excluir o produto.",
        variant: "destructive",
      });
    }
  };

  const resetProductForm = () => {
    setProductFormData({
      name: '',
      description: '',
      category: '',
      brand: '',
      stock_quantity: 0,
      min_stock_level: 0,
      cost: 0,
      price: 0,
      supplier: '',
      barcode: ''
    });
    setEditingProduct(null);
  };

  // Funções para gerenciar funcionários
  const fetchEmployees = async () => {
    setEmployeesLoading(true);
    try {
      const { data, error } = await supabase
        .from('employees')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setEmployees(data || []);
    } catch (error) {
      console.error('Error fetching employees:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar os funcionários.",
        variant: "destructive",
      });
    } finally {
      setEmployeesLoading(false);
    }
  };

  const handleSaveEmployeeSchedule = async () => {
    // Validar se pelo menos um horário foi selecionado para cada dia não fechado
    const daysWithoutSelection = [];
    
    Object.entries(employeeFormData.schedule).forEach(([day, hours]) => {
      if (!hours.closed && (!hours.selectedTimes || hours.selectedTimes.length === 0)) {
        const dayNames: { [key: string]: string } = {
          segunda: 'Segunda-feira',
          terca: 'Terça-feira',
          quarta: 'Quarta-feira',
          quinta: 'Quinta-feira',
          sexta: 'Sexta-feira',
          sabado: 'Sábado',
          domingo: 'Domingo'
        };
        daysWithoutSelection.push(dayNames[day] || day);
      }
    });
    
    if (daysWithoutSelection.length > 0) {
      toast({
        title: "Seleção de horários obrigatória",
        description: `Por favor, selecione pelo menos um horário para: ${daysWithoutSelection.join(', ')}.`,
        variant: "destructive"
      });
      return;
    }

    try {
      if (editingEmployee) {
        const { error } = await supabase
          .from('employees')
          .update({ schedule: employeeFormData.schedule })
          .eq('id', editingEmployee.id);
        
        if (error) throw error;
        
        toast({
          title: "Sucesso",
          description: "Horários do funcionário salvos com sucesso!",
        });
        
        fetchEmployees();
      }
    } catch (error) {
      console.error('Error saving employee schedule:', error);
      toast({
        title: "Erro",
        description: "Não foi possível salvar os horários.",
        variant: "destructive",
      });
    }
  };

  const handleEmployeeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const employeeData = {
        name: employeeFormData.name,
        email: employeeFormData.email || null,
        phone: employeeFormData.phone || null,
        position: employeeFormData.position || null,
        specialties: employeeFormData.specialties ? employeeFormData.specialties.split(',').map(s => s.trim()) : [],
        hire_date: employeeFormData.hire_date || null,
        schedule: employeeFormData.schedule,
        is_active: true
      };

      if (editingEmployee) {
        const { error } = await supabase
          .from('employees')
          .update(employeeData)
          .eq('id', editingEmployee.id);
        
        if (error) throw error;
        
        toast({
          title: "Sucesso",
          description: "Funcionário atualizado com sucesso!",
        });
      } else {
        const { error } = await supabase
          .from('employees')
          .insert([employeeData]);
        
        if (error) throw error;
        
        toast({
          title: "Sucesso",
          description: "Funcionário cadastrado com sucesso!",
        });
      }
      
      setIsEmployeeDialogOpen(false);
      setEditingEmployee(null);
      resetEmployeeForm();
      fetchEmployees();
    } catch (error) {
      console.error('Error saving employee:', error);
      toast({
        title: "Erro",
        description: "Não foi possível salvar o funcionário.",
        variant: "destructive",
      });
    }
  };

  const handleEmployeeEdit = (employee: Employee) => {
    console.log('handleEmployeeEdit called with:', employee);
    try {
      setEditingEmployee(employee);
      setEmployeeFormData({
        name: employee.name || "",
        email: employee.email || "",
        phone: employee.phone || "",
        position: employee.position || "",
        specialties: Array.isArray(employee.specialties) ? employee.specialties.join(', ') : "",
        hire_date: employee.hire_date || "",
        schedule: employee.schedule || {
          segunda: { open: '09:00', close: '18:00', closed: false },
          terca: { open: '09:00', close: '18:00', closed: false },
          quarta: { open: '09:00', close: '18:00', closed: false },
          quinta: { open: '09:00', close: '18:00', closed: false },
          sexta: { open: '09:00', close: '18:00', closed: false },
          sabado: { open: '09:00', close: '16:00', closed: false },
          domingo: { open: '09:00', close: '16:00', closed: true }
        }
      });
      console.log('Setting isEmployeeDialogOpen to true');
      setIsEmployeeDialogOpen(true);
    } catch (error) {
      console.error('Error in handleEmployeeEdit:', error);
      toast({
        title: "Erro",
        description: "Erro ao editar funcionário. Verifique os dados.",
        variant: "destructive",
      });
    }
  };

  const handleEmployeeDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este funcionário?')) return;
    
    try {
      const { error } = await supabase
        .from('employees')
        .update({ is_active: false })
        .eq('id', id);
      
      if (error) throw error;
      
      toast({
        title: "Sucesso",
        description: "Funcionário excluído com sucesso!",
      });
      
      fetchEmployees();
    } catch (error) {
      console.error('Error deleting employee:', error);
      toast({
        title: "Erro",
        description: "Não foi possível excluir o funcionário.",
        variant: "destructive",
      });
    }
  };

  const resetEmployeeForm = () => {
    setEmployeeFormData({
      name: "",
      email: "",
      phone: "",
      position: "",
      specialties: "",
      hire_date: "",
      schedule: {
        segunda: { open: '09:00', close: '18:00', closed: false },
        terca: { open: '09:00', close: '18:00', closed: false },
        quarta: { open: '09:00', close: '18:00', closed: false },
        quinta: { open: '09:00', close: '18:00', closed: false },
        sexta: { open: '09:00', close: '18:00', closed: false },
        sabado: { open: '09:00', close: '16:00', closed: false },
        domingo: { open: '09:00', close: '16:00', closed: true }
      }
    });
    setEditingEmployee(null);
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(price);
  };

  const getStockStatus = (current: number, min: number) => {
    if (current <= min * 0.3) return { label: 'CRÍTICO', color: 'bg-red-500' };
    if (current <= min * 0.5) return { label: 'BAIXO', color: 'bg-orange-500' };
    if (current <= min) return { label: 'ATENÇÃO', color: 'bg-yellow-500' };
    return { label: 'OK', color: 'bg-green-500' };
  };

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto p-4 sm:p-6">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Configurações</h1>
          <p className="text-sm sm:text-base text-gray-600">Gerencie as configurações do seu salão</p>
        </div>

        <Tabs defaultValue="general" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 h-auto p-1">
            <TabsTrigger value="general" className="text-xs sm:text-sm px-2 py-2">
              Geral
            </TabsTrigger>
            <TabsTrigger value="hours" className="text-xs sm:text-sm px-2 py-2">
              Horários
            </TabsTrigger>
            <TabsTrigger value="booking" className="text-xs sm:text-sm px-2 py-2">
              Agendamento
            </TabsTrigger>
            <TabsTrigger value="payments" className="text-xs sm:text-sm px-2 py-2">
              Pagamentos
            </TabsTrigger>
            <TabsTrigger value="loyalty" className="text-xs sm:text-sm px-2 py-2">
              Fidelidade
            </TabsTrigger>
            <TabsTrigger value="monthly-fee" className="text-xs sm:text-sm px-2 py-2">
              Mensalidade
            </TabsTrigger>
            <TabsTrigger value="stock" className="text-xs sm:text-sm px-2 py-2">
              Estoque
            </TabsTrigger>
          </TabsList>

          {/* Configurações Gerais */}
          <TabsContent value="general">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg sm:text-xl">Informações Gerais</CardTitle>
                <CardDescription>Configure as informações básicas do seu salão</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 sm:space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="salon-name">Nome do Salão</Label>
                    <Input
                      id="salon-name"
                      value={salonConfig.name}
                      onChange={(e) => setSalonConfig(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="Nome do seu salão"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="salon-phone">Telefone</Label>
                    <Input
                      id="salon-phone"
                      value={salonConfig.phone}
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
                        setSalonConfig(prev => ({ ...prev, phone: formattedValue }));
                      }}
                      placeholder="(00) 00000-0000"
                      maxLength={15}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="salon-email">E-mail</Label>
                    <Input
                      id="salon-email"
                      type="email"
                      value={salonConfig.email}
                      onChange={(e) => setSalonConfig(prev => ({ ...prev, email: e.target.value }))}
                      placeholder="contato@salao.com"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="salon-address">Endereço</Label>
                  <Textarea
                    id="salon-address"
                    value={salonConfig.address}
                    onChange={(e) => setSalonConfig(prev => ({ ...prev, address: e.target.value }))}
                    placeholder="Endereço completo do salão"
                    rows={3}
                  />
                </div>
                
                {/* Seção de Imagens */}
                <div className="space-y-4 pt-4 border-t border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                    <Image className="h-5 w-5" />
                    Imagens do Salão
                  </h3>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="salon-logo">Logo do Salão</Label>
                        <p className="text-xs text-gray-500 mb-2">Imagem exibida ao lado do nome do salão</p>
                        
                        {/* Upload de arquivo */}
                        <div className="space-y-2">
                          <input
                            type="file"
                            id="logo-file"
                            accept="image/*"
                            onChange={handleLogoFileSelect}
                            className="hidden"
                          />
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => document.getElementById('logo-file')?.click()}
                              className="flex items-center gap-2"
                            >
                              <Upload className="h-4 w-4" />
                              Selecionar Arquivo
                            </Button>
                            {logoFile && (
                              <Button
                                type="button"
                                onClick={handleLogoUpload}
                                disabled={uploadingLogo}
                                className="flex items-center gap-2"
                              >
                                {uploadingLogo ? 'Enviando...' : 'Enviar'}
                              </Button>
                            )}
                          </div>
                        </div>
                        
                        {/* Preview da imagem selecionada */}
                        {logoPreview && (
                          <div className="mt-2">
                            <p className="text-xs text-gray-500 mb-1">Preview:</p>
                            <img 
                              src={logoPreview} 
                              alt="Preview do Logo" 
                              className="w-16 h-16 object-cover rounded-lg border"
                            />
                          </div>
                        )}
                        
                        {/* URL manual */}
                        <div className="space-y-2">
                          <Label htmlFor="salon-logo">Ou insira URL manualmente:</Label>
                          <Input
                            id="salon-logo"
                            value={salonConfig.logoUrl}
                            onChange={(e) => setSalonConfig(prev => ({ ...prev, logoUrl: e.target.value }))}
                            placeholder="https://exemplo.com/logo.png"
                          />
                        </div>
                        
                        {/* Preview da imagem atual */}
                        {salonConfig.logoUrl && !logoPreview && (
                          <div className="mt-2">
                            <p className="text-xs text-gray-500 mb-1">Imagem atual:</p>
                            <img 
                              src={salonConfig.logoUrl} 
                              alt="Logo atual" 
                              className="w-16 h-16 object-cover rounded-lg border"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="welcome-image">Imagem de Boas-vindas</Label>
                        <p className="text-xs text-gray-500 mb-2">Imagem exibida acima da mensagem de boas-vindas</p>
                        
                        {/* Upload de arquivo */}
                        <div className="space-y-2">
                          <input
                            type="file"
                            id="welcome-image-file"
                            accept="image/*"
                            onChange={handleWelcomeImageFileSelect}
                            className="hidden"
                          />
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => document.getElementById('welcome-image-file')?.click()}
                              className="flex items-center gap-2"
                            >
                              <Upload className="h-4 w-4" />
                              Selecionar Arquivo
                            </Button>
                            {welcomeImageFile && (
                              <Button
                                type="button"
                                onClick={handleWelcomeImageUpload}
                                disabled={uploadingWelcomeImage}
                                className="flex items-center gap-2"
                              >
                                {uploadingWelcomeImage ? 'Enviando...' : 'Enviar'}
                              </Button>
                            )}
                          </div>
                        </div>
                        
                        {/* Preview da imagem selecionada */}
                        {welcomeImagePreview && (
                          <div className="mt-2">
                            <p className="text-xs text-gray-500 mb-1">Preview:</p>
                            <img 
                              src={welcomeImagePreview} 
                              alt="Preview da Imagem de Boas-vindas" 
                              className="w-24 h-16 object-cover rounded-lg border"
                            />
                          </div>
                        )}
                        
                        {/* URL manual */}
                        <div className="space-y-2">
                          <Label htmlFor="welcome-image">Ou insira URL manualmente:</Label>
                          <Input
                            id="welcome-image"
                            value={salonConfig.welcomeImageUrl}
                            onChange={(e) => setSalonConfig(prev => ({ ...prev, welcomeImageUrl: e.target.value }))}
                            placeholder="https://exemplo.com/welcome.png"
                          />
                        </div>
                        
                        {/* Preview da imagem atual */}
                        {salonConfig.welcomeImageUrl && !welcomeImagePreview && (
                          <div className="mt-2">
                            <p className="text-xs text-gray-500 mb-1">Imagem atual:</p>
                            <img 
                              src={salonConfig.welcomeImageUrl} 
                              alt="Imagem de boas-vindas atual" 
                              className="w-24 h-16 object-cover rounded-lg border"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Seção de Horários de Funcionamento */}
                <div className="space-y-4 pt-4 border-t border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                    <Clock className="h-5 w-5" />
                    Horários de Funcionamento
                  </h3>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Object.entries(salonConfig.openingHours).map(([day, hours]) => {
                      return (
                        <div key={day} className="space-y-2 p-3 border rounded-lg">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center">
                                <Label className="font-medium text-blue-600">📅 {translateDay(day)}</Label>
                              </div>
                            <div className="flex items-center space-x-2">
                              <input
                                type="checkbox"
                                id={`${day}-closed`}
                                checked={hours.closed}
                                onChange={(e) => {
                                  setSalonConfig(prev => ({
                                    ...prev,
                                    openingHours: {
                                      ...prev.openingHours,
                                      [day]: {
                                        ...prev.openingHours[day],
                                        closed: e.target.checked
                                      }
                                    }
                                  }));
                                }}
                                className="rounded"
                              />
                              <Label htmlFor={`${day}-closed`} className="text-sm text-gray-600">Fechado</Label>
                            </div>
                          </div>
                          
                          {!hours.closed && (
                            <div className="flex gap-2 items-center">
                              <div className="flex-1">
                                <Label className="text-xs text-gray-500">Abertura</Label>
                                <Input
                                  type="time"
                                  value={hours.open}
                                  onChange={(e) => {
                                    setSalonConfig(prev => ({
                                      ...prev,
                                      openingHours: {
                                        ...prev.openingHours,
                                        [day]: {
                                          ...prev.openingHours[day],
                                          open: e.target.value
                                        }
                                      }
                                    }));
                                  }}
                                  className="w-full"
                                />
                              </div>
                              <div className="flex-1">
                                <Label className="text-xs text-gray-500">Fechamento</Label>
                                <Input
                                  type="time"
                                  value={hours.close}
                                  onChange={(e) => {
                                    setSalonConfig(prev => ({
                                      ...prev,
                                      openingHours: {
                                        ...prev.openingHours,
                                        [day]: {
                                          ...prev.openingHours[day],
                                          close: e.target.value
                                        }
                                      }
                                    }));
                                  }}
                                  className="w-full"
                                />
                              </div>
                            </div>
                          )}
                          
                          {hours.closed && (
                            <div className="text-center py-2">
                              <span className="text-red-500 text-sm">Fechado</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Seção de Segurança */}
                <div className="space-y-4 pt-4 border-t border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                    <User className="h-5 w-5" />
                    Segurança
                  </h3>
                  
                  <Card className="bg-gray-50">
                    <CardHeader>
                      <CardTitle className="text-base">Alterar Senha do Administrador</CardTitle>
                      <CardDescription>Altere a senha de acesso ao painel administrativo</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="current-password">Senha Atual</Label>
                          <Input
                            id="current-password"
                            type="password"
                            value={passwordForm.currentPassword}
                            onChange={(e) => setPasswordForm(prev => ({ ...prev, currentPassword: e.target.value }))}
                            placeholder="Digite sua senha atual"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="new-password">Nova Senha</Label>
                          <Input
                            id="new-password"
                            type="password"
                            value={passwordForm.newPassword}
                            onChange={(e) => setPasswordForm(prev => ({ ...prev, newPassword: e.target.value }))}
                            placeholder="Digite a nova senha"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="confirm-password">Confirmar Nova Senha</Label>
                        <Input
                          id="confirm-password"
                          type="password"
                          value={passwordForm.confirmPassword}
                          onChange={(e) => setPasswordForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
                          placeholder="Confirme a nova senha"
                        />
                      </div>
                      <Button 
                        onClick={handlePasswordChange} 
                        disabled={!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword}
                        className="w-full sm:w-auto"
                      >
                        Alterar Senha
                      </Button>
                    </CardContent>
                  </Card>
                </div>
                
                <Button onClick={handleGeneralSettingsSave} className="w-full sm:w-auto">
                  Salvar Configurações Gerais
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Funcionários e Horários */}
          <TabsContent value="hours">
            <div className="space-y-6">
              {/* Seção de Funcionários */}
              <Card>
                <CardHeader>
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                    <div>
                      <CardTitle className="text-lg sm:text-xl">Funcionários</CardTitle>
                      <CardDescription>Gerencie os funcionários e seus horários individuais</CardDescription>
                    </div>
                    <Dialog open={isEmployeeDialogOpen} onOpenChange={setIsEmployeeDialogOpen}>
                      <DialogTrigger asChild>
                        <Button onClick={resetEmployeeForm} className="w-full sm:w-auto">
                          <Plus className="h-4 w-4 mr-2" />
                          Novo Funcionário
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="w-[95vw] max-w-[600px] mx-auto max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                          <div className="flex items-center justify-between">
                            <div>
                              <DialogTitle>
                                {editingEmployee ? 'Editar Funcionário' : 'Novo Funcionário'}
                              </DialogTitle>
                              <DialogDescription>
                                {editingEmployee ? 'Edite as informações e horários do funcionário.' : 'Adicione um novo funcionário e configure seus horários.'}
                              </DialogDescription>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setIsEmployeeDialogOpen(false)}
                              className="h-8 w-8 p-0"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        </DialogHeader>
                        <form onSubmit={handleEmployeeSubmit}>
                          <div className="grid gap-4 py-4">
                            {/* Informações básicas */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <Label htmlFor="employee-name">Nome *</Label>
                                <Input
                                  id="employee-name"
                                  value={employeeFormData.name}
                                  onChange={(e) => setEmployeeFormData({ ...employeeFormData, name: e.target.value })}
                                  required
                                />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="employee-position">Cargo</Label>
                                <Input
                                  id="employee-position"
                                  value={employeeFormData.position}
                                  onChange={(e) => setEmployeeFormData({ ...employeeFormData, position: e.target.value })}
                                />
                              </div>
                            </div>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <Label htmlFor="employee-email">Email</Label>
                                <Input
                                  id="employee-email"
                                  type="email"
                                  value={employeeFormData.email}
                                  onChange={(e) => setEmployeeFormData({ ...employeeFormData, email: e.target.value })}
                                />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="employee-phone">Telefone</Label>
                                <Input
                                  data-lov-id="src\pages\Settings.tsx:1515:32"
                                  data-lov-name="Input"
                                  id="employee-phone"
                                  value={employeeFormData.phone}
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
                                    setEmployeeFormData({ ...employeeFormData, phone: formattedValue });
                                  }}
                                  placeholder="(00) 00000-0000"
                                  maxLength={15}
                                />
                              </div>
                            </div>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <Label htmlFor="employee-specialties">Especialidades</Label>
                                <Input
                                  id="employee-specialties"
                                  value={employeeFormData.specialties}
                                  onChange={(e) => setEmployeeFormData({ ...employeeFormData, specialties: e.target.value })}
                                  placeholder="Corte, Coloração, Manicure (separado por vírgula)"
                                />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="employee-hire-date">Data de Contratação</Label>
                                <Input
                                  id="employee-hire-date"
                                  type="date"
                                  value={employeeFormData.hire_date}
                                  onChange={(e) => setEmployeeFormData({ ...employeeFormData, hire_date: e.target.value })}
                                />
                              </div>
                            </div>
                            
                            {/* Horários de trabalho */}
                            <div className="space-y-3">
                              <div className="flex justify-between items-center">
                                <Label className="text-base font-medium">Horários de Trabalho</Label>
                                {editingEmployee && (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={handleSaveEmployeeSchedule}
                                    className="text-xs"
                                  >
                                    Salvar Horários
                                  </Button>
                                )}
                              </div>
                              {['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'].map(day => {
                                const hours = employeeFormData.schedule[day] || { open: '09:00', close: '18:00', closed: false };
                                
                                // Gerar horários em intervalos de 30 minutos
                                const generateTimeSlots = () => {
                                  const slots = [];
                                  for (let hour = 0; hour < 24; hour++) {
                                    for (let minute = 0; minute < 60; minute += 30) {
                                      const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
                                      slots.push(timeString);
                                    }
                                  }
                                  return slots;
                                };
                                
                                const timeSlots = generateTimeSlots();
                                
                                return (
                                  <div key={day} className="p-3 border rounded-lg">
                                    <div className="flex items-center space-x-2 mb-3">
                                      <Switch
                                        checked={!hours.closed}
                                        onCheckedChange={(checked) =>
                                          setEmployeeFormData(prev => ({
                                            ...prev,
                                            schedule: {
                              ...prev.schedule,
                              [day]: { ...prev.schedule[day], closed: !checked }
                            }
                                          }))
                                        }
                                      />
                                      <Label className="capitalize text-sm font-medium">
                                        {day === 'segunda' ? 'Segunda' :
                                         day === 'terca' ? 'Terça' :
                                         day === 'quarta' ? 'Quarta' :
                                         day === 'quinta' ? 'Quinta' :
                                         day === 'sexta' ? 'Sexta' :
                                         day === 'sabado' ? 'Sábado' : 'Domingo'}
                                      </Label>
                                    </div>
                                    
                                    {!hours.closed && (
                                      <div className="space-y-3">
                                        <div>
                                          <Label className="text-xs font-medium mb-1 block">Horários Disponíveis (múltiplos)</Label>
                                          <div className="grid grid-cols-4 sm:grid-cols-6 gap-1 max-h-48 overflow-y-auto">
                                            {timeSlots.map(time => {
                                              const selectedTimes = hours.selectedTimes || [];
                                              const isSelected = selectedTimes.includes(time);
                                              
                                              return (
                                                <Button
                                                  key={`emp-time-${time}`}
                                                  type="button"
                                                  variant={isSelected ? "default" : "outline"}
                                                  size="sm"
                                                  className={`text-xs h-7 ${isSelected ? 'bg-blue-600 hover:bg-blue-700' : ''}`}
                                                  onClick={(e) => {
                                                    // Previne comportamentos indesejados
                                                    e.preventDefault();
                                                    e.stopPropagation();
                                                    
                                                    const currentTimes = hours.selectedTimes || [];
                                                    let newTimes;
                                                    
                                                    if (isSelected) {
                                                      // Remove o horário se já estiver selecionado
                                                      newTimes = currentTimes.filter(t => t !== time);
                                                    } else {
                                                      // Adiciona o horário se não estiver selecionado
                                                      newTimes = [...currentTimes, time].sort();
                                                    }
                                                    
                                                    setEmployeeFormData(prev => ({
                                                      ...prev,
                                                      schedule: {
                                                        ...prev.schedule,
                                                        [day]: { 
                                                          ...prev.schedule[day], 
                                                          selectedTimes: newTimes,
                                                          // Manter compatibilidade com sistema antigo
                                                          open: newTimes.length > 0 ? newTimes[0] : prev.schedule[day].open,
                                                          close: newTimes.length > 0 ? newTimes[newTimes.length - 1] : prev.schedule[day].close
                                                        }
                                                      }
                                                    }));
                                                  }}
                                                >
                                                  {time}
                                                </Button>
                                              );
                                            })}
                                          </div>
                                        </div>
                                        
                                        <div className="text-xs text-gray-600 bg-gray-50 p-2 rounded">
                                          {hours.selectedTimes && hours.selectedTimes.length > 0 ? (
                                            <>
                                              <strong>Horários: ({hours.selectedTimes.length})</strong>
                                              <div className="mt-1 flex flex-wrap gap-1">
                                                {hours.selectedTimes.map(time => (
                                                  <span key={time} className="bg-blue-100 text-blue-800 px-1 py-0.5 rounded text-xs">
                                                    {time}
                                                  </span>
                                                ))}
                                              </div>
                                            </>
                                          ) : (
                                            'Nenhum horário selecionado'
                                          )}
                                        </div>
                                      </div>
                                    )}
                                    
                                    {hours.closed && (
                                      <div className="text-center py-2">
                                        <span className="text-red-500 text-sm">Folga</span>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                          <DialogFooter>
                            <Button 
                              type="button" 
                              variant="outline" 
                              onClick={() => setIsEmployeeDialogOpen(false)}
                              className="w-full sm:w-auto"
                            >
                              Cancelar
                            </Button>
                            <Button type="submit" className="w-full sm:w-auto">
                              {editingEmployee ? 'Atualizar' : 'Cadastrar'}
                            </Button>
                          </DialogFooter>
                        </form>
                      </DialogContent>
                    </Dialog>
                  </div>
                </CardHeader>
                <CardContent>
                  {employeesLoading ? (
                    <div className="flex justify-center items-center h-32">
                      <div className="text-gray-500">Carregando funcionários...</div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {employees.map((employee) => (
                        <Card key={employee.id} className="hover:shadow-lg transition-shadow">
                          <CardHeader className="pb-3">
                            <div className="flex justify-between items-start">
                              <div className="flex-1">
                                <CardTitle className="text-lg font-semibold text-gray-900 mb-1">
                                  {employee.name}
                                </CardTitle>
                                {employee.position && (
                                  <p className="text-sm text-gray-600 flex items-center gap-1">
                                    <Briefcase className="w-3 h-3" />
                                    {employee.position}
                                  </p>
                                )}
                              </div>
                              <div className="flex gap-1">
                                <ProtectedButton
                                  requiredPermission="canManageEmployees"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleEmployeeEdit(employee)}
                                  className="h-8 w-8 p-0"
                                  tooltipMessage="Apenas o administrador principal pode editar funcionários"
                                >
                                  <Edit className="h-3 w-3" />
                                </ProtectedButton>
                                <ProtectedButton
                                  requiredPermission="canDeleteData"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleEmployeeDelete(employee.id)}
                                  className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                                  tooltipMessage="Apenas o administrador principal pode deletar funcionários"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </ProtectedButton>
                              </div>
                            </div>
                          </CardHeader>
                          <CardContent className="pt-0">
                            <div className="space-y-2 text-sm">
                              {employee.email && (
                                <div className="flex items-center gap-2 text-gray-600">
                                  <Mail className="w-3 h-3" />
                                  <span className="truncate">{employee.email}</span>
                                </div>
                              )}
                              {employee.phone && (
                                <div className="flex items-center gap-2 text-gray-600">
                                  <Phone className="w-3 h-3" />
                                  <span>{employee.phone}</span>
                                </div>
                              )}
                              {employee.specialties && employee.specialties.length > 0 && (
                                <div className="mt-2">
                                  <div className="flex flex-wrap gap-1">
                                    {employee.specialties.map((specialty, index) => (
                                      <Badge key={index} variant="secondary" className="text-xs">
                                        {specialty}
                                      </Badge>
                                    ))}
                                  </div>
                                </div>
                              )}
                              {employee.hire_date && (
                                <div className="text-xs text-gray-500 mt-2">
                                  Contratado em: {formatDateOnlyBR(employee.hire_date)}
                                </div>
                              )}
                              
                              {/* Horários resumidos */}
                              <div className="mt-3 pt-2 border-t">
                                <div className="text-xs text-gray-500 mb-1">Horários:</div>
                                <div className="text-xs space-y-1">
                                  {Object.entries(employee.schedule || {}).map(([day, hours]) => {
                                    // Verificação de segurança para evitar erro de propriedade undefined
                                    if (!hours || typeof hours !== 'object') {
                                      return null;
                                    }
                                    
                                    const dayName = day === 'segunda' ? 'Seg' :
                                                   day === 'terca' ? 'Ter' :
                                                   day === 'quarta' ? 'Qua' :
                                                   day === 'quinta' ? 'Qui' :
                                                   day === 'sexta' ? 'Sex' :
                                                   day === 'sabado' ? 'Sáb' : 'Dom';
                                    return (
                                      <div key={day} className="flex justify-between">
                                        <span className="font-medium">{dayName}:</span>
                                        <span className={hours.closed ? 'text-red-500' : 'text-green-600'}>
                                          {hours.closed ? 'Folga' : `${hours.open || '09:00'}-${hours.close || '18:00'}`}
                                        </span>
                                      </div>
                                    );
                                  }).filter(Boolean)}
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                  
                  {!employeesLoading && employees.length === 0 && (
                    <div className="text-center py-8">
                      <User className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">Nenhum funcionário cadastrado</h3>
                      <p className="text-gray-500 mb-4">Comece adicionando os funcionários da sua equipe.</p>
                      <Button onClick={() => setIsEmployeeDialogOpen(true)}>
                        <Plus className="h-4 w-4 mr-2" />
                        Adicionar Primeiro Funcionário
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
              
              {/* Horários Gerais do Salão */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg sm:text-xl">Horários Gerais do Salão</CardTitle>
                  <CardDescription>Configure os horários padrão de funcionamento do salão</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado']
                    .filter(day => salonConfig.openingHours[day])
                    .map(day => {
                      const hours = salonConfig.openingHours[day];
                      
                      // Gerar horários em intervalos de 30 minutos
                      const generateTimeSlots = () => {
                        const slots = [];
                        for (let hour = 0; hour < 24; hour++) {
                          for (let minute = 0; minute < 60; minute += 30) {
                            const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
                            slots.push(timeString);
                          }
                        }
                        return slots;
                      };
                      
                      const timeSlots = generateTimeSlots();
                      
                      return (
                        <div key={day} className="p-3 sm:p-4 border rounded-lg">
                          <div className="flex items-center space-x-2 mb-4">
                            <Switch
                              checked={!hours.closed}
                              onCheckedChange={(checked) =>
                                setSalonConfig(prev => ({
                                  ...prev,
                                  openingHours: {
                                    ...prev.openingHours,
                                    [day]: { ...prev.openingHours[day], closed: !checked }
                                  }
                                }))
                              }
                            />
                            <Label className="capitalize text-sm sm:text-base font-medium">
                              {day === 'segunda' ? 'Segunda' :
                               day === 'terca' ? 'Terça' :
                               day === 'quarta' ? 'Quarta' :
                               day === 'quinta' ? 'Quinta' :
                               day === 'sexta' ? 'Sexta' :
                               day === 'sabado' ? 'Sábado' : 'Domingo'}
                            </Label>
                          </div>
                          
                          {!hours.closed && (
                            <div className="space-y-3">
                              <div>
                                <Label className="text-sm font-medium mb-2 block">Horários Disponíveis (selecione múltiplos)</Label>
                                <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-2 max-h-64 overflow-y-auto">
                                  {timeSlots.map(time => {
                                    const selectedTimes = hours.selectedTimes || [];
                                    const isSelected = selectedTimes.includes(time);
                                    
                                    return (
                                      <Button
                                        key={`time-${time}`}
                                        type="button"
                                        variant={isSelected ? "default" : "outline"}
                                        size="sm"
                                        className={`text-xs h-8 ${isSelected ? 'bg-blue-600 hover:bg-blue-700' : ''}`}
                                        onClick={(e) => {
                                          // Previne comportamentos indesejados
                                          e.preventDefault();
                                          e.stopPropagation();
                                          
                                          const currentTimes = hours.selectedTimes || [];
                                          let newTimes;
                                          
                                          if (isSelected) {
                                            // Remove o horário se já estiver selecionado
                                            newTimes = currentTimes.filter(t => t !== time);
                                          } else {
                                            // Adiciona o horário se não estiver selecionado
                                            newTimes = [...currentTimes, time].sort();
                                          }
                                          
                                          setSalonConfig(prev => ({
                                            ...prev,
                                            openingHours: {
                                              ...prev.openingHours,
                                              [day]: { 
                                                ...prev.openingHours[day], 
                                                selectedTimes: newTimes,
                                                // Manter compatibilidade com sistema antigo
                                                open: newTimes.length > 0 ? newTimes[0] : prev.openingHours[day].open,
                                                close: newTimes.length > 0 ? newTimes[newTimes.length - 1] : prev.openingHours[day].close
                                              }
                                            }
                                          }));
                                        }}
                                      >
                                        {time}
                                      </Button>
                                    );
                                  })}
                                </div>
                              </div>
                              
                              <div className="text-sm text-gray-600 bg-gray-50 p-2 rounded">
                                {hours.selectedTimes && hours.selectedTimes.length > 0 ? (
                                  <>
                                    <strong>Horários selecionados ({hours.selectedTimes.length}):</strong>
                                    <div className="mt-1 flex flex-wrap gap-1">
                                      {hours.selectedTimes.map(time => (
                                        <span key={time} className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs">
                                          {time}
                                        </span>
                                      ))}
                                    </div>
                                  </>
                                ) : (
                                  'Nenhum horário selecionado'
                                )}
                              </div>
                            </div>
                          )}
                          
                          {hours.closed && (
                            <div className="text-center py-4">
                              <span className="text-red-500 text-sm">Fechado</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Button onClick={handleOpeningHoursSave} className="w-full sm:w-auto">
                      Salvar Horários do Salão
                    </Button>
                    <Button 
                      onClick={handleConfigureBookingHours} 
                      variant="outline" 
                      className="w-full sm:w-auto"
                    >
                      Configurar Horários de Agendamento
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Configurações de Agendamento */}
          <TabsContent value="booking">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg sm:text-xl">Configurações de Agendamento</CardTitle>
                <CardDescription>Configure como os agendamentos funcionam no seu salão</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 sm:space-y-6">
                <div className="flex items-center justify-between p-3 sm:p-4 border rounded-lg">
                  <div>
                    <h4 className="font-medium text-sm sm:text-base">Permitir Agendamento Online</h4>
                    <p className="text-xs sm:text-sm text-gray-600">Clientes podem agendar diretamente pelo site</p>
                  </div>
                  <Switch
                    checked={salonConfig.allowOnlineBooking}
                    onCheckedChange={(checked) =>
                      setSalonConfig(prev => ({ ...prev, allowOnlineBooking: checked }))
                    }
                  />
                </div>
                <div className="flex items-center justify-between p-3 sm:p-4 border rounded-lg">
                  <div>
                    <h4 className="font-medium text-sm sm:text-base">Requer Confirmação</h4>
                    <p className="text-xs sm:text-sm text-gray-600">Agendamentos precisam ser confirmados manualmente</p>
                  </div>
                  <Switch
                    checked={salonConfig.requireConfirmation}
                    onCheckedChange={(checked) =>
                      setSalonConfig(prev => ({ ...prev, requireConfirmation: checked }))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cancelation-policy">Política de Cancelamento</Label>
                  <Textarea
                    id="cancelation-policy"
                    value={salonConfig.cancelationPolicy}
                    onChange={(e) => setSalonConfig(prev => ({ ...prev, cancelationPolicy: e.target.value }))}
                    placeholder="Descreva a política de cancelamento..."
                    rows={3}
                  />
                </div>
                <Button onClick={handleBookingSettingsSave} className="w-full sm:w-auto">
                  Salvar Configurações de Agendamento
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Métodos de Pagamento */}
          <TabsContent value="payments">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg sm:text-xl">Métodos de Pagamento</CardTitle>
                <CardDescription>Configure quais métodos de pagamento seu salão aceita</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {settingsPaymentMethods.map((method, index) => (
                  <div key={method.id} className="flex items-center justify-between p-3 sm:p-4 border rounded-lg">
                    <div className="flex items-center space-x-3">
                      <span className="font-medium text-sm sm:text-base">{method.name}</span>
                    </div>
                    <Switch
                      checked={method.active}
                      onCheckedChange={(checked) =>
                        setPaymentMethods(prev =>
                          prev.map((pm, pmIndex) => pmIndex === index ? { ...pm, active: checked } : pm)
                        )
                      }
                    />
                  </div>
                ))}
                <Button onClick={handlePaymentMethodsSave} className="w-full sm:w-auto">
                  Salvar Métodos de Pagamento
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Programa de Fidelidade */}
          <TabsContent value="loyalty">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg sm:text-xl">Programa de Fidelidade</CardTitle>
                <CardDescription>Configure o programa de pontos e recompensas</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 sm:space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="loyalty-points">Pontos por Real Gasto</Label>
                  <Input
                    id="loyalty-points"
                    type="number"
                    min="0"
                    step="0.1"
                    value={salonConfig.loyaltyPointsPerReal}
                    onChange={(e) => setSalonConfig(prev => ({ ...prev, loyaltyPointsPerReal: parseFloat(e.target.value) || 0 }))}
                  />
                  <p className="text-xs sm:text-sm text-gray-600">
                    Ex: 1 = 1 ponto por real gasto, 0.5 = 1 ponto a cada 2 reais
                  </p>
                </div>
                <Button onClick={handleLoyaltySettingsSave} className="w-full sm:w-auto">
                  Salvar Configurações de Fidelidade
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Gestão de Estoque */}
          <TabsContent value="stock">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
                    <div>
                      <CardTitle className="text-lg sm:text-xl">Gestão de Estoque</CardTitle>
                      <CardDescription>Gerencie produtos e controle de estoque</CardDescription>
                    </div>
                    <Dialog open={isProductDialogOpen} onOpenChange={setIsProductDialogOpen}>
                      <DialogTrigger asChild>
                        <Button onClick={resetProductForm} className="w-full sm:w-auto">
                          <Plus className="h-4 w-4 mr-2" />
                          Novo Produto
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="w-[95vw] max-w-[500px] max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                          <div className="flex items-center justify-between">
                            <div>
                              <DialogTitle>
                                {editingProduct ? 'Editar Produto' : 'Novo Produto'}
                              </DialogTitle>
                              <DialogDescription>
                                {editingProduct ? 'Edite as informações do produto.' : 'Adicione um novo produto ao estoque.'}
                              </DialogDescription>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setIsProductDialogOpen(false)}
                              className="h-8 w-8 p-0"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        </DialogHeader>
                        <form onSubmit={handleProductSubmit}>
                          <div className="grid gap-4 py-4">
                            <div className="space-y-2">
                              <Label htmlFor="product-name">Nome *</Label>
                              <Input
                                id="product-name"
                                value={productFormData.name}
                                onChange={(e) => setProductFormData(prev => ({ ...prev, name: e.target.value }))}
                                required
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <Label htmlFor="product-category">Categoria</Label>
                                <Input
                                  id="product-category"
                                  value={productFormData.category}
                                  onChange={(e) => setProductFormData(prev => ({ ...prev, category: e.target.value }))}
                                  placeholder="Ex: Cabelo, Unha"
                                />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="product-brand">Marca</Label>
                                <Input
                                  id="product-brand"
                                  value={productFormData.brand}
                                  onChange={(e) => setProductFormData(prev => ({ ...prev, brand: e.target.value }))}
                                />
                              </div>
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="product-description">Descrição</Label>
                              <Textarea
                                id="product-description"
                                value={productFormData.description}
                                onChange={(e) => setProductFormData(prev => ({ ...prev, description: e.target.value }))}
                                rows={2}
                              />
                            </div>
                            <div className="grid grid-cols-3 gap-4">
                              <div className="space-y-2">
                                <Label htmlFor="current-stock">Estoque Atual</Label>
                                <Input
                                  id="stock-quantity"
                                  type="number"
                                  min="0"
                                  value={productFormData.stock_quantity}
                                  onChange={(e) => setProductFormData(prev => ({ ...prev, stock_quantity: parseInt(e.target.value) || 0 }))}
                                />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="min-stock">Estoque Mín.</Label>
                                <Input
                                  id="min-stock-level"
                                  type="number"
                                  min="0"
                                  value={productFormData.min_stock_level}
                                  onChange={(e) => setProductFormData(prev => ({ ...prev, min_stock_level: parseInt(e.target.value) || 0 }))}
                                />
                              </div>

                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <Label htmlFor="cost-price">Preço de Custo (R$)</Label>
                                <Input
                                  id="cost"
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={productFormData.cost}
                                  onChange={(e) => setProductFormData(prev => ({ ...prev, cost: parseFloat(e.target.value) || 0 }))}
                                />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="sale-price">Preço de Venda (R$)</Label>
                                <Input
                                  id="price"
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={productFormData.price}
                                  onChange={(e) => setProductFormData(prev => ({ ...prev, price: parseFloat(e.target.value) || 0 }))}
                                />
                              </div>
                            </div>
                          </div>
                          <DialogFooter>
                            <Button 
                              type="button" 
                              variant="outline" 
                              onClick={() => setIsProductDialogOpen(false)}
                              className="w-full sm:w-auto"
                            >
                              Cancelar
                            </Button>
                            <Button type="submit" className="w-full sm:w-auto">
                              {editingProduct ? 'Atualizar' : 'Cadastrar'}
                            </Button>
                          </DialogFooter>
                        </form>
                      </DialogContent>
                    </Dialog>
                  </div>
                </CardHeader>
                <CardContent>
                  {/* Configurações de Alerta de Estoque */}
                  <div className="mb-6 p-4 border rounded-lg">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h4 className="font-medium">Alertas de Estoque Baixo</h4>
                        <p className="text-sm text-gray-600">Receba notificações quando produtos estiverem com estoque baixo</p>
                      </div>
                      <Switch
                        checked={salonConfig.lowStockAlert}
                        onCheckedChange={(checked) =>
                          setSalonConfig(prev => ({ ...prev, lowStockAlert: checked }))
                        }
                      />
                    </div>
                    {salonConfig.lowStockAlert && (
                      <div className="space-y-2">
                        <Label htmlFor="stock-threshold">Limite de Estoque Baixo</Label>
                        <Input
                          id="stock-threshold"
                          type="number"
                          min="1"
                          value={salonConfig.lowStockThreshold}
                          onChange={(e) => setSalonConfig(prev => ({ ...prev, lowStockThreshold: parseInt(e.target.value) || 10 }))}
                          className="w-32"
                        />
                        <p className="text-xs text-gray-600">
                          Produtos com estoque igual ou menor que este valor aparecerão nos alertas
                        </p>
                      </div>
                    )}
                    <Button onClick={handleStockSettingsSave} className="mt-4 w-full sm:w-auto">
                      Salvar Configurações de Estoque
                    </Button>
                  </div>

                  {/* Lista de Produtos */}
                  {productsLoading ? (
                    <div className="text-center py-8 text-gray-500">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                      <p>Carregando produtos...</p>
                    </div>
                  ) : products.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <Package className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">Nenhum produto cadastrado</h3>
                      <p className="text-gray-500 mb-4">Comece adicionando produtos ao seu estoque.</p>
                      <Button onClick={() => setIsProductDialogOpen(true)}>
                        <Plus className="h-4 w-4 mr-2" />
                        Adicionar Primeiro Produto
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {products.map((product) => {
                        const stockStatus = getStockStatus(product.stock_quantity, product.min_stock_level);
                        return (
                          <div key={product.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-3 mb-2">
                                <h4 className="font-medium text-gray-900 truncate">{product.name}</h4>
                                <Badge variant="outline" className={`${stockStatus.color} text-white border-0 text-xs`}>
                                  {stockStatus.label}
                                </Badge>
                              </div>
                              <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
                                <span>Estoque: {product.stock_quantity}</span>
                                <span>Mín: {product.min_stock_level}</span>
                                {product.price && (
                                  <span>Preço: {formatPrice(product.price)}</span>
                                )}
                                {product.category && (
                                  <span>Categoria: {product.category}</span>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center space-x-2 ml-4">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleProductEdit(product)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleProductDelete(product.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Configurações de Mensalidade */}
          <TabsContent value="monthly-fee">
            <MonthlyFeeSettings />
          </TabsContent>
        </Tabs>
      </div>

      {/* Modal de Configuração de Horários de Agendamento */}
      <Dialog open={isBookingHoursDialogOpen} onOpenChange={() => {}}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle>Configurar Horários de Agendamento</DialogTitle>
                <DialogDescription>
                  Configure os horários específicos para agendamentos online. Estes horários podem ser diferentes dos horários de funcionamento do salão.
                </DialogDescription>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsBookingHoursDialogOpen(false)}
                className="h-8 w-8 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </DialogHeader>
          
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {Object.entries(bookingHours).map(([day, hours]) => {
              const dayNames: { [key: string]: string } = {
                segunda: 'Segunda-feira',
                terca: 'Terça-feira',
                quarta: 'Quarta-feira',
                quinta: 'Quinta-feira',
                sexta: 'Sexta-feira',
                sabado: 'Sábado',
                domingo: 'Domingo'
              };
              
              return (
                <div key={day} className="flex items-center space-x-4 p-3 border rounded-lg">
                  <div className="w-32">
                    <Label className="font-medium text-blue-600">📅 {dayNames[day]}</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Switch
                      checked={!hours.closed}
                      onCheckedChange={(checked) => handleBookingHourChange(day, 'closed', !checked)}
                    />
                    <Label className="text-sm">{hours.closed ? 'Fechado' : 'Aberto'}</Label>
                  </div>
                  
                  {!hours.closed && (
                    <div className="flex items-center space-x-2">
                      <div>
                        <Label className="text-xs text-gray-500">Abertura</Label>
                        <Input
                          type="time"
                          value={hours.open}
                          onChange={(e) => handleBookingHourChange(day, 'open', e.target.value)}
                          className="w-24"
                        />
                      </div>
                      <div>
                        <Label className="text-xs text-gray-500">Fechamento</Label>
                        <Input
                          type="time"
                          value={hours.close}
                          onChange={(e) => handleBookingHourChange(day, 'close', e.target.value)}
                          className="w-24"
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setIsBookingHoursDialogOpen(false)}
              className="w-full sm:w-auto"
            >
              Cancelar
            </Button>
            <Button 
              onClick={handleSaveBookingHours}
              className="w-full sm:w-auto"
            >
              Salvar Horários
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default Settings;