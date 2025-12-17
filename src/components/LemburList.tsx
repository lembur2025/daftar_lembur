import { useState } from "react";
import { format } from "date-fns";
import { id } from "date-fns/locale";
import { Clock, Calendar, FileText, Image, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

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

interface LemburListProps {
  data: LemburRecord[];
  isLoading: boolean;
}

const LemburList = ({ data, isLoading }: LemburListProps) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-card rounded-xl p-6 shadow-card animate-pulse">
            <div className="h-6 bg-muted rounded w-1/3 mb-4" />
            <div className="h-4 bg-muted rounded w-1/2 mb-2" />
            <div className="h-4 bg-muted rounded w-2/3" />
          </div>
        ))}
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="text-center py-16 bg-card rounded-xl shadow-card">
        <FileText className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-foreground mb-2">Belum Ada Data</h3>
        <p className="text-muted-foreground">Data lembur yang sudah diinput akan muncul di sini</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {data.map((record, index) => (
        <div
          key={record.id}
          className="bg-card rounded-xl shadow-card overflow-hidden animate-slide-up"
          style={{ animationDelay: `${index * 0.1}s` }}
        >
          <div
            className="p-5 cursor-pointer hover:bg-muted/50 transition-colors"
            onClick={() => setExpandedId(expandedId === record.id ? null : record.id)}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h3 className="text-lg font-bold text-foreground mb-2">{record.nama}</h3>
                <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-primary" />
                    <span>{format(new Date(record.tanggal_posko), "dd MMMM yyyy", { locale: id })}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-accent" />
                    <span>{record.mulai_posko.slice(0, 5)} - {record.akhir_posko.slice(0, 5)}</span>
                  </div>
                  <div className="flex items-center gap-1.5 bg-secondary px-2.5 py-1 rounded-full">
                    <span className="font-semibold text-secondary-foreground">{record.total_jam} jam</span>
                  </div>
                </div>
              </div>
              <div className="ml-4">
                {expandedId === record.id ? (
                  <ChevronUp className="h-5 w-5 text-muted-foreground" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-muted-foreground" />
                )}
              </div>
            </div>
          </div>

          <div
            className={cn(
              "overflow-hidden transition-all duration-300",
              expandedId === record.id ? "max-h-[500px]" : "max-h-0"
            )}
          >
            <div className="px-5 pb-5 border-t border-border pt-4 space-y-4">
              <div>
                <h4 className="text-sm font-semibold text-muted-foreground mb-2">Perihal</h4>
                <p className="text-foreground">{record.perihal}</p>
              </div>

              {record.foto_urls && record.foto_urls.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-muted-foreground mb-2 flex items-center gap-2">
                    <Image className="h-4 w-4" />
                    Foto Posko ({record.foto_urls.length})
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {record.foto_urls.map((url, i) => (
                      <a
                        key={i}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="aspect-square rounded-lg overflow-hidden shadow-sm hover:shadow-card transition-shadow"
                      >
                        <img
                          src={url}
                          alt={`Foto ${i + 1}`}
                          className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                        />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default LemburList;
