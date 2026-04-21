import { useCallback } from 'react';
import { useAppStore } from '../store/useAppStore';
import {
  applyMappings,
  autoDetectHeaderPath,
  autoDetectItemPath,
  autoDetectItemsRootPath,
  extractByPath,
  normalizeToArray,
} from '../lib/xml/extractor';

export function useFieldMapper() {
  const {
    rawFiles,
    fieldMappings,
    itemsRootPath,
    setFieldMappings,
    setItemsRootPath,
    setParsedData,
  } = useAppStore();

  /** Re-applies current mappings to all documents and refreshes the table. */
  const rebuildTable = useCallback(() => {
    const rows = rawFiles.flatMap((doc) => applyMappings(doc, fieldMappings, itemsRootPath));
    setParsedData(rows);
  }, [rawFiles, fieldMappings, itemsRootPath, setParsedData]);

  /** Auto-detects all paths from the first loaded document. */
  const autoDetect = useCallback(() => {
    if (rawFiles.length === 0) return;
    const first = rawFiles[0];

    // Detect items root path
    const detectedItemsPath = autoDetectItemsRootPath(first);
    setItemsRootPath(detectedItemsPath);

    // Get first item node for item-scoped fields
    const rawItems = extractByPath(first.raw, detectedItemsPath);
    const items = normalizeToArray(rawItems as Record<string, unknown> | Record<string, unknown>[]);
    const firstItem = (items[0] ?? {}) as Record<string, unknown>;

    const updated = fieldMappings.map((f) => {
      if (f.scope === 'header') {
        const detected = autoDetectHeaderPath(first, f.id);
        return detected ? { ...f, path: detected } : f;
      } else {
        const detected = autoDetectItemPath(firstItem, f.id);
        return detected ? { ...f, path: detected } : f;
      }
    });

    setFieldMappings(updated);
  }, [rawFiles, fieldMappings, setFieldMappings, setItemsRootPath]);

  return { rebuildTable, autoDetect };
}
