import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Locally /ws goes to the live monitor (read only); FEED points it at a test server.
const proxy = { '/ws': { target: process.env.FEED ?? 'https://monitor.radioscorpio.be', ws: true, changeOrigin: true } };
export default defineConfig({ plugins: [react()], server: { proxy }, preview: { proxy } });
