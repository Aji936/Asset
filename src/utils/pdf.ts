import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Asset, Category, Department, PmRecord } from '../types';
import { formatDateID, formatRupiah } from './format';

export function exportAssetsToPdf(
  assets: Asset[],
  categories: Category[],
  departments: Department[],
  orientation: 'landscape' | 'portrait' = 'landscape',
): void {
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const deptMap = new Map(departments.map((d) => [d.id, d.kode]));

  const doc = new jsPDF({
    orientation,
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageW = doc.internal.pageSize.getWidth();
  const margin = 8;

  // Header band
  doc.setFillColor(15, 23, 42);
  doc.rect(margin, margin, pageW - margin * 2, 13, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('LAPORAN INVENTARIS ASET KANTOR', margin + 4, margin + 6);
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `AssetFlow  |  Dicetak: ${formatDateID(new Date().toISOString())}  |  Total: ${assets.length} Unit`,
    margin + 4,
    margin + 10.5,
  );

  // Compact summary strip
  const digunakan = assets.filter((a) => a.status === 'Digunakan').length;
  const tersedia = assets.filter((a) => a.status === 'Tersedia').length;
  const maint = assets.filter((a) => a.status === 'Maintenance' || a.kondisi !== 'Baik').length;

  doc.setFillColor(241, 245, 249);
  doc.rect(margin, margin + 14.5, pageW - margin * 2, 7.5, 'F');
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.text(
    `Ringkasan:   Total Aset: ${assets.length}   |   Digunakan: ${digunakan}   |   Tersedia: ${tersedia}   |   Maintenance / Rusak: ${maint}`,
    margin + 4,
    margin + 19.5,
  );

  // Adaptive compact font size so it fits nicely on a single page
  const fontSize = assets.length > 35 ? 6 : assets.length > 22 ? 6.5 : orientation === 'portrait' ? 6.5 : 7.5;
  const cellPad = assets.length > 35 ? 1.2 : 1.8;

  const head = [
    ['No', 'Code List', 'Category', 'Brand', 'Type / Specification', 'Location', 'Tgl Beli', 'Harga (Rp)', 'Status'],
  ];

  const body = assets.map((a, i) => {
    const cat = catMap.get(a.kategoriId);
    return [
      String(i + 1),
      a.kodeAset,
      cat ? `${cat.prefix.replace(/-$/, '')} - ${cat.nama}` : '-',
      a.brand || '-',
      a.typeSpec || a.merekModel || '-',
      a.location || deptMap.get(a.departemenId) || '-',
      a.tanggalBeli ? formatDateID(a.tanggalBeli) : '-',
      formatRupiah(a.hargaPembelian),
      a.status,
    ];
  });

  autoTable(doc, {
    head,
    body,
    startY: margin + 23.5,
    margin: { left: margin, right: margin, bottom: 10 },
    theme: 'grid',
    styles: {
      fontSize,
      cellPadding: cellPad,
      textColor: [15, 23, 42],
      lineColor: [203, 213, 225],
      lineWidth: 0.15,
      overflow: 'linebreak',
      valign: 'middle',
    },
    headStyles: {
      fillColor: [30, 64, 175],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize,
      halign: 'left',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles:
      orientation === 'landscape'
        ? {
            0: { cellWidth: 8, halign: 'center' },
            1: { cellWidth: 18, fontStyle: 'bold' },
            2: { cellWidth: 42 },
            3: { cellWidth: 22 },
            4: { cellWidth: 60 },
            5: { cellWidth: 48 },
            6: { cellWidth: 24 },
            7: { cellWidth: 32, halign: 'right' },
            8: { cellWidth: 24 },
          }
        : {
            0: { cellWidth: 7, halign: 'center' },
            1: { cellWidth: 14, fontStyle: 'bold' },
            2: { cellWidth: 26 },
            3: { cellWidth: 16 },
            4: { cellWidth: 40 },
            5: { cellWidth: 34 },
            6: { cellWidth: 17 },
            7: { cellWidth: 23, halign: 'right' },
            8: { cellWidth: 17 },
          },
  });

  // Page footer
  const pageCount = doc.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Dicetak dari AssetFlow — Halaman ${p} / ${pageCount}`,
      pageW - margin,
      doc.internal.pageSize.getHeight() - 4,
      { align: 'right' },
    );
  }

  const stamp = new Date().toISOString().slice(0, 10);
  doc.save(`Laporan_Inventaris_Aset_${orientation}_${stamp}.pdf`);
}

function drawImageSafely(
  doc: jsPDF,
  dataUrl: string,
  x: number,
  y: number,
  maxW: number,
  maxH: number,
): void {
  if (!dataUrl || !dataUrl.startsWith('data:image/')) return;
  try {
    const format = dataUrl.includes('image/jpeg') || dataUrl.includes('image/jpg') ? 'JPEG' : 'PNG';
    doc.addImage(dataUrl, format, x, y, maxW, maxH, undefined, 'FAST');
  } catch {
    // ignore invalid image format
  }
}

export function exportPmChecklistToPdf(
  record: PmRecord,
  asset: Asset | undefined,
  category: Category | undefined,
  department: Department | undefined,
): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 10;
  const contentW = pageW - margin * 2;

  // Header
  doc.setFillColor(15, 23, 42);
  doc.rect(margin, margin, contentW, 18, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('FORMULIR CHECKLIST PREVENTIVE MAINTENANCE (PM)', margin + 5, margin + 8);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text(
    'AssetFlow — Inventaris Kantor  |  Standar Perawatan Rutin 6 Bulan Sekali (IT/PC/Laptop)',
    margin + 5,
    margin + 13.5,
  );

  // Asset Info Box
  const infoY = margin + 21;
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.rect(margin, infoY, contentW, 25, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(8);

  const leftX = margin + 4;
  const midX = margin + contentW / 2 + 2;

  const drawField = (label: string, val: string, x: number, y: number) => {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(71, 85, 105);
    doc.text(label, x, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    doc.text(`: ${val}`, x + 31, y);
  };

  drawField('Code List', record.kodeAset, leftX, infoY + 6);
  drawField('Brand / Nama', `${asset?.brand ?? ''} ${record.namaBarang}`.trim(), leftX, infoY + 12);
  drawField('Type / Spec', (asset?.typeSpec ?? asset?.merekModel ?? '-').slice(0, 34), leftX, infoY + 18);
  drawField('Serial Number', asset?.serialNumber ?? '-', leftX, infoY + 23);

  drawField('Category', category ? `${category.prefix.replace(/-$/, '')} - ${category.nama}` : '-', midX, infoY + 6);
  drawField('Location', (asset?.location ?? department?.kode ?? '-').slice(0, 30), midX, infoY + 12);
  drawField('Tgl PM / Berikutnya', `${formatDateID(record.tanggalPm)} / ${formatDateID(record.nextPmDate)}`, midX, infoY + 18);
  drawField('Harga Pembelian', formatRupiah(asset?.hargaPembelian), midX, infoY + 23);

  // Checklist Table
  const tableStartY = infoY + 29;
  const head = [['No', 'Kategori', 'Poin Pemeriksaan', 'Hasil', 'Catatan']];
  const body = record.items.map((item, idx) => [
    String(idx + 1),
    item.section,
    item.label,
    item.result,
    item.note || '-',
  ]);

  autoTable(doc, {
    head,
    body,
    startY: tableStartY,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: {
      fontSize: 8.5,
      cellPadding: 3,
      textColor: [15, 23, 42],
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
      valign: 'middle',
    },
    headStyles: {
      fillColor: [30, 64, 175],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 26, fontStyle: 'bold' },
      2: { cellWidth: 74 },
      3: { cellWidth: 28, halign: 'center', fontStyle: 'bold' },
      4: { cellWidth: 52 },
    },
    didParseCell(data) {
      if (data.section === 'body' && data.column.index === 3) {
        const text = String(data.cell.raw);
        if (text === 'OK') data.cell.styles.textColor = [5, 150, 105];
        else if (text === 'Perlu Tindakan') data.cell.styles.textColor = [217, 119, 6];
        else data.cell.styles.textColor = [100, 116, 139];
      }
    },
  });

  // Findings & Final Status
  const afterTableY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 175;
  const noteY = afterTableY + 6;

  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.rect(margin, noteY, contentW, 24, 'FD');

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Catatan Temuan:', margin + 4, noteY + 6);
  doc.setFont('helvetica', 'normal');
  const noteLines = doc.splitTextToSize(record.catatanTemuan || '-', contentW - 8);
  doc.text(noteLines.slice(0, 3), margin + 4, noteY + 11.5);

  doc.setFont('helvetica', 'bold');
  doc.text('Status Akhir:', margin + 4, noteY + 21);
  doc.setTextColor(
    record.statusAkhir === 'Normal / Siap Pakai'
      ? 5
      : record.statusAkhir === 'Perlu Tindak Lanjut'
        ? 180
        : 190,
    record.statusAkhir === 'Normal / Siap Pakai'
      ? 150
      : record.statusAkhir === 'Perlu Tindak Lanjut'
        ? 83
        : 18,
    record.statusAkhir === 'Normal / Siap Pakai'
      ? 105
      : record.statusAkhir === 'Perlu Tindak Lanjut'
        ? 9
        : 60,
  );
  doc.text(record.statusAkhir, margin + 28, noteY + 21);

  // Signature & Stamp Boxes (proportionally anchored in bottom half of page 1)
  const sigY = Math.min(noteY + 32, pageH - 64);
  const boxW = (contentW - 10) / 2;
  const boxH = 44;

  const drawSignatureBox = (
    title: string,
    name: string,
    signatureData: string,
    stampData: string,
    x: number,
  ) => {
    doc.setDrawColor(148, 163, 184);
    doc.setFillColor(255, 255, 255);
    doc.rect(x, sigY, boxW, boxH, 'FD');

    doc.setFillColor(241, 245, 249);
    doc.rect(x, sigY, boxW, 7.5, 'F');
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 41, 59);
    doc.text(title, x + boxW / 2, sigY + 5.2, { align: 'center' });

    // Stamp subtly behind signature if provided
    if (stampData) {
      drawImageSafely(doc, stampData, x + boxW - 32, sigY + 10, 24, 24);
    }
    if (signatureData) {
      drawImageSafely(doc, signatureData, x + boxW / 2 - 26, sigY + 11, 52, 21);
    }

    doc.setDrawColor(148, 163, 184);
    doc.line(x + 8, sigY + 34, x + boxW - 8, sigY + 34);

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(name || '-', x + boxW / 2, sigY + 39, { align: 'center' });
    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(`Tanggal: ${formatDateID(record.tanggalPm)}`, x + boxW / 2, sigY + 42.5, {
      align: 'center',
    });
  };

  drawSignatureBox(
    'PIC / Teknisi IT',
    record.teknisiNama,
    record.teknisiSignature,
    record.teknisiStempel,
    margin,
  );
  drawSignatureBox(
    'Mengetahui',
    record.mengetahuiNama,
    record.mengetahuiSignature,
    record.mengetahuiStempel,
    margin + boxW + 10,
  );

  // Footer
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Dokumen dihasilkan oleh AssetFlow  •  ${record.kodeAset}  •  Halaman 1 / 1`,
    pageW / 2,
    pageH - 6,
    { align: 'center' },
  );

  doc.save(`Checklist_PM_${record.kodeAset}_${record.tanggalPm}.pdf`);
}
