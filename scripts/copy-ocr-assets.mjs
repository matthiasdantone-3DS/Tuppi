import { copyFileSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const modules = join(root, 'node_modules');
const target = join(root, 'public', 'tesseract');

rmSync(target, { recursive: true, force: true });
mkdirSync(join(target, 'core'), { recursive: true });
mkdirSync(join(target, 'lang'), { recursive: true });

copyFileSync(join(modules, 'tesseract.js/dist/worker.min.js'), join(target, 'worker.min.js'));

for (const variant of ['relaxedsimd-lstm', 'simd-lstm', 'lstm']) {
  for (const extension of ['wasm.js', 'wasm']) {
    copyFileSync(
      join(modules, `tesseract.js-core/tesseract-core-${variant}.${extension}`),
      join(target, 'core', `tesseract-core-${variant}.${extension}`),
    );
  }
}

copyFileSync(
  join(modules, '@tesseract.js-data/ita/4.0.0_best_int/ita.traineddata.gz'),
  join(target, 'lang', 'ita.traineddata.gz'),
);

console.log('Tuppi: asset OCR copiati in public/tesseract');
