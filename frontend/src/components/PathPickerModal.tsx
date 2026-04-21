import React, { useState, useEffect, useRef } from 'react';
import { shouldSkipKey } from '../lib/xml/extractor';
import type { FieldMapping } from '../types/xml.types';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function cleanLabel(key: string): string {
  if (key === '#text') return '(valor)';
  if (key.startsWith('@_')) return key.slice(2);          // strip @_
  const colon = key.indexOf(':');
  return colon >= 0 ? key.slice(colon + 1) : key;         // strip ns prefix
}

function isLeafValue(v: unknown): boolean {
  return v === null || typeof v !== 'object';
}

function matchesSearch(key: string, value: unknown, q: string): boolean {
  if (!q) return true;
  const lq = q.toLowerCase();
  if (cleanLabel(key).toLowerCase().includes(lq)) return true;
  if (isLeafValue(value) && String(value ?? '').toLowerCase().includes(lq)) return true;
  return false;
}

// ─── Recursive tree node ──────────────────────────────────────────────────────

interface NodeProps {
  nodeKey: string;
  value: unknown;
  path: string;
  depth: number;
  onSelect: (path: string) => void;
  search: string;
  forceExpand: boolean;
}

function TreeNode({ nodeKey, value, path, depth, onSelect, search, forceExpand }: NodeProps): React.JSX.Element | null {
  const [open, setOpen] = useState(depth < 2 || forceExpand);
  const label = cleanLabel(nodeKey);

  useEffect(() => {
    if (forceExpand) setOpen(true);
  }, [forceExpand]);

  if (shouldSkipKey(nodeKey)) return null;

  // ── Leaf ──
  if (isLeafValue(value)) {
    if (!matchesSearch(nodeKey, value, search)) return null;
    const strVal = String(value ?? '');
    const isAttr = nodeKey.startsWith('@_');
    return (
      <button
        onClick={() => onSelect(path)}
        className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-left
          hover:bg-green-900/30 hover:border-green-600 border border-transparent
          transition-all group"
        style={{ paddingLeft: `${depth * 14 + 12}px` }}
      >
        <span className={`text-xs font-mono shrink-0 ${isAttr ? 'text-purple-400' : 'text-blue-400'}`}>
          {isAttr ? '⬡' : '→'}
        </span>
        <span className="text-neutral-200 text-sm font-medium shrink-0">{label}</span>
        <span className="text-neutral-500 text-xs truncate flex-1 max-w-xs">{strVal}</span>
        <span className="text-green-400 text-xs font-medium opacity-0 group-hover:opacity-100 shrink-0 transition-opacity">
          Usar este valor ↵
        </span>
      </button>
    );
  }

  // ── Array — recurse into first element only (representative sample) ──
  if (Array.isArray(value)) {
    if (value.length === 0) return null;
    return (
      <div>
        <button
          onClick={() => setOpen((o) => !o)}
          className="w-full flex items-center gap-2 px-3 py-1.5 text-left hover:bg-neutral-800 rounded"
          style={{ paddingLeft: `${depth * 14 + 12}px` }}
        >
          <span className="text-neutral-600 text-xs w-3">{open ? '▼' : '▶'}</span>
          <span className="text-amber-400 text-sm font-medium">{label}</span>
          <span className="text-neutral-600 text-xs">({value.length} ítems)</span>
        </button>
        {open &&
          Object.entries(value[0] as Record<string, unknown>).map(([k, v]) => (
            <TreeNode
              key={k}
              nodeKey={k}
              value={v}
              path={`${path}.0.${k}`}
              depth={depth + 1}
              onSelect={onSelect}
              search={search}
              forceExpand={forceExpand}
            />
          ))}
      </div>
    );
  }

  // ── Object ──
  const entries = Object.entries(value as Record<string, unknown>).filter(
    ([k]) => !shouldSkipKey(k),
  );

  // If search active, check if any descendant matches before rendering the group
  if (search) {
    const hasMatch = entries.some(([k, v]) =>
      matchesSearch(k, v, search) || (typeof v === 'object' && v !== null),
    );
    if (!hasMatch && !matchesSearch(nodeKey, undefined, search)) return null;
  }

  return (
    <div>
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center gap-2 px-3 py-1.5 text-left hover:bg-neutral-800/60 rounded transition-colors"
        style={{ paddingLeft: `${depth * 14 + 12}px` }}
      >
        <span className="text-neutral-500 text-xs w-3">{open ? '▼' : '▶'}</span>
        <span className="text-neutral-300 text-sm font-semibold">{label}</span>
      </button>
      {open &&
        entries.map(([k, v]) => (
          <TreeNode
            key={k}
            nodeKey={k}
            value={v}
            path={`${path}.${k}`}
            depth={depth + 1}
            onSelect={onSelect}
            search={search}
            forceExpand={forceExpand}
          />
        ))}
    </div>
  );
}

// ─── Modal ────────────────────────────────────────────────────────────────────

export interface PathPickerModalProps {
  /** The field being edited */
  field: FieldMapping;
  /**
   * For scope='header': pass the entire raw document object.
   * For scope='item':   pass the first item node directly.
   */
  treeRoot: Record<string, unknown>;
  onSelect: (path: string) => void;
  onClose: () => void;
}

export function PathPickerModal({ field, treeRoot, onSelect, onClose }: PathPickerModalProps): React.JSX.Element {
  const [search, setSearch] = useState('');
  const [forceExpand, setForceExpand] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    searchRef.current?.focus();
    const handle = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [onClose]);

  useEffect(() => {
    setForceExpand(!!search);
  }, [search]);

  const isItem = field.scope === 'item';
  const scopeLabel = isItem ? 'Campo dentro de cada línea de producto' : 'Campo del encabezado de factura';
  const scopeColor = isItem ? 'text-amber-400' : 'text-blue-400';
  const entries = Object.entries(treeRoot).filter(([k]) => !shouldSkipKey(k));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />

      {/* Panel */}
      <div className="relative w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl
        border border-neutral-700 bg-neutral-900 shadow-2xl overflow-hidden">

        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-neutral-800">
          <div>
            <p className={`text-xs font-semibold uppercase tracking-wider mb-1 ${scopeColor}`}>
              {scopeLabel}
            </p>
            <p className="text-base font-bold text-neutral-100">
              Selecciona el campo para:{' '}
              <span className="text-green-400">{field.label}</span>
            </p>
            <p className="text-xs text-neutral-500 mt-0.5">
              Haz clic en el valor que deseas asignar a esta columna
            </p>
          </div>
          <button onClick={onClose}
            className="text-neutral-500 hover:text-neutral-200 transition-colors mt-0.5 shrink-0">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Search */}
        <div className="px-5 py-3 border-b border-neutral-800">
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500"
              fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
            </svg>
            <input
              ref={searchRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre de campo o valor..."
              className="w-full bg-neutral-800 border border-neutral-700 rounded-lg pl-9 pr-3 py-2
                text-sm text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-green-500"
            />
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 px-5 py-2 border-b border-neutral-800/60 bg-neutral-950/40">
          <span className="flex items-center gap-1.5 text-xs text-neutral-500">
            <span className="text-blue-400 font-mono">→</span> Elemento XML
          </span>
          <span className="flex items-center gap-1.5 text-xs text-neutral-500">
            <span className="text-purple-400 font-mono">⬡</span> Atributo
          </span>
          <span className="text-xs text-neutral-600">Los campos en verde son seleccionables</span>
        </div>

        {/* Tree */}
        <div className="flex-1 overflow-y-auto py-2">
          {entries.map(([k, v]) => (
            <TreeNode
              key={k}
              nodeKey={k}
              value={v}
              path={k}
              depth={0}
              onSelect={(path) => { onSelect(path); onClose(); }}
              search={search}
              forceExpand={forceExpand}
            />
          ))}
          {entries.length === 0 && (
            <p className="text-neutral-600 text-sm text-center py-8">
              Carga un XML primero para explorar su estructura
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-neutral-800 bg-neutral-950/40">
          <p className="text-xs text-neutral-600">Presiona Esc para cerrar sin cambios</p>
          <button onClick={onClose}
            className="px-3 py-1.5 text-sm rounded-lg border border-neutral-700 text-neutral-400
              hover:text-neutral-200 transition-colors">
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}
