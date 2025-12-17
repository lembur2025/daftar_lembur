-- Create table for overtime records
CREATE TABLE public.lembur_posko (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  nama TEXT NOT NULL,
  tanggal_posko DATE NOT NULL,
  mulai_posko TIME NOT NULL,
  akhir_posko TIME NOT NULL,
  total_jam NUMERIC(5,2) NOT NULL,
  perihal TEXT NOT NULL,
  foto_urls TEXT[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.lembur_posko ENABLE ROW LEVEL SECURITY;

-- Create policy for public read access (for this government application)
CREATE POLICY "Anyone can view lembur records" 
ON public.lembur_posko 
FOR SELECT 
USING (true);

-- Create policy for public insert (simplified for this use case)
CREATE POLICY "Anyone can insert lembur records" 
ON public.lembur_posko 
FOR INSERT 
WITH CHECK (true);

-- Create policy for public update
CREATE POLICY "Anyone can update lembur records" 
ON public.lembur_posko 
FOR UPDATE 
USING (true);

-- Create policy for public delete
CREATE POLICY "Anyone can delete lembur records" 
ON public.lembur_posko 
FOR DELETE 
USING (true);

-- Create storage bucket for photos
INSERT INTO storage.buckets (id, name, public) VALUES ('posko-photos', 'posko-photos', true);

-- Storage policies for photos
CREATE POLICY "Anyone can view posko photos" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'posko-photos');

CREATE POLICY "Anyone can upload posko photos" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'posko-photos');

CREATE POLICY "Anyone can delete posko photos" 
ON storage.objects 
FOR DELETE 
USING (bucket_id = 'posko-photos');

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
NEW.updated_at = now();
RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_lembur_posko_updated_at
BEFORE UPDATE ON public.lembur_posko
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();