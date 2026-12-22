import { defineConfig } from 'vite';

// One self-contained folder for the server: no node_modules to install there.
export default defineConfig({
  publicDir: false,
  build: { ssr: 'server/index.ts', outDir: 'dist-server', target: 'node24', rolldownOptions: { output: { entryFileNames: 'index.mjs' } } },
  ssr: { noExternal: true }
});
