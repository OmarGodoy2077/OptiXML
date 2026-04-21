import React, { useCallback, useMemo, useRef, useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { useXmlParser } from '../hooks/useXmlParser';
import { extractByPath } from '../lib/xml/extractor';

export function UploadZone(): React.JSX.Element {
  const { progress, errors, rawFiles, fieldMappings } = useAppStore();
  const { processFiles } = useXmlParser();
  const [dragging, setDragging] = useState(false);
  const [errorsExpanded, setErrorsExpanded] = useState(false);
  const [formatExpanded, setFormatExpanded] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback(
    (files: FileList | null) => {
      if (!files || files.length === 0) return;
      const xmlFiles = Array.from(files).filter((f) => f.name.endsWith('.xml'));
      if (xmlFiles.length === 0) return;
      void processFiles(xmlFiles);
    },
    [processFiles],
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      handleFiles(e.dataTransfer.files);
    },
    [handleFiles],
  );

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(true);
  };

  const pct =
    progress.total > 0 ? Math.round((progress.processed / progress.total) * 100) : 0;

  const isLoading = progress.total > 0 && progress.processed < progress.total;
  const isDone = progress.total > 0 && progress.processed >= progress.total;

  // Format validation: files that parsed but have no UUID → likely wrong format
  const uuidPath = useMemo(
    () => fieldMappings.find((m) => m.id === 'uuid')?.path ?? '',
    [fieldMappings],
  );

  const unknownFormatFiles = useMemo(() => {
    if (!uuidPath) return [];
    return rawFiles.filter((doc) => {
      const val = extractByPath(doc.raw, uuidPath);
      return val === undefined || val === null || String(val).trim() === '';
    });
  }, [rawFiles, uuidPath]);

  const successCount = rawFiles.length;
  const errorCount = errors.length;
  const formatWarnCount = unknownFormatFiles.length;
  const allOk = isDone && errorCount === 0 && formatWarnCount === 0;

  return (
    <div className="space-y-4">
      {/* Drop zone */}
      <div
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={() => setDragging(false)}
        onClick={() => inputRef.current?.click()}
        className={`
          relative flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed
          cursor-pointer select-none transition-all duration-200 p-10
          ${dragging
            ? 'border-green-400 bg-green-400/10 scale-[1.01]'
            : 'border-neutral-600 bg-neutral-800/50 hover:border-green-500 hover:bg-neutral-800'
          }
        `}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".xml"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />

        <svg className="w-12 h-12 text-neutral-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
        </svg>

        <div className="text-center">
          <p className="text-sm font-medium text-neutral-200">
            Arrastra archivos XML aquí o{' '}
            <span className="text-green-400 underline">haz clic para seleccionar</span>
          </p>
          <p className="text-xs text-neutral-500 mt-1">
            Solo archivos .xml · Puedes cargar múltiples a la vez
          </p>
        </div>
      </div>

      {/* Progress bar */}
      {isLoading && (
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-neutral-400">
            <span>Procesando {progress.processed} de {progress.total} archivos…</span>
            <span>{pct}%</span>
          </div>
          <div className="h-2 rounded-full bg-neutral-700 overflow-hidden">
            <div
              className="h-full rounded-full bg-green-500 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      )}

      {/* ── Upload verification panel ───────────────────────────────────────── */}
      {isDone && (
        <div className="rounded-xl border overflow-hidden"
          style={{ borderColor: allOk ? '#166534' : errorCount > 0 ? '#7f1d1d' : '#92400e' }}>

          {/* Summary header */}
          <div className={`flex items-center gap-4 flex-wrap px-4 py-3
            ${allOk ? 'bg-green-950/40' : errorCount > 0 ? 'bg-red-950/30' : 'bg-amber-950/30'}`}>

            {/* All-OK badge */}
            {allOk && (
              <span className="flex items-center gap-1.5 text-sm font-semibold text-green-400">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                Verificación completa — sin errores
              </span>
            )}

            {/* Processed OK */}
            <span className="flex items-center gap-1.5 text-sm text-green-400">
              <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              {successCount} archivo{successCount !== 1 ? 's' : ''} procesado{successCount !== 1 ? 's' : ''}
            </span>

            {/* Parse errors */}
            {errorCount > 0 && (
              <button
                onClick={() => setErrorsExpanded((v) => !v)}
                className="flex items-center gap-1.5 text-sm text-red-400 hover:text-red-300 transition-colors"
              >
                <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 11-16 0 8 8 0 0116 0zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
                {errorCount} con error de lectura
                <span className="text-neutral-500 text-xs">{errorsExpanded ? '▲' : '▼'}</span>
              </button>
            )}

            {/* Format warnings */}
            {formatWarnCount > 0 && (
              <button
                onClick={() => setFormatExpanded((v) => !v)}
                className="flex items-center gap-1.5 text-sm text-amber-400 hover:text-amber-300 transition-colors"
              >
                <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {formatWarnCount} con formato no reconocido
                <span className="text-neutral-500 text-xs">{formatExpanded ? '▲' : '▼'}</span>
              </button>
            )}
          </div>

          {/* Parse error detail */}
          {errorsExpanded && errorCount > 0 && (
            <div className="border-t border-red-900/50 bg-red-950/20 px-4 py-3 space-y-1.5 max-h-40 overflow-y-auto">
              <p className="text-xs font-semibold text-red-400 mb-2">
                Archivos que no pudieron leerse (XML inválido o corrupto):
              </p>
              {errors.map((err, i) => (
                <div key={i} className="flex items-start gap-2">
                  <svg className="w-3.5 h-3.5 text-red-500 mt-0.5 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 11-16 0 8 8 0 0116 0zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                  <div className="min-w-0">
                    <span className="text-xs font-medium text-red-300 block truncate">{err.fileName}</span>
                    <span className="text-xs text-red-500">{err.message}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Format warning detail */}
          {formatExpanded && formatWarnCount > 0 && (
            <div className="border-t border-amber-900/50 bg-amber-950/20 px-4 py-3 space-y-1.5 max-h-40 overflow-y-auto">
              <p className="text-xs font-semibold text-amber-400 mb-2">
                Archivos cargados pero sin UUID detectado — podrían tener estructura diferente.
                Ve a <span className="italic">Mapeo de campos</span> y usa Auto-detectar para ajustar las rutas.
              </p>
              {unknownFormatFiles.map((doc, i) => (
                <div key={i} className="flex items-center gap-2">
                  <svg className="w-3.5 h-3.5 text-amber-500 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  <span className="text-xs text-amber-300 truncate">{doc.fileName}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
