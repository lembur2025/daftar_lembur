import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, Clock, Upload, X, Loader2, Clipboard } from "lucide-react";
import { format, parse, isValid } from "date-fns";
import { id } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface LemburFormProps {
  onSuccess: () => void;
}

const LemburForm = ({ onSuccess }: LemburFormProps) => {
  const [nama, setNama] = useState("");
  const [tanggal, setTanggal] = useState<Date>();
  const [tanggalInput, setTanggalInput] = useState("");
  const [mulaiPosko, setMulaiPosko] = useState("");
  const [akhirPosko, setAkhirPosko] = useState("");
  const [perihal, setPerihal] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoPreview, setPhotoPreview] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleDateInputChange = (value: string) => {
    // Allow only numbers and slashes
    const cleaned = value.replace(/[^\d/]/g, '');
    
    // Auto-add slashes as user types
    let formatted = cleaned;
    if (cleaned.length >= 2 && !cleaned.includes('/')) {
      formatted = cleaned.slice(0, 2) + '/' + cleaned.slice(2);
    }
    if (cleaned.replace(/\//g, '').length >= 4 && formatted.split('/').length < 3) {
      const parts = formatted.split('/');
      if (parts.length === 2 && parts[1].length >= 2) {
        formatted = parts[0] + '/' + parts[1].slice(0, 2) + '/' + parts[1].slice(2);
      }
    }
    
    // Limit to DD/MM/YYYY format (10 chars max)
    if (formatted.length <= 10) {
      setTanggalInput(formatted);
    }
    
    // Parse date if complete
    if (formatted.length === 10) {
      const parsed = parse(formatted, 'dd/MM/yyyy', new Date());
      if (isValid(parsed)) {
        setTanggal(parsed);
      }
    }
  };

  const handleCalendarSelect = (date: Date | undefined) => {
    setTanggal(date);
    if (date) {
      setTanggalInput(format(date, 'dd/MM/yyyy'));
    }
  };

  const calculateTotalJam = () => {
    if (!mulaiPosko || !akhirPosko) return 0;
    
    const [startHour, startMin] = mulaiPosko.split(":").map(Number);
    const [endHour, endMin] = akhirPosko.split(":").map(Number);
    
    let totalMinutes = (endHour * 60 + endMin) - (startHour * 60 + startMin);
    if (totalMinutes < 0) totalMinutes += 24 * 60;
    
    return Math.round((totalMinutes / 60) * 100) / 100;
  };

  const addPhotos = useCallback((files: File[]) => {
    if (files.length + photos.length > 5) {
      toast.error("Maksimal 5 foto yang dapat diupload");
      return;
    }
    
    setPhotos(prev => [...prev, ...files]);
    
    files.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(prev => [...prev, reader.result as string]);
      };
      reader.readAsDataURL(file);
    });
  }, [photos.length]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    addPhotos(files);
  };

  const handlePaste = useCallback(async (e: ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    const imageFiles: File[] = [];
    
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          imageFiles.push(file);
        }
      }
    }

    if (imageFiles.length > 0) {
      e.preventDefault();
      addPhotos(imageFiles);
      toast.success(`${imageFiles.length} foto berhasil di-paste`);
    }
  }, [addPhotos]);

  // Listen for paste events
  useEffect(() => {
    document.addEventListener('paste', handlePaste);
    return () => {
      document.removeEventListener('paste', handlePaste);
    };
  }, [handlePaste]);

  const removePhoto = (index: number) => {
    setPhotos(photos.filter((_, i) => i !== index));
    setPhotoPreview(photoPreview.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!nama || !tanggal || !mulaiPosko || !akhirPosko || !perihal) {
      toast.error("Harap lengkapi semua field yang wajib diisi");
      return;
    }

    setIsSubmitting(true);

    try {
      // Upload photos to storage
      const photoUrls: string[] = [];
      
      for (const photo of photos) {
        const fileName = `${Date.now()}-${photo.name}`;
        const { data, error: uploadError } = await supabase.storage
          .from('posko-photos')
          .upload(fileName, photo);
        
        if (uploadError) throw uploadError;
        
        const { data: { publicUrl } } = supabase.storage
          .from('posko-photos')
          .getPublicUrl(data.path);
        
        photoUrls.push(publicUrl);
      }

      // Insert record
      const { error } = await supabase
        .from('lembur_posko')
        .insert({
          nama,
          tanggal_posko: format(tanggal, 'yyyy-MM-dd'),
          mulai_posko: mulaiPosko,
          akhir_posko: akhirPosko,
          total_jam: calculateTotalJam(),
          perihal,
          foto_urls: photoUrls,
        });

      if (error) throw error;

      toast.success("Data lembur berhasil disimpan!");
      
      // Reset form
      setNama("");
      setTanggal(undefined);
      setTanggalInput("");
      setMulaiPosko("");
      setAkhirPosko("");
      setPerihal("");
      setPhotos([]);
      setPhotoPreview([]);
      
      onSuccess();
    } catch (error) {
      console.error("Error submitting form:", error);
      toast.error("Gagal menyimpan data. Silakan coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Nama */}
      <div className="space-y-2">
        <Label htmlFor="nama" className="text-sm font-semibold text-foreground">
          Nama <span className="text-destructive">*</span>
        </Label>
        <Input
          id="nama"
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          placeholder="Masukkan nama lengkap"
          className="h-12 bg-background border-input focus:border-primary transition-colors"
        />
      </div>

      {/* Tanggal Posko */}
      <div className="space-y-2">
        <Label className="text-sm font-semibold text-foreground">
          Tanggal Posko <span className="text-destructive">*</span>
        </Label>
        <div className="flex gap-3">
          <Input
            type="text"
            value={tanggalInput}
            placeholder="DD/MM/YYYY"
            onChange={(e) => handleDateInputChange(e.target.value)}
            className="h-12 flex-1 bg-background border-input font-mono"
            maxLength={10}
          />
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className="h-12 w-12 p-0 border-input hover:bg-secondary hover:border-primary transition-colors"
              >
                <CalendarIcon className="h-5 w-5 text-primary" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0 pointer-events-auto" align="end">
              <Calendar
                mode="single"
                selected={tanggal}
                onSelect={handleCalendarSelect}
                initialFocus
                locale={id}
                className="pointer-events-auto"
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {/* Waktu Posko */}
      <div className="space-y-3">
        <div className="bg-secondary/50 border border-primary/20 rounded-lg px-4 py-2.5 flex items-center gap-2">
          <Clock className="h-4 w-4 text-primary" />
          <p className="text-sm text-secondary-foreground">
            <span className="font-semibold">Petunjuk:</span> Gunakan format <span className="font-bold text-primary">PUKUL</span> (contoh: 19:00), bukan JAM
          </p>
        </div>
        
        <div className="grid grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="mulai" className="text-sm font-semibold text-foreground">
              Mulai Posko <span className="text-destructive">*</span>
            </Label>
            <div className="relative">
              <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="mulai"
                type="time"
                value={mulaiPosko}
                onChange={(e) => setMulaiPosko(e.target.value)}
                className="h-12 pl-10 bg-background border-input"
              />
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="akhir" className="text-sm font-semibold text-foreground">
              Akhir Posko <span className="text-destructive">*</span>
            </Label>
            <div className="relative">
              <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="akhir"
                type="time"
                value={akhirPosko}
                onChange={(e) => setAkhirPosko(e.target.value)}
                className="h-12 pl-10 bg-background border-input"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-sm font-semibold text-foreground">Total Jam</Label>
            <div className="h-12 px-4 flex items-center justify-center rounded-lg bg-secondary text-secondary-foreground font-bold text-lg">
              {calculateTotalJam()} jam
            </div>
          </div>
        </div>
      </div>

      {/* Upload Foto */}
      <div className="space-y-2">
        <Label className="text-sm font-semibold text-foreground">
          Upload Foto Posko (Maks. 5 foto)
        </Label>
        <div className="border-2 border-dashed border-input rounded-lg p-6 hover:border-primary transition-colors bg-muted/30">
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={handlePhotoChange}
            className="hidden"
            id="photo-upload"
          />
          <label
            htmlFor="photo-upload"
            className="flex flex-col items-center cursor-pointer"
          >
            <Upload className="h-10 w-10 text-muted-foreground mb-2" />
            <span className="text-sm text-muted-foreground">
              Klik untuk upload atau drag & drop foto
            </span>
          </label>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground bg-secondary/50 rounded-lg px-3 py-2">
          <Clipboard className="h-4 w-4" />
          <span>Tip: Tekan <kbd className="px-1.5 py-0.5 bg-background rounded border text-foreground font-mono">Ctrl+V</kbd> untuk paste foto dari clipboard</span>
        </div>
        {photoPreview.length > 0 && (
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 mt-4">
            {photoPreview.map((preview, index) => (
              <div key={index} className="relative group aspect-square">
                <img
                  src={preview}
                  alt={`Preview ${index + 1}`}
                  className="w-full h-full object-cover rounded-lg shadow-card"
                />
                <button
                  type="button"
                  onClick={() => removePhoto(index)}
                  className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Perihal */}
      <div className="space-y-2">
        <Label htmlFor="perihal" className="text-sm font-semibold text-foreground">
          Perihal <span className="text-destructive">*</span>
        </Label>
        <Textarea
          id="perihal"
          value={perihal}
          onChange={(e) => setPerihal(e.target.value)}
          placeholder="Jelaskan kegiatan posko yang dilakukan..."
          rows={4}
          className="bg-background border-input resize-none focus:border-primary transition-colors"
        />
      </div>

      {/* Submit Button */}
      <Button
        type="submit"
        disabled={isSubmitting}
        className="w-full h-14 text-lg font-semibold gradient-primary text-primary-foreground hover:opacity-90 transition-opacity shadow-elevated"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            Menyimpan...
          </>
        ) : (
          "Simpan Data Lembur"
        )}
      </Button>
    </form>
  );
};

export default LemburForm;
