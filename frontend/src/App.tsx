import React, { useState } from 'react';
import { useAppStore } from './store/useAppStore';
import { UploadZone } from './components/UploadZone';
import { FieldMapper } from './components/FieldMapper';
import { InvoiceTable } from './components/InvoiceTable';
import { ExportButton } from './components/ExportButton';
import type { SessionType } from './types/xml.types';

// ─── Session Selector ────────────────────────────────────────────────────────

function SessionSelector(): React.JSX.Element {
  const { setSessionType } = useAppStore();

  return (
    <div className="min-h-screen bg-neutral-950 flex flex-col items-center justify-center gap-10 px-4">
      {/* Logo / title */}
      <div className="text-center">
        <div className="inline-flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-green-500 flex items-center justify-center shadow-lg shadow-green-900/40">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-neutral-100 tracking-tight">OptiXML</h1>
        </div>
        <p className="text-neutral-400 text-base max-w-sm">
          Procesador de facturas electrónicas FEL · SAT Guatemala
        </p>
      </div>

      {/* Session cards */}
      <div className="flex flex-col sm:flex-row gap-5 w-full max-w-xl">
        {(['COMPRAS', 'VENTAS'] as SessionType[]).map((type) => {
          const isCompras = type === 'COMPRAS';
          return (
            <button
              key={type}
              onClick={() => setSessionType(type)}
              className={`
                flex-1 group flex flex-col items-center gap-4 p-8 rounded-2xl border-2
                transition-all duration-200 hover:-translate-y-1
                ${isCompras
                  ? 'border-blue-700 bg-blue-950/40 hover:bg-blue-900/50 hover:border-blue-500 hover:shadow-xl hover:shadow-blue-900/30'
                  : 'border-green-700 bg-green-950/40 hover:bg-green-900/50 hover:border-green-500 hover:shadow-xl hover:shadow-green-900/30'
                }
              `}
            >
              <span className={`text-5xl ${isCompras ? 'group-hover:scale-110' : 'group-hover:scale-110'} transition-transform`}>
                {isCompras ? '🟦' : '🟩'}
              </span>
              <div className="text-center">
                <p className={`text-xl font-bold ${isCompras ? 'text-blue-300' : 'text-green-300'}`}>
                  {type}
                </p>
                <p className="text-xs text-neutral-500 mt-1">
                  {isCompras ? 'Facturas recibidas de proveedores' : 'Facturas emitidas a clientes'}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      <p className="text-xs text-neutral-600">
        Selecciona el tipo de sesión para comenzar · Los datos no se mezclan entre sesiones
      </p>
    </div>
  );
}

// ─── Step indicator ──────────────────────────────────────────────────────────

function StepIndicator({ active }: { active: number }): React.JSX.Element {
  const steps = ['Cargar XMLs', 'Mapeo de campos', 'Tabla y exportar'];
  return (
    <div className="flex items-center gap-2">
      {steps.map((label, i) => {
        const step = i + 1;
        const done = active > step;
        const current = active === step;
        return (
          <React.Fragment key={label}>
            <div className="flex items-center gap-1.5">
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors
                ${done ? 'bg-green-500 text-white' : current ? 'bg-green-600 text-white ring-2 ring-green-400/40' : 'bg-neutral-700 text-neutral-500'}
              `}>
                {done ? '✓' : step}
              </div>
              <span className={`text-xs hidden sm:block ${current ? 'text-neutral-200' : 'text-neutral-600'}`}>
                {label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div className={`flex-1 h-px min-w-4 ${done ? 'bg-green-600' : 'bg-neutral-700'}`} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

// ─── Main App ────────────────────────────────────────────────────────────────

type Tab = 'upload' | 'mapper' | 'table';

function App(): React.JSX.Element {
  const { sessionType, rawFiles, parsedData, resetAll } = useAppStore();
  const [tab, setTab] = useState<Tab>('upload');

  if (!sessionType) return <SessionSelector />;

  const isCompras = sessionType === 'COMPRAS';
  const sessionColor = isCompras ? 'text-blue-400' : 'text-green-400';
  const sessionBg    = isCompras ? 'bg-blue-500/10 border-blue-700/50' : 'bg-green-500/10 border-green-700/50';

  const activeStep = tab === 'upload' ? 1 : tab === 'mapper' ? 2 : 3;

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: 'upload',  label: 'Cargar XMLs',    count: rawFiles.length || undefined },
    { id: 'mapper',  label: 'Mapeo de campos' },
    { id: 'table',   label: 'Tabla / Exportar', count: parsedData.length || undefined },
  ];

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100">
      {/* Top nav */}
      <header className="sticky top-0 z-10 border-b border-neutral-800 bg-neutral-950/95 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex items-center justify-between h-14 gap-4">
            {/* Brand */}
            <div className="flex items-center gap-3 shrink-0">
              <div className="w-7 h-7 rounded-lg bg-green-500 flex items-center justify-center">
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <span className="font-bold text-neutral-100 text-sm">OptiXML</span>
            </div>

            {/* Step indicator */}
            <div className="flex-1 max-w-sm hidden md:flex">
              <StepIndicator active={activeStep} />
            </div>

            {/* Session badge + reset */}
            <div className="flex items-center gap-3 shrink-0">
              <div className={`flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-semibold ${sessionBg} ${sessionColor}`}>
                <span>{isCompras ? '🟦' : '🟩'}</span>
                <span>{sessionType}</span>
              </div>
              <button
                onClick={() => { resetAll(); setTab('upload'); }}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border border-neutral-700
                  text-neutral-400 hover:text-red-400 hover:border-red-700 transition-colors"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12" />
                </svg>
                Limpiar todo
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Tab bar */}
      <div className="border-b border-neutral-800 bg-neutral-900/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex gap-1 -mb-px">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`
                  flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors
                  ${tab === t.id
                    ? 'border-green-500 text-green-400'
                    : 'border-transparent text-neutral-500 hover:text-neutral-300 hover:border-neutral-600'
                  }
                `}
              >
                {t.label}
                {t.count !== undefined && (
                  <span className={`text-xs px-1.5 py-0.5 rounded-full font-semibold
                    ${tab === t.id ? 'bg-green-500/20 text-green-400' : 'bg-neutral-700 text-neutral-400'}`}>
                    {t.count}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
        {tab === 'upload' && (
          <div className="space-y-6 max-w-2xl">
            <div>
              <h2 className="text-lg font-semibold text-neutral-100">Cargar archivos XML</h2>
              <p className="text-sm text-neutral-500 mt-1">
                Selecciona o arrastra los archivos FEL de {sessionType.toLowerCase()} para procesarlos.
              </p>
            </div>
            <UploadZone />
            {rawFiles.length > 0 && (
              <button
                onClick={() => setTab('mapper')}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-500 text-white
                  rounded-lg text-sm font-medium transition-colors"
              >
                Continuar a mapeo de campos
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            )}
          </div>
        )}

        {tab === 'mapper' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-neutral-100">Mapeo de campos</h2>
              <p className="text-sm text-neutral-500 mt-1">
                Verifica que las rutas detectadas apunten a los valores correctos. Edítalas si la SAT cambió la estructura.
              </p>
            </div>
            <FieldMapper />
            {rawFiles.length > 0 && (
              <button
                onClick={() => setTab('table')}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-500 text-white
                  rounded-lg text-sm font-medium transition-colors"
              >
                Ver tabla y exportar
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            )}
          </div>
        )}

        {tab === 'table' && (
          <div className="space-y-6">
            <div className="flex items-start justify-between flex-wrap gap-4">
              <div>
                <h2 className="text-lg font-semibold text-neutral-100">Facturas procesadas</h2>
                <p className="text-sm text-neutral-500 mt-1">
                  Vista previa de los datos extraídos. Exporta a Excel cuando esté listo.
                </p>
              </div>
              <ExportButton />
            </div>
            <InvoiceTable />
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
