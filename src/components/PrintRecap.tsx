import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Printer } from "lucide-react";
import { format, parseISO } from "date-fns";
import { id } from "date-fns/locale";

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

interface PrintRecapProps {
  data: LemburRecord[];
}

const PrintRecap = ({ data }: PrintRecapProps) => {
  const [selectedMonth, setSelectedMonth] = useState<string>("");
  const printRef = useRef<HTMLDivElement>(null);

  const getAvailableMonths = () => {
    const months = new Set<string>();
    data.forEach(record => {
      const date = parseISO(record.tanggal_posko);
      months.add(format(date, 'yyyy-MM'));
    });
    return Array.from(months).sort().reverse();
  };

  const getFilteredData = () => {
    if (!selectedMonth) return data;
    return data.filter(record => {
      const date = parseISO(record.tanggal_posko);
      return format(date, 'yyyy-MM') === selectedMonth;
    });
  };

  const groupByDate = (records: LemburRecord[]) => {
    const grouped: { [key: string]: LemburRecord[] } = {};
    records.forEach(record => {
      const dateKey = record.tanggal_posko;
      if (!grouped[dateKey]) {
        grouped[dateKey] = [];
      }
      grouped[dateKey].push(record);
    });
    return grouped;
  };

  const handlePrint = () => {
    const printContent = printRef.current;
    if (!printContent) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const filteredData = getFilteredData();
    const groupedData = groupByDate(filteredData);
    const sortedDates = Object.keys(groupedData).sort();

    // Helper function to convert to Title Case
    const toTitleCase = (str: string) => {
      return str.toLowerCase().replace(/\b\w/g, char => char.toUpperCase());
    };

    let tableRows = '';
    sortedDates.forEach((dateKey, dateIndex) => {
      const records = groupedData[dateKey];
      const date = parseISO(dateKey);
      const dayName = format(date, 'EEEE', { locale: id });
      const tanggal = format(date, 'dd');
      const bulan = format(date, 'MMMM', { locale: id });
      const tahun = format(date, 'yyyy');
      const isLastDate = dateIndex === sortedDates.length - 1;

      // Get unique perihals for this date with numbering
      const uniquePerihals = [...new Set(records.map(r => r.perihal))];
      const perihalText = uniquePerihals.map((perihal, index) => 
        `${index + 1}. ${perihal}`
      ).join('<br/>');

      // Collect all photos from all records for this date (max 2 per record, max 4 total)
      const allPhotos: string[] = [];
      records.forEach(record => {
        const photos = record.foto_urls?.slice(0, 2) || [];
        allPhotos.push(...photos);
      });
      const displayPhotos = allPhotos.slice(0, 4);

      const photoHtml = displayPhotos.map(url => 
        `<img src="${url}" style="width: 24mm; height: 24mm; object-fit: cover; margin: 0.5mm;" />`
      ).join('');

      // Collect all names for this date, each on new line with numbering (Title Case, smaller font)
      const namesHtml = records.map((record, index) => 
        `<div style="font-size: 7pt; margin-bottom: 0.5mm; white-space: nowrap;">${index + 1}. ${toTitleCase(record.nama)}</div>`
      ).join('');

      const borderBottom = !isLastDate ? 'border-bottom: 1px solid #000;' : '';

      tableRows += `
        <tr>
          <td style="width: 10mm; padding: 1mm; vertical-align: top; ${borderBottom} text-align: center;">
            <div style="font-size: 6pt; line-height: 1.3;">${dayName}<br/>${tanggal}<br/>${bulan}<br/>${tahun}</div>
          </td>
          <td style="width: 1%; padding: 1mm; vertical-align: top; ${borderBottom} white-space: nowrap;">
            ${namesHtml}
          </td>
          <td style="width: 52mm; padding: 1mm; vertical-align: middle; ${borderBottom} text-align: center;">
            <div style="display: grid; grid-template-columns: repeat(2, 25mm); gap: 1mm; justify-content: center;">
              ${photoHtml || '<span style="font-size: 8pt; color: #666;">-</span>'}
            </div>
          </td>
          <td style="padding: 1mm; vertical-align: top; ${borderBottom} word-wrap: break-word;">
            <div style="font-size: 8pt; text-align: left;">${perihalText}</div>
          </td>
        </tr>
      `;
    });

    const monthTitle = selectedMonth 
      ? format(parseISO(selectedMonth + '-01'), 'MMMM yyyy', { locale: id })
      : 'Semua Bulan';

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Rekap Lembur - ${monthTitle}</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Aptos+Narrow:wght@400;700&display=swap');
          
          @page {
            size: 216mm 330mm;
            margin: 15mm 8mm 15mm 8mm;
          }
          
          * {
            box-sizing: border-box;
            font-family: 'Aptos Narrow', 'Arial Narrow', Arial, sans-serif;
          }
          
          body {
            margin: 0;
            padding: 0;
            transform: scale(0.9);
            transform-origin: top left;
          }
          
          .header {
            text-align: center;
            margin-bottom: 10mm;
          }
          
          .header h1 {
            font-size: 14pt;
            margin: 0 0 2mm 0;
          }
          
          .header h2 {
            font-size: 12pt;
            margin: 0 0 2mm 0;
          }
          
          .header p {
            font-size: 10pt;
            margin: 0;
          }
          
          table {
            width: 100%;
            border-collapse: collapse;
            border: 1px solid #000;
          }
          
          th {
            background-color: #f0f0f0;
            border: 1px solid #000;
            padding: 2mm;
            font-size: 8pt;
            font-weight: bold;
            height: 10mm;
            vertical-align: middle;
          }
          
          td {
            border-left: 1px solid #000;
            border-right: 1px solid #000;
            font-size: 8pt;
          }
          
          .col-hari { width: 10mm; }
          .col-nama { width: auto; white-space: nowrap; }
          .col-foto { width: 52mm; }
          .col-perihal { width: auto; }
          
          @media print {
            body {
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>DAFTAR LEMBUR UPT OPJD MEDAN KOTA</h1>
          <h2>Dinas Sumber Daya Air Bina Marga Bina Konstruksi Kota Medan</h2>
          <p>Rekap Bulan: ${monthTitle}</p>
        </div>
        
        <table>
          <thead>
            <tr>
              <th class="col-hari">HARI/<br/>TGL</th>
              <th class="col-nama">NAMA</th>
              <th class="col-foto">FOTO DOKUMENTASI</th>
              <th class="col-perihal">PERIHAL</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows}
          </tbody>
        </table>
      </body>
      </html>
    `);

    printWindow.document.close();
    
    // Wait for images to load before printing
    setTimeout(() => {
      printWindow.print();
    }, 1000);
  };

  const availableMonths = getAvailableMonths();

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Select value={selectedMonth} onValueChange={setSelectedMonth}>
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder="Pilih Bulan" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Semua Bulan</SelectItem>
          {availableMonths.map(month => {
            const date = parseISO(month + '-01');
            return (
              <SelectItem key={month} value={month}>
                {format(date, 'MMMM yyyy', { locale: id })}
              </SelectItem>
            );
          })}
        </SelectContent>
      </Select>
      
      <Button onClick={handlePrint} variant="outline" className="gap-2">
        <Printer className="h-4 w-4" />
        Cetak Rekap
      </Button>

      <div ref={printRef} className="hidden" />
    </div>
  );
};

export default PrintRecap;
