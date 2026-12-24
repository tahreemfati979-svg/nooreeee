import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApiApp } from './server/app.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = createApiApp();
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    // Serve raw image files with caching in dev while letting Vite handle ?import/?url module requests
    const devImagesDir = path.resolve(__dirname, 'src/assets');
    const devStatic = express.static(devImagesDir, {
      maxAge: '7d',
      etag: true,
    });
    app.use('/src/assets', (req, res, next) => {
      if ('import' in req.query || 'url' in req.query || 'inline' in req.query || 'raw' in req.query) {
        next();
        return;
      }
      devStatic(req, res, next);
    });
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const distAssetsDir = path.resolve(distDir, 'src/assets');
    const hashedBundleDir = path.resolve(distDir, 'assets');

    if (fs.existsSync(hashedBundleDir)) {
      app.use(
        '/assets',
        express.static(hashedBundleDir, {
          maxAge: '1y',
          immutable: true,
        })
      );
    }

    if (fs.existsSync(distAssetsDir)) {
      app.use(
        '/src/assets',
        express.static(distAssetsDir, {
          maxAge: '30d',
          etag: true,
        })
      );
    }

    app.use(
      express.static(distDir, {
        maxAge: '1h',
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );

    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`noore'beauty server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
