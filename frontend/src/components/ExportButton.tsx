import React from 'react';
import { useExcelExport } from '../hooks/useExcelExport';
import { useAppStore } from '../store/useAppStore';

export function ExportButton(): React.JSX.Element {
  const { doExport, exporting, lastError, canExport } = useExcelExport();
  const { parsedData, sessionType } = useAppStore();

  const label = sessionType === 'COMPRAS' ? 'COMPRAS' : 'VENTAS';

  return (
    <div className="flex items-center gap-3 flex-wrap">
      <button
        onClick={doExport}
        disabled={!canExport || exporting}
        className={`
          flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm
          transition-all duration-200 shadow-lg
          ${canExport && !exporting
            ? 'bg-green-600 hover:bg-green-500 text-white shadow-green-900/40 hover:shadow-green-800/50 hover:-translate-y-0.5'
            : 'bg-neutral-700 text-neutral-500 cursor-not-allowed shadow-none'
          }
        `}
      >
        {exporting ? (
          <>
            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            Generando…
          </>
        ) : (
          <>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Exportar {label} a Excel
          </>
        )}
      </button>

      {canExport && (
        <span className="text-xs text-neutral-500">
          {parsedData.length.toLocaleString()} fila{parsedData.length !== 1 ? 's' : ''} · FEL_{label}_YYYYMMDD_HHMMSS.xlsx
        </span>
      )}

      {lastError && (
        <span className="text-xs text-red-400">Error: {lastError}</span>
      )}
    </div>
  );
}
