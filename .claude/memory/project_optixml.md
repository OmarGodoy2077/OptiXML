---
name: OptiXML project context
description: Architecture and feature state of the OptiXML FEL XML processor app
type: project
---

React 18 + TS + Vite + Tailwind + AG-Grid + Zustand + fast-xml-parser + xlsx app for processing Guatemala SAT FEL invoices. No backend, no DB, no Electron.

**Why:** Process batches of FEL XML files locally, export to formatted Excel. The SAT can change XML structure so field mapping must be fully dynamic.

**How to apply:** Keep all features within the 4 core flows: SessionSelect → Upload → FieldMapper → Table/Export.

Core files:
- `frontend/src/store/useAppStore.ts` — single Zustand store with upload/mapper/table slices + `DEFAULT_FIELD_MAPPINGS`
- `frontend/src/lib/xml/parser.ts` — `parseBatch()` with 50-file chunks, `Promise.allSettled`
- `frontend/src/lib/xml/extractor.ts` — `extractByPath()`, `applyMappings()`, `autoDetectPath()`
- `frontend/src/lib/excel/exporter.ts` — `exportToExcel()` with zebra, frozen header, SUM totals, Q currency format
- `frontend/src/App.tsx` — SessionSelector + 3-tab layout (Upload / Mapper / Table)
- All 4 components: UploadZone, FieldMapper, InvoiceTable (AG-Grid Quartz Dark), ExportButton

Build status: `tsc -b && vite build` clean, `eslint` clean (0 errors). Bundle ~1.4MB (AG-Grid + xlsx expected).
