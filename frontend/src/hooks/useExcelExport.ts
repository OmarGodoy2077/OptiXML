import { useState, useCallback } from 'react';
import { useAppStore } from '../store/useAppStore';
import { exportToExcel } from '../lib/excel/exporter';

export function useExcelExport() {
  const { parsedData, fieldMappings, sessionType } = useAppStore();
  const [exporting, setExporting] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);

  const doExport = useCallback(() => {
    if (!sessionType || parsedData.length === 0) return;
    setExporting(true);
    setLastError(null);

    try {
      exportToExcel(parsedData, fieldMappings, sessionType);
    } catch (err) {
      setLastError((err as Error).message);
    } finally {
      setExporting(false);
    }
  }, [parsedData, fieldMappings, sessionType]);

  return { doExport, exporting, lastError, canExport: parsedData.length > 0 && !!sessionType };
}
