'use client';

import { useCallback, useEffect, useState } from 'react';
import { exportCsv, exportPdf, exportDocx } from '../utils/adminExport';

function countRows(payload) {
  if (Array.isArray(payload.sections) && payload.sections.length) {
    return payload.sections.reduce(
      (sum, section) => sum + (section.rows?.length || 0),
      0
    );
  }

  return payload.rows?.length || 0;
}

/**
 * Runs an admin export and exposes a short-lived status message.
 *
 * The menu handles the busy state; this hook handles success/failure so every
 * page reports the result the same way instead of failing silently.
 */
export default function useAdminExport() {
  const [status, setStatus] = useState(null);

  useEffect(() => {
    if (!status) return undefined;

    const timer = setTimeout(
      () => setStatus(null),
      status.tone === 'error' ? 9000 : 5000
    );

    return () => clearTimeout(timer);
  }, [status]);

  const run = useCallback(async (format, payload) => {
    try {
      if (format === 'csv') {
        exportCsv(payload);
      } else if (format === 'pdf') {
        await exportPdf(payload);
      } else {
        await exportDocx(payload);
      }

      const rows = countRows(payload);
      setStatus({
        tone: 'success',
        message: `${payload.title || 'Report'} exported as ${format.toUpperCase()} - ${rows} row${
          rows === 1 ? '' : 's'
        }.`,
      });
    } catch (error) {
      console.error('Export failed:', error);
      setStatus({
        tone: 'error',
        message:
          error.message || 'The file could not be generated. Please try again.',
      });
    }
  }, []);

  return { status, run };
}
