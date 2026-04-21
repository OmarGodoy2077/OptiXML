import React, { useCallback, useMemo, useRef, useState } from 'react';
import { AgGridReact } from 'ag-grid-react';
import type { ColDef, GridReadyEvent } from 'ag-grid-community';
import { ModuleRegistry, AllCommunityModule } from 'ag-grid-community';
import { useAppStore } from '../store/useAppStore';
import type { FieldMapping, ParsedInvoice } from '../types/xml.types';

ModuleRegistry.registerModules([AllCommunityModule]);

function formatValue(value: string | number | null, format: FieldMapping['format']): string {
  if (value === null || value === '') return '';
  if (format === 'currency') {
    const n = typeof value === 'number' ? value : parseFloat(String(value));
    return isNaN(n) ? String(value) : `Q ${n.toLocaleString('es-GT', { minimumFractionDigits: 2 })}`;
  }
  return String(value);
}

function buildColumnDefs(mappings: FieldMapping[]): ColDef<ParsedInvoice>[] {
  const headerMappings = mappings.filter((m) => m.scope === 'header');
  const itemMappings   = mappings.filter((m) => m.scope === 'item');

  const baseCol = (m: FieldMapping): ColDef<ParsedInvoice> => ({
    field: m.id,
    headerName: m.label,
    sortable: true,
    filter: true,
    resizable: true,
    minWidth: 100,
    valueFormatter: ({ value }) => formatValue(value as string | number | null, m.format),
    cellClass: m.format === 'currency' || m.format === 'number' ? 'text-right tabular-nums' : '',
  });

  return [
    // File name pinned left
    {
      field: '_fileName' as keyof ParsedInvoice as string,
      headerName: 'Archivo',
      sortable: true, filter: true, resizable: true,
      minWidth: 140, maxWidth: 220,
      pinned: 'left',
    },
    // Item fields first (line-level context)
    ...itemMappings.map(baseCol),
    // Then header/invoice fields
    ...headerMappings.map(baseCol),
  ];
}

export function InvoiceTable(): React.JSX.Element {
  const { parsedData, fieldMappings, globalFilter, setGlobalFilter, sessionType } = useAppStore();
  const gridRef = useRef<AgGridReact<ParsedInvoice>>(null);
  const [pageSize, setPageSize] = useState(50);

  const columnDefs = useMemo(() => buildColumnDefs(fieldMappings), [fieldMappings]);

  const onGridReady = useCallback((params: GridReadyEvent) => {
    params.api.sizeColumnsToFit();
  }, []);

  // Totals for numeric/currency item fields
  const totals = useMemo(() => {
    const result: Record<string, number> = {};
    const numericFields = fieldMappings.filter(
      (m) => (m.format === 'currency' || m.format === 'number') && m.scope === 'item',
    );
    for (const f of numericFields) {
      result[f.id] = parsedData.reduce((acc, row) => {
        const v = row[f.id];
        return acc + (typeof v === 'number' ? v : 0);
      }, 0);
    }
    return result;
  }, [parsedData, fieldMappings]);

  // Count unique invoices vs total rows
  const uniqueInvoices = useMemo(() => {
    return new Set(parsedData.map((r) => r['uuid'] ?? r['_fileName'])).size;
  }, [parsedData]);

  const isEmpty = parsedData.length === 0;
  const sessionLabel = sessionType === 'COMPRAS' ? '🟦 COMPRAS' : '🟩 VENTAS';

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex items-center gap-3 flex-wrap">
        {/* Global search */}
        <div className="relative flex-1 min-w-48">
          <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500"
            fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
          </svg>
          <input
            type="text"
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder="Buscar en tabla…"
            className="w-full bg-neutral-800 border border-neutral-700 rounded-lg pl-8 pr-3 py-1.5
              text-sm text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-green-500"
          />
        </div>

        {/* Page size */}
        <select
          value={pageSize}
          onChange={(e) => setPageSize(Number(e.target.value))}
          className="bg-neutral-800 border border-neutral-700 rounded-lg px-2.5 py-1.5 text-sm
            text-neutral-200 focus:outline-none focus:border-green-500"
        >
          {[25, 50, 100, 250].map((n) => (
            <option key={n} value={n}>{n} filas</option>
          ))}
        </select>

        {/* Stats */}
        {parsedData.length > 0 && (
          <div className="flex items-center gap-3 text-xs">
            <span className="text-neutral-500">
              {parsedData.length.toLocaleString()} línea{parsedData.length !== 1 ? 's' : ''}
            </span>
            <span className="text-neutral-600">·</span>
            <span className="text-neutral-500">
              {uniqueInvoices.toLocaleString()} factura{uniqueInvoices !== 1 ? 's' : ''}
            </span>
            <span className="text-neutral-600">·</span>
            <span className="text-neutral-400 font-medium">{sessionLabel}</span>
          </div>
        )}
      </div>

      {/* AG-Grid */}
      <div
        className="ag-theme-quartz-dark rounded-xl overflow-hidden border border-neutral-700"
        style={{ height: isEmpty ? 160 : Math.min(620, 48 + parsedData.length * 42 + 60) }}
      >
        <AgGridReact<ParsedInvoice>
          ref={gridRef}
          rowData={parsedData}
          columnDefs={columnDefs}
          quickFilterText={globalFilter}
          pagination
          paginationPageSize={pageSize}
          animateRows
          onGridReady={onGridReady}
          domLayout="normal"
          overlayNoRowsTemplate={
            '<span style="color:#6b7280;font-size:13px">Sin datos — carga archivos XML para continuar</span>'
          }
        />
      </div>

      {/* Totals footer — only item-level numeric fields */}
      {parsedData.length > 0 && Object.keys(totals).length > 0 && (
        <div className="flex flex-wrap gap-5 rounded-xl border border-neutral-700 bg-neutral-800/60 px-5 py-3">
          <div className="flex flex-col">
            <span className="text-[10px] uppercase tracking-wider text-neutral-500">Total líneas</span>
            <span className="text-sm font-semibold text-neutral-300">{parsedData.length}</span>
          </div>
          <div className="w-px bg-neutral-700 self-stretch" />
          {fieldMappings
            .filter((m) => m.scope === 'item' && (m.format === 'currency' || m.format === 'number'))
            .map((m) => (
              <div key={m.id} className="flex flex-col">
                <span className="text-[10px] uppercase tracking-wider text-neutral-500">{m.label}</span>
                <span className="text-sm font-semibold text-green-300">
                  {m.format === 'currency'
                    ? `Q ${(totals[m.id] ?? 0).toLocaleString('es-GT', { minimumFractionDigits: 2 })}`
                    : (totals[m.id] ?? 0).toLocaleString('es-GT')}
                </span>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
