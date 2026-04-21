import { create } from 'zustand';
import type {
  SessionType,
  FieldMapping,
  FelDocument,
  ParsedInvoice,
  ParseError,
} from '../types/xml.types';

// ─── Default configuration ───────────────────────────────────────────────────

/** Path to the items array inside a parsed FEL document. */
export const DEFAULT_ITEMS_ROOT_PATH =
  'dte:GTDocumento.dte:SAT.dte:DTE.dte:DatosEmision.dte:Items.dte:Item';

export const DEFAULT_FIELD_MAPPINGS: FieldMapping[] = [
  // ── Header fields (invoice level) ──
  {
    id: 'uuid', label: 'UUID Autorización',
    path: 'dte:GTDocumento.dte:SAT.dte:DTE.dte:Certificacion.dte:NumeroAutorizacion.#text',
    scope: 'header', required: true, format: 'text',
  },
  {
    id: 'serie', label: 'Serie',
    path: 'dte:GTDocumento.dte:SAT.dte:DTE.dte:Certificacion.dte:NumeroAutorizacion.@_Serie',
    scope: 'header', required: false, format: 'text',
  },
  {
    id: 'numero', label: 'Número',
    path: 'dte:GTDocumento.dte:SAT.dte:DTE.dte:Certificacion.dte:NumeroAutorizacion.@_Numero',
    scope: 'header', required: false, format: 'text',
  },
  {
    id: 'fechaEmision', label: 'Fecha Emisión',
    path: 'dte:GTDocumento.dte:SAT.dte:DTE.dte:DatosEmision.dte:DatosGenerales.@_FechaHoraEmision',
    scope: 'header', required: true, format: 'date',
  },
  {
    id: 'tipo', label: 'Tipo DTE',
    path: 'dte:GTDocumento.dte:SAT.dte:DTE.dte:DatosEmision.dte:DatosGenerales.@_Tipo',
    scope: 'header', required: true, format: 'text',
  },
  {
    id: 'moneda', label: 'Moneda',
    path: 'dte:GTDocumento.dte:SAT.dte:DTE.dte:DatosEmision.dte:DatosGenerales.@_CodigoMoneda',
    scope: 'header', required: false, format: 'text',
  },
  {
    id: 'nitEmisor', label: 'NIT Emisor',
    path: 'dte:GTDocumento.dte:SAT.dte:DTE.dte:DatosEmision.dte:Emisor.@_NITEmisor',
    scope: 'header', required: true, format: 'text',
  },
  {
    id: 'nombreEmisor', label: 'Nombre Emisor',
    path: 'dte:GTDocumento.dte:SAT.dte:DTE.dte:DatosEmision.dte:Emisor.@_NombreEmisor',
    scope: 'header', required: true, format: 'text',
  },
  {
    id: 'nitReceptor', label: 'NIT Receptor',
    path: 'dte:GTDocumento.dte:SAT.dte:DTE.dte:DatosEmision.dte:Receptor.@_IDReceptor',
    scope: 'header', required: true, format: 'text',
  },
  {
    id: 'nombreReceptor', label: 'Nombre Receptor',
    path: 'dte:GTDocumento.dte:SAT.dte:DTE.dte:DatosEmision.dte:Receptor.@_NombreReceptor',
    scope: 'header', required: true, format: 'text',
  },
  {
    id: 'granTotal', label: 'Gran Total Factura',
    path: 'dte:GTDocumento.dte:SAT.dte:DTE.dte:DatosEmision.dte:Totales.dte:GranTotal',
    scope: 'header', required: true, format: 'currency',
  },

  // ── Item fields (per product line — paths are relative to each dte:Item node) ──
  {
    id: 'numeroLinea', label: 'No. Línea',
    path: '@_NumeroLinea',
    scope: 'item', required: false, format: 'number',
  },
  {
    id: 'descripcion', label: 'Descripción',
    path: 'dte:Descripcion',
    scope: 'item', required: false, format: 'text',
  },
  {
    id: 'cantidad', label: 'Cantidad',
    path: 'dte:Cantidad',
    scope: 'item', required: false, format: 'number',
  },
  {
    id: 'precioUnitario', label: 'Precio Unitario',
    path: 'dte:PrecioUnitario',
    scope: 'item', required: false, format: 'currency',
  },
  {
    id: 'descuento', label: 'Descuento',
    path: 'dte:Descuento',
    scope: 'item', required: false, format: 'currency',
  },
  {
    id: 'iva', label: 'IVA',
    path: 'dte:Impuestos.dte:Impuesto.dte:MontoImpuesto',
    scope: 'item', required: false, format: 'currency',
  },
  {
    id: 'totalLinea', label: 'Total Línea',
    path: 'dte:Total',
    scope: 'item', required: false, format: 'currency',
  },
];

// ─── Slice interfaces ─────────────────────────────────────────────────────────

interface UploadSlice {
  sessionType: SessionType | null;
  rawFiles: FelDocument[];
  progress: { total: number; processed: number };
  errors: ParseError[];
  setSessionType: (type: SessionType) => void;
  addParsedFile: (doc: FelDocument) => void;
  setProgress: (total: number, processed: number) => void;
  addError: (err: ParseError) => void;
  resetUpload: () => void;
}

interface MapperSlice {
  fieldMappings: FieldMapping[];
  itemsRootPath: string;
  setFieldMappings: (mappings: FieldMapping[]) => void;
  updateFieldPath: (id: string, path: string) => void;
  setItemsRootPath: (path: string) => void;
  resetMapper: () => void;
}

interface TableSlice {
  parsedData: ParsedInvoice[];
  globalFilter: string;
  setParsedData: (data: ParsedInvoice[]) => void;
  setGlobalFilter: (filter: string) => void;
  resetTable: () => void;
}

type AppStore = UploadSlice & MapperSlice & TableSlice & { resetAll: () => void };

// ─── Store ────────────────────────────────────────────────────────────────────

export const useAppStore = create<AppStore>((set) => ({
  // upload
  sessionType: null,
  rawFiles: [],
  progress: { total: 0, processed: 0 },
  errors: [],
  setSessionType: (type) => set({ sessionType: type }),
  addParsedFile: (doc) => set((s) => ({ rawFiles: [...s.rawFiles, doc] })),
  setProgress: (total, processed) => set({ progress: { total, processed } }),
  addError: (err) => set((s) => ({ errors: [...s.errors, err] })),
  resetUpload: () => set({ rawFiles: [], progress: { total: 0, processed: 0 }, errors: [] }),

  // mapper
  fieldMappings: DEFAULT_FIELD_MAPPINGS,
  itemsRootPath: DEFAULT_ITEMS_ROOT_PATH,
  setFieldMappings: (mappings) => set({ fieldMappings: mappings }),
  updateFieldPath: (id, path) =>
    set((s) => ({
      fieldMappings: s.fieldMappings.map((f) => (f.id === id ? { ...f, path } : f)),
    })),
  setItemsRootPath: (path) => set({ itemsRootPath: path }),
  resetMapper: () =>
    set({ fieldMappings: DEFAULT_FIELD_MAPPINGS, itemsRootPath: DEFAULT_ITEMS_ROOT_PATH }),

  // table
  parsedData: [],
  globalFilter: '',
  setParsedData: (data) => set({ parsedData: data }),
  setGlobalFilter: (filter) => set({ globalFilter: filter }),
  resetTable: () => set({ parsedData: [], globalFilter: '' }),

  // global reset
  resetAll: () =>
    set({
      sessionType: null,
      rawFiles: [],
      progress: { total: 0, processed: 0 },
      errors: [],
      fieldMappings: DEFAULT_FIELD_MAPPINGS,
      itemsRootPath: DEFAULT_ITEMS_ROOT_PATH,
      parsedData: [],
      globalFilter: '',
    }),
}));
