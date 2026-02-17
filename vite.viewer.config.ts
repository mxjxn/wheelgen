import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  plugins: [viteSingleFile()],
  build: {
    rollupOptions: {
      input: 'viewer.html',
      output: {
        entryFileNames: 'viewer-[name].js',
        assetFileNames: 'viewer-[name][extname]',
      },
    },
    outDir: 'dist',
    emptyOutDir: false,
  },
});
