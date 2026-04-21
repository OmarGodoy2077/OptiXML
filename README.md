# FEL Processor - Procesador de Facturas Electronicas Guatemala

## Descripcion
Herramienta web local para procesamiento rapido de XMLs FEL de la SAT de Guatemala.

Permite cargar lotes de facturas de compras y ventas, mapear campos de forma dinamica, previsualizar datos y exportar resultados a Excel sin depender de base de datos ni servicios en la nube.

## Caracteristicas
- Procesamiento rapido de XMLs FEL (compras y ventas por separado)
- Mapeo dinamico de campos
- Vista previa de datos antes de exportar
- Exportacion a Excel profesional
- Flujo sin persistencia: cargar -> procesar -> exportar -> limpiar -> repetir
- 100% offline

## Requisitos
- Node.js 20+
- npm o yarn

## Instalacion
```bash
# Instalar todas las dependencias (root + workspaces)
cd .
npm install
```

## Iniciar desarrollo
```bash
# Iniciar frontend en modo desarrollo desde la raiz
cd .
npm run dev
```

## Backend (opcional)
```bash
# Iniciar backend si se implementa parseo pesado
cd .
npm run backend:dev
```

## Estructura  del proyecto
```text
OptiXML/
|- backend/
|  |- src/
|  |  |- server.ts
|  |  `- parser.ts
|  |- package.json
|  `- tsconfig.json
|- frontend/
|  |- public/
|  |  `- samples/
|  |- src/
|  |  |- components/
|  |  |  |- ui/
|  |  |  |- UploadZone.tsx
|  |  |  |- FieldMapper.tsx
|  |  |  |- InvoiceTable.tsx
|  |  |  `- ExportButton.tsx
|  |  |- hooks/
|  |  |  |- useXmlParser.ts
|  |  |  |- useFieldMapper.ts
|  |  |  `- useExcelExport.ts
|  |  |- lib/
|  |  |  |- xml/
|  |  |  |  |- parser.ts
|  |  |  |  `- extractor.ts
|  |  |  `- excel/
|  |  |     `- exporter.ts
|  |  |- store/
|  |  |  `- useAppStore.ts
|  |  |- types/
|  |  |  `- xml.types.ts
|  |  |- pages/
|  |  |  |- UploadPage.tsx
|  |  |  |- MapperPage.tsx
|  |  |  `- TablePage.tsx
|  |  |- App.tsx
|  |  |- main.tsx
|  |  `- index.css
|  |- index.html
|  |- package.json
|  |- tsconfig.json
|  |- vite.config.ts
|  `- tailwind.config.js
|- .gitignore
|- package.json
`- README.md
```

## Flujo de uso
1. Cargar archivos XML FEL (compras o ventas).
2. Procesar y detectar campos disponibles.
3. Ajustar mapeo de campos segun necesidad.
4. Revisar la vista previa en tabla.
5. Exportar a Excel.
6. Limpiar y repetir con otro lote.

## Notas
- El proyecto esta orientado a uso local en equipos internos.
- No se almacena informacion de forma permanente.
- Si SAT cambia estructura XML, el mapeo dinamico reduce impacto funcional.
