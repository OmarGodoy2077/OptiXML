import React, { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { useFieldMapper } from '../hooks/useFieldMapper';
import {
  extractByPath,
  normalizeToArray,
} from '../lib/xml/extractor';
import { PathPickerModal } from './PathPickerModal';
import type { FieldMapping } from '../types/xml.types';

// ─── Single field row ─────────────────────────────────────────────────────────

interface FieldRowProps {
  mapping: FieldMapping;
  exampleValue: string;
  isMissing: boolean;
  onOpenPicker: (mapping: FieldMapping) => void;
}

function FieldRow({ mapping, exampleValue, isMissing, onOpenPicker }: FieldRowProps): React.JSX.Element {
  const { updateFieldPath } = useAppStore();
  const { rebuildTable } = useFieldMapper();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');

  function startEdit() {
    setDraft(mapping.path);
    setEditing(true);
  }

  function commitEdit() {
    updateFieldPath(mapping.id, draft);
    setEditing(false);
    rebuildTable();
  }

  const formatColors: Record<FieldMapping['format'], string> = {
    text:     'bg-neutral-700/80 text-neutral-300',
    number:   'bg-blue-900/50 text-blue-300',
    currency: 'bg-emerald-900/50 text-emerald-300',
    date:     'bg-purple-900/50 text-purple-300',
  };

  return (
    <div className={`grid items-center gap-3 px-4 py-3 transition-colors
      ${isMissing ? 'bg-red-950/20' : 'hover:bg-neutral-800/30'}
      grid-cols-[auto_1fr_1fr_auto]`}
    >
      {/* Label + badge */}
      <div className="flex items-center gap-2 min-w-[140px]">
        {mapping.required && <span className="w-1.5 h-1.5 rounded-full bg-green-400 shrink-0" />}
        <span className="text-neutral-200 text-sm truncate">{mapping.label}</span>
        <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium shrink-0 ${formatColors[mapping.format]}`}>
          {mapping.format}
        </span>
      </div>

      {/* Detected value */}
      <div className="min-w-0">
        {isMissing ? (
          <span className="text-xs text-red-400 flex items-center gap-1">
            <svg className="w-3 h-3 shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            Sin valor detectado
          </span>
        ) : (
          <span className="text-xs text-neutral-400 truncate block" title={exampleValue}>
            {exampleValue}
          </span>
        )}
      </div>

      {/* Path (editable inline) */}
      <div className="min-w-0">
        {editing ? (
          <div className="flex gap-1.5">
            <input
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitEdit();
                if (e.key === 'Escape') setEditing(false);
              }}
              className="flex-1 text-xs bg-neutral-700 border border-green-500 rounded px-2 py-1
                text-neutral-100 font-mono focus:outline-none min-w-0"
            />
            <button onClick={commitEdit} className="text-green-400 hover:text-green-300 shrink-0">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </button>
            <button onClick={() => setEditing(false)} className="text-neutral-500 hover:text-neutral-300 shrink-0">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        ) : (
          <button onClick={startEdit}
            className="w-full text-left font-mono text-xs text-neutral-600 hover:text-neutral-400 truncate transition-colors"
            title={mapping.path}>
            {mapping.path || <span className="italic text-neutral-700">sin ruta</span>}
          </button>
        )}
      </div>

      {/* Picker button */}
      <button
        onClick={() => onOpenPicker(mapping)}
        title="Explorar XML para seleccionar este campo"
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-neutral-700
          text-xs text-neutral-400 hover:text-green-400 hover:border-green-700 transition-all shrink-0"
      >
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M4 6h16M4 10h16M4 14h16M4 18h16" />
        </svg>
        Explorar
      </button>
    </div>
  );
}

// ─── Section header ───────────────────────────────────────────────────────────

function SectionHeader({ title, subtitle, color, count }: {
  title: string; subtitle: string; color: string; count: number;
}): React.JSX.Element {
  return (
    <div className={`flex items-start justify-between px-4 py-3 border-b border-neutral-800 bg-neutral-800/40`}>
      <div>
        <p className={`text-xs font-bold uppercase tracking-wider ${color}`}>{title}</p>
        <p className="text-xs text-neutral-500 mt-0.5">{subtitle}</p>
      </div>
      <span className="text-xs text-neutral-600 bg-neutral-800 px-2 py-0.5 rounded-full">{count} campos</span>
    </div>
  );
}

// ─── Main FieldMapper ─────────────────────────────────────────────────────────

export function FieldMapper(): React.JSX.Element {
  const { fieldMappings, rawFiles, itemsRootPath, setItemsRootPath, updateFieldPath } = useAppStore();
  const { rebuildTable, autoDetect } = useFieldMapper();
  const [pickerField, setPickerField] = useState<FieldMapping | null>(null);

  const firstDoc = rawFiles[0] ?? null;

  // Build tree roots for the picker
  const headerTreeRoot = firstDoc?.raw ?? {};

  // For item fields: navigate to first item node
  const rawItems = firstDoc ? extractByPath(firstDoc.raw, itemsRootPath) : undefined;
  const items = normalizeToArray(rawItems as Record<string, unknown> | Record<string, unknown>[]);
  const itemTreeRoot = (items[0] ?? {}) as Record<string, unknown>;

  function getExample(mapping: FieldMapping): string {
    if (!firstDoc) return '—';
    const source = mapping.scope === 'item' ? itemTreeRoot : firstDoc.raw;
    const val = extractByPath(source, mapping.path);
    if (val === undefined || val === null) return '—';
    return String(val).slice(0, 80);
  }

  function isMissing(mapping: FieldMapping): boolean {
    return mapping.required && getExample(mapping) === '—' && rawFiles.length > 0;
  }

  function handlePickerSelect(path: string) {
    if (!pickerField) return;
    updateFieldPath(pickerField.id, path);
    rebuildTable();
  }

  const headerMappings = fieldMappings.filter((m) => m.scope === 'header');
  const itemMappings   = fieldMappings.filter((m) => m.scope === 'item');

  const tableHeader = (
    <div className="grid grid-cols-[auto_1fr_1fr_auto] gap-3 px-4 py-2 text-[10px] font-semibold
      text-neutral-500 uppercase tracking-wider bg-neutral-900/80 border-b border-neutral-800">
      <span className="min-w-[140px]">Campo</span>
      <span>Valor detectado</span>
      <span>Ruta en XML</span>
      <span className="w-20 text-center">Acción</span>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Controls */}
      <div className="flex items-center flex-wrap gap-3">
        <button
          onClick={() => { autoDetect(); rebuildTable(); }}
          disabled={rawFiles.length === 0}
          className="flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg
            bg-green-600 hover:bg-green-500 disabled:opacity-40 disabled:cursor-not-allowed
            text-white transition-colors shadow-lg shadow-green-900/30"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          Auto-detectar todo
        </button>

        {rawFiles.length === 0 && (
          <p className="text-xs text-neutral-600">
            Carga al menos un XML para habilitar la auto-detección y el explorador
          </p>
        )}
      </div>

      {/* Items root path config */}
      <div className="rounded-xl border border-neutral-700 overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3 bg-amber-950/20 border-b border-neutral-700">
          <span className="text-amber-400 shrink-0">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M4 6h16M4 12h8m-8 6h16" />
            </svg>
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-amber-400">Ruta al listado de productos (ítems)</p>
            <p className="text-xs text-neutral-500 mt-0.5">
              Aquí es donde la SAT define los productos de la factura.
              Se actualiza automáticamente con Auto-detectar.
            </p>
          </div>
          <span className="text-xs text-neutral-500 bg-neutral-800 rounded px-2 py-0.5 shrink-0">
            {items.length} ítem{items.length !== 1 ? 's' : ''} detectado{items.length !== 1 ? 's' : ''}
          </span>
        </div>
        <div className="flex items-center gap-2 px-4 py-2.5 bg-neutral-900/60">
          <input
            value={itemsRootPath}
            onChange={(e) => setItemsRootPath(e.target.value)}
            onBlur={rebuildTable}
            onKeyDown={(e) => { if (e.key === 'Enter') rebuildTable(); }}
            className="flex-1 font-mono text-xs bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-1.5
              text-neutral-300 focus:outline-none focus:border-amber-500 transition-colors"
          />
        </div>
      </div>

      {/* Header fields */}
      <div className="rounded-xl border border-neutral-700 overflow-hidden">
        <SectionHeader
          title="📄 Encabezado de factura"
          subtitle="Datos que se repiten en cada línea — UUID, emisor, receptor, fecha…"
          color="text-blue-400"
          count={headerMappings.length}
        />
        {tableHeader}
        <div className="divide-y divide-neutral-800/60">
          {headerMappings.map((m) => (
            <FieldRow
              key={m.id}
              mapping={m}
              exampleValue={getExample(m)}
              isMissing={isMissing(m)}
              onOpenPicker={setPickerField}
            />
          ))}
        </div>
      </div>

      {/* Item fields */}
      <div className="rounded-xl border border-neutral-700 overflow-hidden">
        <SectionHeader
          title="📦 Líneas de producto"
          subtitle="Campos que se extraen de CADA producto de la factura — una fila por ítem"
          color="text-amber-400"
          count={itemMappings.length}
        />
        {tableHeader}
        <div className="divide-y divide-neutral-800/60">
          {itemMappings.map((m) => (
            <FieldRow
              key={m.id}
              mapping={m}
              exampleValue={getExample(m)}
              isMissing={isMissing(m)}
              onOpenPicker={setPickerField}
            />
          ))}
        </div>
      </div>

      {/* Path Picker Modal */}
      {pickerField && (
        <PathPickerModal
          field={pickerField}
          treeRoot={pickerField.scope === 'item' ? itemTreeRoot : headerTreeRoot as Record<string, unknown>}
          onSelect={handlePickerSelect}
          onClose={() => setPickerField(null)}
        />
      )}
    </div>
  );
}
