import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Clock, Loader2 } from "lucide-react";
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

  useEffect(() => {
    if (record) {
      setNama(record.nama);
      const date = new Date(record.tanggal_posko);
      setTanggalInput(format(date, 'dd/MM/yyyy'));
      setMulaiPosko(record.mulai_posko.slice(0, 5));
      setAkhirPosko(record.akhir_posko.slice(0, 5));
      setPerihal(record.perihal);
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
      const { error } = await supabase
        .from('lembur_posko')
        .update({
          nama,
          tanggal_posko: format(parsedDate, 'yyyy-MM-dd'),
          mulai_posko: mulaiPosko,
          akhir_posko: akhirPosko,
          total_jam: calculateTotalJam(),
          perihal,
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
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Data Lembur</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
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
