-- Create app_role enum
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Create user_roles table
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL DEFAULT 'user',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Profile policies
CREATE POLICY "Users can view own profile"
ON public.profiles FOR SELECT
USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
ON public.profiles FOR UPDATE
USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
ON public.profiles FOR INSERT
WITH CHECK (auth.uid() = id);

-- User roles policies (only admins can manage roles)
CREATE POLICY "Users can view own roles"
ON public.user_roles FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all roles"
ON public.user_roles FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

-- Trigger to auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data ->> 'full_name');
  
  -- Auto-assign 'user' role to new signups
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user');
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Drop existing permissive RLS policies on lembur_posko
DROP POLICY IF EXISTS "Anyone can delete lembur records" ON public.lembur_posko;
DROP POLICY IF EXISTS "Anyone can insert lembur records" ON public.lembur_posko;
DROP POLICY IF EXISTS "Anyone can update lembur records" ON public.lembur_posko;
DROP POLICY IF EXISTS "Anyone can view lembur records" ON public.lembur_posko;

-- Create secure RLS policies for lembur_posko (authenticated users only)
CREATE POLICY "Authenticated users can view lembur records"
ON public.lembur_posko FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can insert lembur records"
ON public.lembur_posko FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated users can update lembur records"
ON public.lembur_posko FOR UPDATE
TO authenticated
USING (true);

CREATE POLICY "Admins can delete lembur records"
ON public.lembur_posko FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Secure storage bucket
UPDATE storage.buckets SET public = false WHERE id = 'posko-photos';

-- Drop existing permissive storage policies
DROP POLICY IF EXISTS "Anyone can view posko photos" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can upload posko photos" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can delete posko photos" ON storage.objects;

-- Create secure storage policies
CREATE POLICY "Authenticated users can view posko photos"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'posko-photos');

CREATE POLICY "Authenticated users can upload posko photos"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'posko-photos');

CREATE POLICY "Admins can delete posko photos"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'posko-photos' AND public.has_role(auth.uid(), 'admin'));