/** Vite names the output after its input (index.src.html); the published file is index.html. */
import { renameSync, existsSync } from 'node:fs';

const built = 'dist/index.src.html';
const published = 'dist/index.html';
if (!existsSync(built)) {
  console.error(`expected ${built} from the vite build`);
  process.exit(1);
}
renameSync(built, published);
console.log(`dist/index.html ready (${(await import('node:fs')).statSync(published).size} bytes)`);
