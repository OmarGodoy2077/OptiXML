import { XMLParser } from 'fast-xml-parser';
import type { FelDocument, ParseError } from '../../types/xml.types';

export const felXmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  textNodeName: '#text',
  parseAttributeValue: false, // Keep attrs as strings — prevents NaN for values like "E3076650"
  trimValues: true,
});

/**
 * Parses a single XML file into a FelDocument.
 * Returns null + populated error on failure.
 */
export function parseXmlFile(
  file: File,
): Promise<{ doc: FelDocument | null; error: ParseError | null }> {
  return new Promise((resolve) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const raw = felXmlParser.parse(text) as Record<string, unknown>;
        resolve({ doc: { raw, fileName: file.name }, error: null });
      } catch (err) {
        resolve({
          doc: null,
          error: { fileName: file.name, message: (err as Error).message },
        });
      }
    };

    reader.onerror = () =>
      resolve({ doc: null, error: { fileName: file.name, message: 'Error al leer el archivo' } });

    reader.readAsText(file, 'UTF-8');
  });
}

/** Process files in batches to keep the UI responsive. */
export async function parseBatch(
  files: File[],
  onProgress: (processed: number) => void,
): Promise<{ docs: FelDocument[]; errors: ParseError[] }> {
  const BATCH = 50;
  const docs: FelDocument[] = [];
  const errors: ParseError[] = [];

  for (let i = 0; i < files.length; i += BATCH) {
    const chunk = files.slice(i, i + BATCH);
    const results = await Promise.allSettled(chunk.map(parseXmlFile));

    for (const r of results) {
      if (r.status === 'fulfilled') {
        if (r.value.doc) docs.push(r.value.doc);
        if (r.value.error) errors.push(r.value.error);
      } else {
        errors.push({ fileName: '?', message: r.reason as string });
      }
    }
    onProgress(Math.min(i + BATCH, files.length));
  }

  return { docs, errors };
}
