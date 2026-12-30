import { readFileSync } from 'fs';

// Windows reports a delete-pending file as EPERM or EACCES to a reader.
const DELETE_PENDING_CODES: Record<string, boolean> = { EPERM: true, EACCES: true };

// The file's text, or '(gone)'; `undefined` while a file Windows marked for deletion waits for its last handle to close.
export function readOrGone(path: string): string | undefined {
  try {
    return readFileSync(path, 'utf8');
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code as string;
    if (code === 'ENOENT') return '(gone)';
    if (!DELETE_PENDING_CODES[code]) throw err;
    return undefined;
  }
}
