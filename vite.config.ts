import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { defineConfig, loadEnv, type Plugin, type ResolvedConfig } from 'vite';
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

function collectAssets(dir: string, root: string): string[] {
  if (!existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectAssets(full, root));
    } else if (!entry.name.endsWith('.map')) {
      results.push('/' + relative(root, full).split(sep).join('/'));
    }
  }
  return results;
}

/**
 * Injects Vite's hashed output files and a build-specific cache version into
 * dist/sw.js so the app shell precaches completely without extra dependencies.
 */
function pwaPrecache(): Plugin {
  let outDir = 'dist';
  return {
    name: 'pwa-precache',
    apply: 'build',
    configResolved(config: ResolvedConfig) {
      outDir = config.build.outDir;
    },
    closeBundle() {
      const swPath = join(outDir, 'sw.js');
      if (!existsSync(swPath)) return;

      const buildAssets = collectAssets(join(outDir, 'assets'), outDir).sort();
      const indexPath = join(outDir, 'index.html');
      const indexHtml = existsSync(indexPath) ? readFileSync(indexPath, 'utf8') : '';
      const hash = createHash('sha256')
        .update(indexHtml)
        .update(buildAssets.join(','))
        .digest('hex')
        .slice(0, 10);

      let sw = readFileSync(swPath, 'utf8');
      sw = sw
        .replace(
          /const CACHE_NAME = ['"][^'"]+['"];/,
          `const CACHE_NAME = 'gnc-parent-${hash}';`
        )
        .replace(
          /const BUILD_ASSETS = \[[^\]]*\];/,
          `const BUILD_ASSETS = ${JSON.stringify(buildAssets)};`
        );
      writeFileSync(swPath, sw, 'utf8');
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  for (const name of ['DATABASE_URL', 'VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY']) {
    if (env[name]) process.env[name] ??= env[name];
  }
  return {
    plugins: [react(), devApi(), pwaPrecache()],
    server: {
      port: 5173,
      host: true
    }
  };
});
