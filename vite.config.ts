import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** Serves /api/portal during `npm run dev`, as the Vercel function does in production. */
function devApi(): Plugin {
  return {
    name: 'dev-api',
    configureServer(server) {
      server.middlewares.use('/api/portal', (req, res) => {
        server
          .ssrLoadModule('/server/http.ts')
          .then((m) => m.serve(req, res));
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  process.env.DATABASE_URL ??= loadEnv(mode, process.cwd(), '').DATABASE_URL;
  return {
    plugins: [react(), devApi()],
    server: {
      port: 5173,
      host: true
    }
  };
});
