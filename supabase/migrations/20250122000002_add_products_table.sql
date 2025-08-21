-- Create products table for inventory management
CREATE TABLE public.products (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    category TEXT,
    brand TEXT,
    unit TEXT NOT NULL DEFAULT 'unidades',
    current_stock INTEGER NOT NULL DEFAULT 0,
    min_stock INTEGER NOT NULL DEFAULT 0,
    max_stock INTEGER,
    cost_price DECIMAL(10,2),
    sale_price DECIMAL(10,2),
    supplier TEXT,
    barcode TEXT,
    active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

-- Create policy for authenticated users
CREATE POLICY "Allow all operations for authenticated users" ON public.products FOR ALL USING (auth.role() = 'authenticated');

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Insert some sample products
INSERT INTO public.products (name, description, category, unit, current_stock, min_stock, cost_price, sale_price) VALUES
('Base Coat', 'Base para esmalte', 'Unhas', 'unidades', 3, 10, 8.50, 15.00),
('Cera Depilatória', 'Cera para depilação corporal', 'Depilação', 'unidades', 5, 15, 12.00, 25.00),
('Shampoo Profissional', 'Shampoo para cabelos oleosos', 'Cabelo', 'unidades', 2, 8, 18.00, 35.00),
('Condicionador', 'Condicionador hidratante', 'Cabelo', 'unidades', 1, 6, 15.00, 28.00),
('Esmalte Vermelho', 'Esmalte cor vermelha', 'Unhas', 'unidades', 8, 5, 6.00, 12.00),
('Creme Hidratante', 'Creme para hidratação facial', 'Estética', 'unidades', 4, 10, 22.00, 45.00);