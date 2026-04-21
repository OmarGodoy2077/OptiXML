export type SessionType = 'COMPRAS' | 'VENTAS';

export interface FieldMapping {
  id: string;
  label: string;
  /**
   * For scope='header': full dot-path from document root.
   * For scope='item':   dot-path relative to each item node.
   */
  path: string;
  /** 'header' = invoice-level field, 'item' = per-product-line field */
  scope: 'header' | 'item';
  required: boolean;
  format: 'text' | 'number' | 'date' | 'currency';
}

export interface ParsedInvoice {
  [key: string]: string | number | null;
}

export interface ParseError {
  fileName: string;
  message: string;
}

export interface ParseProgress {
  total: number;
  processed: number;
}

export interface FelDocument {
  raw: Record<string, unknown>;
  fileName: string;
}
