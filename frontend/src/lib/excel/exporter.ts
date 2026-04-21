import * as XLSX from 'xlsx';
import type { FieldMapping, ParsedInvoice, SessionType } from '../../types/xml.types';

const HEADER_FILL = { patternType: 'solid', fgColor: { rgb: '1E40AF' } } as const;
const HEADER_FONT = { bold: true, color: { rgb: 'FFFFFF' } } as const;
const STRIPE_FILL = { patternType: 'solid', fgColor: { rgb: 'F9FAFB' } } as const;
const TOTAL_FONT  = { bold: true } as const;

/** Format codes used in cell numFmt */
const FMT_CURRENCY = '"Q "#,##0.00';
const FMT_NUMBER   = '#,##0.##';
const FMT_DATE     = 'yyyy-mm-dd hh:mm:ss';

function getTimestamp(): string {
  const n = new Date();
  return [
    n.getFullYear(),
    String(n.getMonth() + 1).padStart(2, '0'),
    String(n.getDate()).padStart(2, '0'),
    '_',
    String(n.getHours()).padStart(2, '0'),
    String(n.getMinutes()).padStart(2, '0'),
    String(n.getSeconds()).padStart(2, '0'),
  ].join('');
}

function colLetter(idx: number): string {
  let letter = '';
  let n = idx + 1;
  while (n > 0) {
    const rem = (n - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    n = Math.floor((n - 1) / 26);
  }
  return letter;
}

/**
 * Builds and downloads a professionally formatted Excel workbook from parsed invoices.
 */
export function exportToExcel(
  rows: ParsedInvoice[],
  mappings: FieldMapping[],
  sessionType: SessionType,
): void {
  const sheetName = 'FACTURAS';
  const fileName  = `FEL_${sessionType === 'COMPRAS' ? 'COMPRA' : 'VENTA'}_${getTimestamp()}.xlsx`;

  // ── 1. Build header + data array ─────────────────────────────────────────

  const headers = mappings.map((m) => m.label);
  const aoa: (string | number | null)[][] = [headers];

  for (const row of rows) {
    aoa.push(mappings.map((m) => {
      const v = row[m.id];
      return v ?? null;
    }));
  }

  // ── 2. Totals row ─────────────────────────────────────────────────────────

  const numericIndices = mappings
    .map((m, i) => (m.format === 'currency' || m.format === 'number' ? i : -1))
    .filter((i) => i >= 0);

  const dataRows = aoa.length - 1; // excludes header
  const totalRow: (string | null)[] = mappings.map((_, i) => {
    if (!numericIndices.includes(i)) return i === 0 ? 'TOTAL' : null;
    const col = colLetter(i);
    // SUM from row 2 to last data row
    return `=SUM(${col}2:${col}${dataRows + 1})`;
  });
  aoa.push(totalRow as (string | number | null)[]);

  // ── 3. Create worksheet ───────────────────────────────────────────────────

  const ws = XLSX.utils.aoa_to_sheet(aoa);

  // Freeze header row
  ws['!freeze'] = { xSplit: 0, ySplit: 1 } as unknown as XLSX.WSKeys;

  // Auto-filter on header row
  const lastCol = colLetter(headers.length - 1);
  ws['!autofilter'] = { ref: `A1:${lastCol}1` };

  // Column widths
  ws['!cols'] = mappings.map((m) => ({
    wch: Math.max(m.label.length + 2, m.format === 'text' ? 20 : 14),
  }));

  // ── 4. Cell styles (requires xlsx-style or is advisory — xlsx 0.18 supports some) ──

  const totalRows = aoa.length;

  for (let r = 0; r < totalRows; r++) {
    for (let c = 0; c < headers.length; c++) {
      const cellRef = `${colLetter(c)}${r + 1}`;
      if (!ws[cellRef]) continue;

      const cell = ws[cellRef] as XLSX.CellObject & { s?: unknown };
      const isHeader = r === 0;
      const isTotalRow = r === totalRows - 1;
      const isStripe = !isHeader && !isTotalRow && r % 2 === 0;
      const fmt = mappings[c]?.format;

      // Number formats
      if (!isHeader) {
        if (fmt === 'currency') cell.z = FMT_CURRENCY;
        else if (fmt === 'number') cell.z = FMT_NUMBER;
        else if (fmt === 'date' && typeof cell.v === 'string') {
          // Keep as string for date columns (already ISO formatted)
          cell.z = FMT_DATE;
        }
      }

      // Styles (advisory — fully supported by xlsx-style/exceljs, partial in xlsx)
      cell.s = {
        fill: isHeader ? HEADER_FILL : isStripe ? STRIPE_FILL : undefined,
        font: isHeader ? HEADER_FONT : isTotalRow ? TOTAL_FONT : undefined,
        alignment: {
          horizontal: fmt === 'currency' || fmt === 'number' ? 'right' : 'left',
          vertical: 'center',
        },
        border: isHeader || isTotalRow
          ? {
              bottom: { style: 'medium', color: { rgb: '374151' } },
            }
          : undefined,
      };
    }
  }

  // Header row height
  ws['!rows'] = [{ hpt: 20 }, ...Array(totalRows - 1).fill({ hpt: 16 })];

  // ── 5. Append sheet & write ───────────────────────────────────────────────

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);

  const buffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });

  // Native blob download — no external dep needed
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
