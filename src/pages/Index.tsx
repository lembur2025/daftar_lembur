import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { FileText, Plus, Building2, LogOut, Loader2 } from "lucide-react";
import LemburForm from "@/components/LemburForm";
import LemburList from "@/components/LemburList";
import PrintRecap from "@/components/PrintRecap";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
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

const Index = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState("form");
  const [lemburData, setLemburData] = useState<LemburRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth', { replace: true });
    }
  }, [user, authLoading, navigate]);

  const fetchData = async () => {
    if (!user) return;
    
    setIsLoading(true);
    const { data, error } = await supabase
      .from('lembur_posko')
      .select('*')
      .order('tanggal_posko', { ascending: false });
    
    if (error) {
      console.error("Error fetching data:", error);
    } else {
      setLemburData(data || []);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const handleFormSuccess = () => {
    fetchData();
    setActiveTab("list");
  };

  const handleSignOut = async () => {
    await signOut();
    toast.success("Berhasil keluar");
    navigate('/auth', { replace: true });
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="gradient-hero text-primary-foreground">
        <div className="container mx-auto px-4 py-8 md:py-12">
          <div className="flex items-center justify-between mb-4">
            <div className="flex-1" />
            <div className="flex items-center gap-4">
              <div className="p-3 bg-primary-foreground/10 rounded-xl backdrop-blur-sm">
                <Building2 className="h-8 w-8 md:h-10 md:w-10" />
              </div>
            </div>
            <div className="flex-1 flex justify-end">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSignOut}
                className="text-primary-foreground hover:bg-primary-foreground/10"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Keluar
              </Button>
            </div>
          </div>
          <h1 className="text-2xl md:text-4xl font-bold text-center mb-2 animate-fade-in">
            DAFTAR LEMBUR UPT OPJD MEDAN KOTA
          </h1>
          <p className="text-center text-primary-foreground/80 text-sm md:text-base max-w-2xl mx-auto animate-fade-in" style={{ animationDelay: "0.1s" }}>
            Dinas Sumber Daya Air Bina Marga Bina Konstruksi Kota Medan
          </p>
        </div>
        
        {/* Wave decoration */}
        <svg
          className="w-full h-8 md:h-12"
          viewBox="0 0 1200 30"
          preserveAspectRatio="none"
          fill="hsl(var(--background))"
        >
          <path d="M0,30 L0,15 Q300,0 600,15 Q900,30 1200,15 L1200,30 Z" />
        </svg>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 -mt-4 pb-12">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full max-w-3xl mx-auto">
          <TabsList className="grid w-full grid-cols-2 mb-8 h-14 bg-card shadow-card rounded-xl p-1.5">
            <TabsTrigger
              value="form"
              className="rounded-lg h-full text-base font-semibold data-[state=active]:gradient-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md transition-all"
            >
              <Plus className="h-5 w-5 mr-2" />
              Input Lembur
            </TabsTrigger>
            <TabsTrigger
              value="list"
              className="rounded-lg h-full text-base font-semibold data-[state=active]:gradient-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md transition-all"
            >
              <FileText className="h-5 w-5 mr-2" />
              Data Lembur
              {lemburData.length > 0 && (
                <span className="ml-2 bg-accent text-accent-foreground text-xs px-2 py-0.5 rounded-full">
                  {lemburData.length}
                </span>
              )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="form" className="animate-fade-in">
            <div className="bg-card rounded-2xl shadow-elevated p-6 md:p-8">
              <div className="mb-6">
                <h2 className="text-xl md:text-2xl font-bold text-foreground mb-1">Form Input Lembur Posko</h2>
                <p className="text-muted-foreground text-sm">Lengkapi data lembur di bawah ini</p>
              </div>
              <LemburForm onSuccess={handleFormSuccess} />
            </div>
          </TabsContent>

          <TabsContent value="list" className="animate-fade-in">
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-xl md:text-2xl font-bold text-foreground mb-1">Riwayat Data Lembur</h2>
                <p className="text-muted-foreground text-sm">Daftar lembur yang sudah tercatat</p>
              </div>
              <PrintRecap data={lemburData} />
            </div>
            <LemburList data={lemburData} isLoading={isLoading} onDataChange={fetchData} />
          </TabsContent>
        </Tabs>
      </main>

      {/* Footer */}
      <footer className="bg-muted py-6 mt-auto">
        <div className="container mx-auto px-4 text-center">
          <p className="text-sm text-muted-foreground">
            © 2024 UPT OPJD Medan Kota - Dinas Sumber Daya Air Bina Marga Bina Konstruksi
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
