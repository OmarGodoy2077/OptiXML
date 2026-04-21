import { useCallback } from 'react';
import { useAppStore } from '../store/useAppStore';
import { parseBatch } from '../lib/xml/parser';
import { applyMappings } from '../lib/xml/extractor';

export function useXmlParser() {
  const {
    fieldMappings,
    itemsRootPath,
    setProgress,
    addParsedFile,
    addError,
    setParsedData,
    rawFiles,
  } = useAppStore();

  const processFiles = useCallback(
    async (files: File[]) => {
      setProgress(files.length, 0);

      const { docs, errors } = await parseBatch(files, (processed) => {
        setProgress(files.length, processed);
      });

      for (const doc of docs) addParsedFile(doc);
      for (const err of errors) addError(err);

      // flatMap: each doc may produce N rows (one per item line)
      const allDocs = [...rawFiles, ...docs];
      const rows = allDocs.flatMap((doc) => applyMappings(doc, fieldMappings, itemsRootPath));
      setParsedData(rows);

      setProgress(files.length, files.length);
    },
    [fieldMappings, itemsRootPath, setProgress, addParsedFile, addError, setParsedData, rawFiles],
  );

  return { processFiles };
}
