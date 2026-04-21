-- Create custom types
CREATE TYPE user_role AS ENUM ('student', 'vendor');
CREATE TYPE order_status AS ENUM ('pending', 'preparing', 'ready', 'completed', 'cancelled');

-- Create users table extending Supabase auth
CREATE TABLE public.users (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  role user_role DEFAULT 'student',
  full_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create canteens table
CREATE TABLE public.canteens (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  vendor_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  image_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create menu_items table
CREATE TABLE public.menu_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  canteen_id UUID REFERENCES public.canteens(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC(10, 2) NOT NULL,
  image_url TEXT,
  is_available BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create orders table
CREATE TABLE public.orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) ON DELETE SET NULL NOT NULL,
  canteen_id UUID REFERENCES public.canteens(id) ON DELETE SET NULL NOT NULL,
  status order_status DEFAULT 'pending',
  total_amount NUMERIC(10, 2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create order_items table
CREATE TABLE public.order_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE NOT NULL,
  menu_item_id UUID REFERENCES public.menu_items(id) ON DELETE SET NULL NOT NULL,
  quantity INTEGER NOT NULL,
  price_at_time NUMERIC(10, 2) NOT NULL
);

-- Enable RLS
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.canteens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

-- Policies --

-- Users
CREATE POLICY "Users can view their own profile" ON public.users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update their own profile" ON public.users FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Profiles are viewable by authenticated users" ON public.users FOR SELECT USING (auth.role() = 'authenticated');

-- Canteens
CREATE POLICY "Canteens are viewable by everyone" ON public.canteens FOR SELECT USING (true);
CREATE POLICY "Vendors can insert their own canteen" ON public.canteens FOR INSERT WITH CHECK (auth.uid() = vendor_id);
CREATE POLICY "Vendors can update their own canteen" ON public.canteens FOR UPDATE USING (auth.uid() = vendor_id);

-- Menu Items
CREATE POLICY "Menu items are viewable by everyone" ON public.menu_items FOR SELECT USING (true);
CREATE POLICY "Vendors can insert menu items to their canteens" ON public.menu_items FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.canteens c WHERE c.id = canteen_id AND c.vendor_id = auth.uid())
);
CREATE POLICY "Vendors can update menu items in their canteens" ON public.menu_items FOR UPDATE USING (
  EXISTS (SELECT 1 FROM public.canteens c WHERE c.id = canteen_id AND c.vendor_id = auth.uid())
);
CREATE POLICY "Vendors can delete menu items in their canteens" ON public.menu_items FOR DELETE USING (
  EXISTS (SELECT 1 FROM public.canteens c WHERE c.id = canteen_id AND c.vendor_id = auth.uid())
);

-- Orders
CREATE POLICY "Students can view their own orders" ON public.orders FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Vendors can view orders for their canteens" ON public.orders FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.canteens c WHERE c.id = canteen_id AND c.vendor_id = auth.uid())
);
CREATE POLICY "Students can create orders" ON public.orders FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Vendors can update order status" ON public.orders FOR UPDATE USING (
  EXISTS (SELECT 1 FROM public.canteens c WHERE c.id = canteen_id AND c.vendor_id = auth.uid())
);

-- Order Items
CREATE POLICY "Students can view their own order items" ON public.order_items FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.user_id = auth.uid())
);
CREATE POLICY "Vendors can view order items for their canteens" ON public.order_items FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.orders o
    JOIN public.canteens c ON o.canteen_id = c.id
    WHERE o.id = order_id AND c.vendor_id = auth.uid()
  )
);
CREATE POLICY "Students can create order items" ON public.order_items FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.user_id = auth.uid())
);

-- Handle User Creation Trigger
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, full_name, role)
  VALUES (
    new.id, 
    new.raw_user_meta_data->>'full_name', 
    COALESCE(new.raw_user_meta_data->>'role', 'student')::public.user_role
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Enable Realtime
DROP PUBLICATION IF EXISTS supabase_realtime;
CREATE PUBLICATION supabase_realtime FOR TABLE orders, menu_items;

