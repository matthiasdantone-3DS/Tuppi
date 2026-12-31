import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const securityHeaders: Plugin = {
  name: 'tuppi-security-meta',
  apply: 'build',
  transformIndexHtml(html) {
    const meta = `
    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; connect-src 'self' blob: data:; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'" />
    <meta name="referrer" content="strict-origin-when-cross-origin" />`;
    return html.replace('<head>', `<head>${meta}`);
  },
};

export default defineConfig({
  base: './',
  plugins: [react(), securityHeaders],
});
