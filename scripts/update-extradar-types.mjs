/**
 * Refresh the checked-in public API declarations with npm run update:extradar-types.
 * Pass -- http://127.0.0.1:8787 to try a local Worker before deployment.
 */
import { mkdir, rename, writeFile } from 'node:fs/promises';

const origin = process.argv[2] ?? 'https://extradar.maximtop.dev';
const url = new URL('/api/v1/types.d.ts', origin);
const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(10_000) });
const mediaType = response.headers.get('content-type')?.split(';')[0];
if (response.status !== 200 || mediaType !== 'text/plain') {
    throw new Error(`Expected declarations from ${url}, got ${response.status} ${mediaType}`);
}

const declarations = await response.text();
if (!declarations.trim()) {
    throw new Error(`Empty declarations from ${url}`);
}

const directory = new URL('../src/types/', import.meta.url);
const temporary = new URL('extradar.d.ts.tmp', directory);
await mkdir(directory, { recursive: true });
await writeFile(temporary, declarations);
await rename(temporary, new URL('extradar.d.ts', directory));
