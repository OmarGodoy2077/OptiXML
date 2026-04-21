import type { FieldMapping, FelDocument, ParsedInvoice } from '../../types/xml.types';

// ─── Path navigation ──────────────────────────────────────────────────────────

/**
 * Navigates a nested object by a dot-separated path.
 * Supports numeric array indices (e.g. "Items.Item.0.Cantidad").
 */
export function extractByPath(obj: unknown, path: string): unknown {
  if (!path) return obj;
  const parts = path.split('.');
  let current: unknown = obj;

  for (const part of parts) {
    if (current === null || current === undefined) return undefined;
    if (Array.isArray(current)) {
      const idx = parseInt(part, 10);
      current = isNaN(idx) ? undefined : current[idx];
    } else if (typeof current === 'object') {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return current;
}

/** Ensures a value that might be a single object or array is always an array. */
export function normalizeToArray<T>(value: T | T[] | null | undefined): T[] {
  if (value === null || value === undefined) return [];
  return Array.isArray(value) ? value : [value];
}

// ─── Multi-row mapping ────────────────────────────────────────────────────────

/**
 * Applies field mappings to a single FelDocument.
 * Returns ONE row per product line (item).
 * Header fields (invoice-level) are repeated on every row.
 * If no items are found, returns a single row with null item fields.
 */
export function applyMappings(
  doc: FelDocument,
  mappings: FieldMapping[],
  itemsRootPath: string,
): ParsedInvoice[] {
  const headerMappings = mappings.filter((m) => m.scope === 'header');
  const itemMappings   = mappings.filter((m) => m.scope === 'item');

  // Extract header fields once
  const headerBase: ParsedInvoice = { _fileName: doc.fileName };
  for (const m of headerMappings) {
    headerBase[m.id] = coerce(extractByPath(doc.raw, m.path), m.format);
  }

  // Resolve items array (could be object or array depending on count)
  const rawItems = extractByPath(doc.raw, itemsRootPath);
  const items = normalizeToArray(rawItems as Record<string, unknown> | Record<string, unknown>[]);

  if (items.length === 0 || itemMappings.length === 0) {
    const row = { ...headerBase };
    for (const m of itemMappings) row[m.id] = null;
    return [row];
  }

  // One row per item
  return items.map((item) => {
    const row: ParsedInvoice = { ...headerBase };
    for (const m of itemMappings) {
      row[m.id] = coerce(extractByPath(item, m.path), m.format);
    }
    return row;
  });
}

function coerce(value: unknown, format: FieldMapping['format']): string | number | null {
  if (value === undefined || value === null) return null;
  // Guard: fast-xml-parser may produce JS NaN for malformed numeric attributes
  if (typeof value === 'number' && isNaN(value)) return null;
  const str = String(value).trim();
  if (!str) return null;
  if (format === 'number' || format === 'currency') {
    const n = parseFloat(str.replace(/,/g, ''));
    return isNaN(n) ? null : n;
  }
  return str;
}

// ─── Tree traversal for auto-detect & path picker ────────────────────────────

const SKIP_KEY_PREFIXES = ['ds:', 'xades:', '@_xmlns', '@_xsi:schemaLocation'];

export function shouldSkipKey(key: string): boolean {
  return SKIP_KEY_PREFIXES.some((p) => key.startsWith(p));
}

/** Recursively collects all leaf dot-paths from a parsed XML object. */
export function collectPaths(obj: unknown, prefix = '', depth = 0, maxDepth = 12): string[] {
  if (depth > maxDepth || obj === null || obj === undefined) return [];
  if (typeof obj !== 'object') return prefix ? [prefix] : [];

  const paths: string[] = [];

  if (Array.isArray(obj)) {
    if (obj.length > 0) {
      paths.push(...collectPaths(obj[0], `${prefix}.0`, depth + 1, maxDepth));
    }
    return paths;
  }

  for (const key of Object.keys(obj as Record<string, unknown>)) {
    if (shouldSkipKey(key)) continue;
    const fullKey = prefix ? `${prefix}.${key}` : key;
    const child = (obj as Record<string, unknown>)[key];
    if (typeof child === 'object' && child !== null) {
      paths.push(...collectPaths(child, fullKey, depth + 1, maxDepth));
    } else {
      paths.push(fullKey);
    }
  }
  return paths;
}

// ─── Auto-detect helpers ──────────────────────────────────────────────────────

const HEADER_HINTS: Record<string, string[]> = {
  uuid:           ['NumeroAutorizacion.#text', 'NumeroAutorizacion'],
  serie:          ['NumeroAutorizacion.@_Serie'],
  numero:         ['NumeroAutorizacion.@_Numero'],
  fechaEmision:   ['@_FechaHoraEmision'],
  tipo:           ['DatosGenerales.@_Tipo'],
  moneda:         ['@_CodigoMoneda'],
  nitEmisor:      ['@_NITEmisor'],
  nombreEmisor:   ['@_NombreEmisor'],
  nitReceptor:    ['@_IDReceptor'],
  nombreReceptor: ['@_NombreReceptor'],
  granTotal:      ['GranTotal'],
};

const ITEM_HINTS: Record<string, string[]> = {
  numeroLinea:    ['@_NumeroLinea'],
  descripcion:    ['Descripcion'],
  cantidad:       ['Cantidad'],
  precioUnitario: ['PrecioUnitario'],
  descuento:      ['Descuento'],
  iva:            ['MontoImpuesto'],
  totalLinea:     ['dte:Total', 'Total'],
};

export function autoDetectHeaderPath(doc: FelDocument, fieldId: string): string {
  const allPaths = collectPaths(doc.raw);
  const hints = HEADER_HINTS[fieldId] ?? [];
  for (const hint of hints) {
    const match = allPaths.find((p) => p.endsWith(hint));
    if (match) return match;
  }
  return '';
}

export function autoDetectItemPath(itemNode: Record<string, unknown>, fieldId: string): string {
  const allPaths = collectPaths(itemNode);
  const hints = ITEM_HINTS[fieldId] ?? [];
  for (const hint of hints) {
    const match = allPaths.find((p) => p.endsWith(hint));
    if (match) return match;
  }
  return '';
}

/** Finds the path inside a document that points to the items array/object. */
export function autoDetectItemsRootPath(doc: FelDocument): string {
  function search(obj: unknown, prefix: string, depth: number): string | null {
    if (depth > 12 || !obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
    const rec = obj as Record<string, unknown>;
    for (const key of Object.keys(rec)) {
      if (shouldSkipKey(key)) continue;
      const fullPath = prefix ? `${prefix}.${key}` : key;
      if (key === 'dte:Item') return fullPath;
      const found = search(rec[key], fullPath, depth + 1);
      if (found) return found;
    }
    return null;
  }
  return search(doc.raw, '', 0) ?? 'dte:GTDocumento.dte:SAT.dte:DTE.dte:DatosEmision.dte:Items.dte:Item';
}
