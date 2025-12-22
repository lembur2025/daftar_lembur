import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Clock, Loader2, Upload, X, Clipboard } from "lucide-react";
import { format, parse, isValid } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface LemburRecord {
  id: string;
  nama: string;
  tanggal_posko: string;
  mulai_posko: string;
  akhir_posko: string;
  total_jam: number;
  perihal: string;
  foto_urls: string[];
  created_at: string;
}

interface EditLemburDialogProps {
  record: LemburRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

const EditLemburDialog = ({ record, open, onOpenChange, onSuccess }: EditLemburDialogProps) => {
  const [nama, setNama] = useState("");
  const [tanggalInput, setTanggalInput] = useState("");
  const [mulaiPosko, setMulaiPosko] = useState("");
  const [akhirPosko, setAkhirPosko] = useState("");
  const [perihal, setPerihal] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [existingPhotos, setExistingPhotos] = useState<string[]>([]);
  const [newPhotos, setNewPhotos] = useState<File[]>([]);
  const [newPhotoPreview, setNewPhotoPreview] = useState<string[]>([]);

  useEffect(() => {
    if (record) {
      setNama(record.nama);
      const date = new Date(record.tanggal_posko);
      setTanggalInput(format(date, 'dd/MM/yyyy'));
      setMulaiPosko(record.mulai_posko.slice(0, 5));
      setAkhirPosko(record.akhir_posko.slice(0, 5));
      setPerihal(record.perihal);
      setExistingPhotos(record.foto_urls || []);
      setNewPhotos([]);
      setNewPhotoPreview([]);
    }
  }, [record]);

  const handleDateInputChange = (value: string) => {
    const cleaned = value.replace(/[^\d/]/g, '');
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
    if (formatted.length <= 10) {
      setTanggalInput(formatted);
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

  const totalPhotos = existingPhotos.length + newPhotos.length;

  const addNewPhotos = useCallback((files: File[]) => {
    if (files.length + totalPhotos > 5) {
      toast.error("Maksimal 5 foto yang dapat diupload");
      return;
    }
    
    setNewPhotos(prev => [...prev, ...files]);
    
    files.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewPhotoPreview(prev => [...prev, reader.result as string]);
      };
      reader.readAsDataURL(file);
    });
  }, [totalPhotos]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    addNewPhotos(files);
  };

  const handlePaste = useCallback((e: ClipboardEvent) => {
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
      addNewPhotos(imageFiles);
      toast.success(`${imageFiles.length} foto berhasil di-paste`);
    }
  }, [addNewPhotos]);

  useEffect(() => {
    if (open) {
      document.addEventListener('paste', handlePaste);
      return () => {
        document.removeEventListener('paste', handlePaste);
      };
    }
  }, [open, handlePaste]);

  const removeExistingPhoto = (index: number) => {
    setExistingPhotos(prev => prev.filter((_, i) => i !== index));
  };

  const removeNewPhoto = (index: number) => {
    setNewPhotos(prev => prev.filter((_, i) => i !== index));
    setNewPhotoPreview(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!record) return;

    if (!nama || !tanggalInput || !mulaiPosko || !akhirPosko || !perihal) {
      toast.error("Harap lengkapi semua field");
      return;
    }

    const parsedDate = parse(tanggalInput, 'dd/MM/yyyy', new Date());
    if (!isValid(parsedDate)) {
      toast.error("Format tanggal tidak valid");
      return;
    }

    setIsSubmitting(true);

    try {
      // Upload new photos
      const uploadedUrls: string[] = [];
      
      for (const photo of newPhotos) {
        const fileName = `${Date.now()}-${photo.name}`;
        const { data, error: uploadError } = await supabase.storage
          .from('posko-photos')
          .upload(fileName, photo);
        
        if (uploadError) throw uploadError;
        
        const { data: { publicUrl } } = supabase.storage
          .from('posko-photos')
          .getPublicUrl(data.path);
        
        uploadedUrls.push(publicUrl);
      }

      // Combine existing and new photos
      const allPhotoUrls = [...existingPhotos, ...uploadedUrls];

      const { error } = await supabase
        .from('lembur_posko')
        .update({
          nama,
          tanggal_posko: format(parsedDate, 'yyyy-MM-dd'),
          mulai_posko: mulaiPosko,
          akhir_posko: akhirPosko,
          total_jam: calculateTotalJam(),
          perihal,
          foto_urls: allPhotoUrls,
        })
        .eq('id', record.id);

      if (error) throw error;

      toast.success("Data berhasil diperbarui!");
      onOpenChange(false);
      onSuccess();
    } catch (error) {
      console.error("Error updating:", error);
      toast.error("Gagal memperbarui data");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Edit Data Lembur</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto flex-1 pr-2">
          <div className="space-y-2">
            <Label htmlFor="edit-nama">Nama</Label>
            <Input
              id="edit-nama"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-tanggal">Tanggal (DD/MM/YYYY)</Label>
            <Input
              id="edit-tanggal"
              value={tanggalInput}
              onChange={(e) => handleDateInputChange(e.target.value)}
              maxLength={10}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="edit-mulai">Mulai Posko</Label>
              <div className="relative">
                <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="edit-mulai"
                  type="time"
                  value={mulaiPosko}
                  onChange={(e) => setMulaiPosko(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-akhir">Akhir Posko</Label>
              <div className="relative">
                <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="edit-akhir"
                  type="time"
                  value={akhirPosko}
                  onChange={(e) => setAkhirPosko(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-perihal">Perihal</Label>
            <Textarea
              id="edit-perihal"
              value={perihal}
              onChange={(e) => setPerihal(e.target.value)}
              rows={3}
            />
          </div>

          {/* Edit Foto Section */}
          <div className="space-y-2">
            <Label>Foto Posko (Maks. 5 foto)</Label>
            
            {/* Existing Photos */}
            {existingPhotos.length > 0 && (
              <div className="grid grid-cols-4 gap-2">
                {existingPhotos.map((url, index) => (
                  <div key={`existing-${index}`} className="relative group aspect-square">
                    <img
                      src={url}
                      alt={`Foto ${index + 1}`}
                      className="w-full h-full object-cover rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => removeExistingPhoto(index)}
                      className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* New Photo Previews */}
            {newPhotoPreview.length > 0 && (
              <div className="grid grid-cols-4 gap-2">
                {newPhotoPreview.map((preview, index) => (
                  <div key={`new-${index}`} className="relative group aspect-square">
                    <img
                      src={preview}
                      alt={`Foto baru ${index + 1}`}
                      className="w-full h-full object-cover rounded-lg border-2 border-primary"
                    />
                    <button
                      type="button"
                      onClick={() => removeNewPhoto(index)}
                      className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Upload Button */}
            {totalPhotos < 5 && (
              <div className="border-2 border-dashed border-input rounded-lg p-4 hover:border-primary transition-colors bg-muted/30">
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handlePhotoChange}
                  className="hidden"
                  id="edit-photo-upload"
                />
                <label
                  htmlFor="edit-photo-upload"
                  className="flex flex-col items-center cursor-pointer"
                >
                  <Upload className="h-6 w-6 text-muted-foreground mb-1" />
                  <span className="text-xs text-muted-foreground">
                    Klik untuk tambah foto
                  </span>
                </label>
              </div>
            )}
            
            <div className="flex items-center gap-2 text-xs text-muted-foreground bg-secondary/50 rounded-lg px-2 py-1.5">
              <Clipboard className="h-3 w-3" />
              <span>Tekan <kbd className="px-1 py-0.5 bg-background rounded border text-foreground font-mono text-xs">Ctrl+V</kbd> untuk paste foto</span>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="flex-1"
            >
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitting} className="flex-1">
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Menyimpan...
                </>
              ) : (
                "Simpan"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default EditLemburDialog;
