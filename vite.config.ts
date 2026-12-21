import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [
    react({
      // React 18 needs react-compiler-runtime; target drops once on React 19.
      babel: { plugins: [['babel-plugin-react-compiler', { target: '18' }]] },
    }),
  ],
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
});
