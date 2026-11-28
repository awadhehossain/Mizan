import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Vite config. Vitest reads the `test` block from this same file.
//
// Code splitting comes from dynamic imports, not manual chunks:
//   - Three.js loads only with the 3D face / landing hero (React.lazy)
//   - Recharts loads only with the Reports page (React.lazy)
//   - jsPDF loads only when you click "PDF" (import() inside exportPdf)
// (Manual chunks would pull shared deps like React into those chunks and force them
//  to download on every page.)
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    chunkSizeWarningLimit: 1000,
    rolldownOptions: {
      output: {
        // Split the start-up vendor code into long-term-cacheable files. `$initial` limits each
        // group to modules the first page really needs, so lazy libraries stay lazy.
        codeSplitting: {
          groups: [
            { name: 'firebase', test: /node_modules[\\/](@firebase|firebase)[\\/]/, tags: ['$initial'] },
            {
              name: 'react-vendor',
              test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler|framer-motion|motion-dom|motion-utils)[\\/]/,
              tags: ['$initial'],
            },
          ],
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/tests/**/*.test.js'],
  },
});
