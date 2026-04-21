# OptiXML — Guía de uso

Procesador local de facturas electrónicas **FEL** (SAT Guatemala).
Convierte XMLs de compras o ventas en una tabla filtrable y los exporta a Excel profesional.

---

## Requisitos previos

| Herramienta | Versión mínima |
|---|---|
| Node.js | 18 LTS o superior |
| npm | 9 o superior |

Verifica con:

```bash
node --version
npm --version
```

---

## Instalación (primera vez)

```bash
# 1. Clona o descarga el proyecto
cd "Proyectos FullStack/OptiXML"

# 2. Instala todas las dependencias (frontend + backend en un solo comando)
npm install
```

---

## Levantar el servidor de desarrollo

```bash
npm run dev
```

Abre tu navegador en:

```
http://localhost:5173
```

> El servidor tiene hot-reload: cualquier cambio en el código se refleja automáticamente sin reiniciar.

---

## Flujo completo de uso

### Paso 1 — Seleccionar tipo de sesión

Al abrir la aplicación verás dos tarjetas grandes:

- **🟦 COMPRAS** — para facturas recibidas de proveedores
- **🟩 VENTAS** — para facturas emitidas a clientes

Haz clic en la que corresponda. Esta selección **queda bloqueada** durante la sesión; para cambiarla usa el botón **"Limpiar todo"** en la esquina superior derecha.

---

### Paso 2 — Cargar archivos XML

Estás en la pestaña **Cargar XMLs**.

**Opciones para cargar:**

- **Arrastra y suelta** uno o varios archivos `.xml` directamente sobre la zona punteada.
- **Haz clic** en la zona para abrir el selector de archivos del sistema.

**Durante la carga verás:**

- Barra de progreso en tiempo real: `Procesando X de Y archivos…`
- Contador de archivos cargados correctamente (verde).
- Lista de errores por archivo corrupto o inválido (rojo). Los errores no detienen el resto del procesamiento.

Puedes cargar archivos **en múltiples tandas**; los nuevos se acumulan a los anteriores.

Cuando hayas cargado los XMLs, haz clic en **"Continuar a mapeo de campos"**.

---

### Paso 3 — Mapeo de campos

Estás en la pestaña **Mapeo de campos**.

Aquí se muestra una tabla con tres columnas:

| Columna | Descripción |
|---|---|
| **Campo** | Nombre legible del campo (ej. `NIT Emisor`) |
| **Ruta XML** | Ruta dot-notation que apunta al valor en el XML parseado |
| **Ejemplo detectado** | Valor real extraído del primer archivo cargado |

**Botón "Auto-detectar"**

Escanea el primer XML cargado y sugiere rutas automáticamente para todos los campos. Úsalo siempre como punto de partida.

**Editar una ruta manualmente**

Si la SAT cambia la estructura del XML, haz clic en el ícono de lápiz (o directamente sobre la ruta) para editarla:

- Escribe la nueva ruta en notación dot, por ejemplo:
  ```
  dte:SAT.dte:DTE.dte:DatosEmision.dte:Emisor.@_NITEmisor
  ```
- Presiona **Enter** para confirmar o **Escape** para cancelar.
- La tabla se actualiza automáticamente con el nuevo valor.

**Indicadores visuales:**

- Punto **verde** = campo requerido.
- Fila en **rojo tenue** = campo requerido sin valor detectado (revisar la ruta).
- Badge de formato: `text` · `number` · `currency` · `date`.

Cuando las rutas estén correctas, haz clic en **"Ver tabla y exportar"**.

---

### Paso 4 — Tabla y exportación

Estás en la pestaña **Tabla / Exportar**.

**Barra de herramientas:**

- **Búsqueda global** — filtra todas las columnas simultáneamente (debounce 300 ms).
- **Selector de paginación** — 25 / 50 / 100 / 250 filas por página.
- **Contador** de filas totales.

**Tabla AG-Grid:**

- Ordena por cualquier columna haciendo clic en el encabezado.
- Filtra por columna con el ícono de filtro en cada header.
- Redimensiona columnas arrastrando los bordes.
- Virtual scrolling automático para datasets grandes.

**Footer de totales:**

Debajo de la tabla aparece un resumen con la **suma total** de todas las columnas numéricas y de moneda: Cantidad, Precio Unitario, Descuento, IVA y Total.

---

### Paso 5 — Exportar a Excel

Haz clic en el botón **"Exportar [COMPRAS|VENTAS] a Excel"**.

El archivo se descarga automáticamente con el nombre:

```
FEL_COMPRA_20251010_170131.xlsx
FEL_VENTA_20251010_170131.xlsx
```

**Formato del archivo generado:**

| Característica | Detalle |
|---|---|
| Hoja | `FACTURAS` |
| Fila 1 | Encabezados — fondo azul `#1E40AF`, texto blanco, negrita |
| Filas pares | Fondo `#F9FAFB` (zebra striping) |
| Columnas numéricas | Formato `Q #,##0.00` |
| Columnas de fecha | Formato `yyyy-mm-dd hh:mm:ss` |
| Última fila | Totales con fórmulas `=SUM()` nativas de Excel |
| Fila 1 congelada | Sí — permite desplazarse sin perder el encabezado |
| Filtros automáticos | Sí — activos en todos los encabezados |

---

### Paso 6 — Limpiar y empezar de nuevo

Haz clic en **"Limpiar todo"** (esquina superior derecha del navbar).

Esto resetea completamente:

- El tipo de sesión seleccionado
- Todos los archivos cargados
- El mapeo de campos (vuelve a los valores por defecto)
- La tabla de datos
- El filtro global

Volverás a la pantalla de selección de sesión para comenzar un ciclo nuevo.

---

## Scripts disponibles

```bash
# Servidor de desarrollo con hot-reload
npm run dev

# Build de producción (TypeScript + Vite)
npm run build

# Verificar errores de TypeScript y ESLint
npm run lint

# Formatear código con Prettier
npm run format
```

---

## Estructura de archivos clave

```
frontend/src/
├── App.tsx                     # Layout principal, SessionSelector, tabs
├── store/
│   └── useAppStore.ts          # Estado global (Zustand) — upload + mapper + table
├── lib/
│   ├── xml/
│   │   ├── parser.ts           # parseBatch() — lotes de 50 con Promise.allSettled
│   │   └── extractor.ts        # extractByPath(), applyMappings(), autoDetectPath()
│   └── excel/
│       └── exporter.ts         # exportToExcel() — formato profesional
├── components/
│   ├── UploadZone.tsx          # Drag & drop + barra de progreso
│   ├── FieldMapper.tsx         # Tabla de mapeo editable inline
│   ├── InvoiceTable.tsx        # AG-Grid con filtros, paginación y totales
│   └── ExportButton.tsx        # Botón de descarga con estado
├── hooks/
│   ├── useXmlParser.ts         # Orquesta parseo y actualiza store
│   ├── useFieldMapper.ts       # Auto-detección y rebuild de tabla
│   └── useExcelExport.ts       # Trigger de exportación
└── types/
    └── xml.types.ts            # SessionType, FieldMapping, FelDocument, etc.
```

---

## Notas técnicas

- **Sin persistencia** — todo vive en memoria. Al cerrar o recargar la pestaña los datos se pierden.
- **Sin backend** — 100% procesamiento en el navegador.
- **Sesiones independientes** — COMPRAS y VENTAS nunca se mezclan en la misma sesión.
- **Estructura XML dinámica** — si la SAT modifica atributos o nodos, ajusta las rutas en el Paso 3 sin tocar código.
- Los nodos `ds:Signature` y `ds:KeyInfo` son ignorados automáticamente por el extractor (no contienen datos contables).
