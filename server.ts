import 'dotenv/config';
import compression from 'compression';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleAssistantChat } from './server/assistant.ts';
import type { AssistantAppState, ChatHistoryTurn } from './server/assistant.ts';
import { adminRouter, publicCatalogRouter } from './server/adminRoutes.ts';
import { UPLOADS_DIR, getAllProducts, getDb } from './server/db.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getBaseUrl(req: express.Request): string {
  if (process.env.APP_URL) {
    return process.env.APP_URL.replace(/\/+$/, '');
  }
  const forwardedProto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim().toLowerCase();
  const proto = forwardedProto === 'https' || req.protocol === 'https' ? 'https' : 'http';
  const rawHost = (req.get('host') || '').trim();
  const safeHost = /^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(rawHost) ? rawHost : 'localhost:3000';
  return `${proto}://${safeHost}`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function cleanShortString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\r\n\t\x00-\x1F\x7F]+/g, ' ').trim().slice(0, maxLen);
}

function sanitizeFiniteNumber(value: unknown, fallback = 0): number {
  const num = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(num) && num >= 0 ? Math.min(num, 10_000_000) : fallback;
}

function sanitizeAppState(raw: unknown): AssistantAppState {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const rawCart = Array.isArray(obj.cart) ? obj.cart.slice(0, 30) : [];
  const rawWishlist = Array.isArray(obj.wishlistIds) ? obj.wishlistIds.slice(0, 60) : [];
  const rawOrders = Array.isArray(obj.recentOrders) ? obj.recentOrders.slice(0, 8) : [];

  return {
    language: obj.language === 'ur' ? 'ur' : 'en',
    currentPath: cleanShortString(obj.currentPath, 160) || '/',
    cart: rawCart
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item) => ({
        productId: cleanShortString(item.productId, 40),
        productName: cleanShortString(item.productName, 120),
        shadeId: cleanShortString(item.shadeId, 60),
        shadeName: cleanShortString(item.shadeName, 80),
        quantity: Math.max(1, Math.min(99, Math.round(sanitizeFiniteNumber(item.quantity, 1)))),
        unitPrice: sanitizeFiniteNumber(item.unitPrice, 0),
      }))
      .filter((item) => item.productId.length > 0),
    subtotal: sanitizeFiniteNumber(obj.subtotal, 0),
    discountAmount: sanitizeFiniteNumber(obj.discountAmount, 0),
    loyaltyDiscountAmount: sanitizeFiniteNumber(obj.loyaltyDiscountAmount, 0),
    shippingCost: sanitizeFiniteNumber(obj.shippingCost, 0),
    total: sanitizeFiniteNumber(obj.total, 0),
    couponCode: cleanShortString(obj.couponCode, 32).toUpperCase(),
    wishlistIds: rawWishlist
      .map((id) => cleanShortString(id, 40))
      .filter((id) => id.length > 0),
    loyaltyEnrolled: Boolean(obj.loyaltyEnrolled),
    loyaltyPoints: Math.round(sanitizeFiniteNumber(obj.loyaltyPoints, 0)),
    recentOrders: rawOrders
      .filter((ord): ord is Record<string, unknown> => Boolean(ord && typeof ord === 'object'))
      .map((ord) => ({
        orderNumber: cleanShortString(ord.orderNumber, 32),
        createdAt: cleanShortString(ord.createdAt, 40),
        status:
          ord.status === 'awaiting_manual_verification'
            ? ('awaiting_manual_verification' as const)
            : ('pending_whatsapp_send' as const),
        city: cleanShortString(ord.city, 80),
        itemsCount: Math.max(1, Math.min(999, Math.round(sanitizeFiniteNumber(ord.itemsCount, 1)))),
        total: sanitizeFiniteNumber(ord.total, 0),
      }))
      .filter((ord) => ord.orderNumber.length > 0),
  };
}

async function startServer() {
  // Initialize SQLite database & seed default catalog/settings idempotently
  getDb();
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.disable('x-powered-by');
  app.set('trust proxy', true);

  // Gzip / Deflate compression across HTML, JS, CSS, JSON, SVG, and XML
  app.use(compression({ threshold: 512 }));

  // Best-practice security headers compatible with AI Studio iframe embedding
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  app.use(express.json({ limit: '1mb' }));

  // Serve persistent admin-uploaded images safely (nosniff, no HTML execution)
  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {
      maxAge: '7d',
      etag: true,
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    })
  );

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Public storefront catalog, orders & reviews API
  app.use('/api', publicCatalogRouter);

  // Protected admin dashboard & authentication API
  app.use('/api/admin', adminRouter);

  // Dynamic robots.txt with resolved Sitemap URL
  app.get('/robots.txt', (req, res) => {
    const baseUrl = getBaseUrl(req);
    res.type('text/plain');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(
      `User-agent: *\nAllow: /\nDisallow: /cart\nDisallow: /checkout\nDisallow: /admin\nDisallow: /admin/login\n\nSitemap: ${baseUrl}/sitemap.xml\n`
    );
  });

  // Dynamic XML Sitemap covering core pages + live available catalog products
  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = getBaseUrl(req);
    const today = new Date().toISOString().split('T')[0];
    const staticPaths = [
      { path: '/', priority: '1.0', changefreq: 'daily' },
      { path: '/shop', priority: '0.9', changefreq: 'daily' },
      { path: '/about', priority: '0.7', changefreq: 'monthly' },
      { path: '/loyalty', priority: '0.7', changefreq: 'weekly' },
      { path: '/contact', priority: '0.6', changefreq: 'monthly' },
    ];

    const liveProducts = getAllProducts({ onlyAvailable: true });
    const urls = [
      ...staticPaths.map(
        (u) =>
          `  <url><loc>${escapeXml(`${baseUrl}${u.path}`)}</loc><lastmod>${today}</lastmod><changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`
      ),
      ...liveProducts.map(
        (p) =>
          `  <url><loc>${escapeXml(`${baseUrl}/product/${encodeURIComponent(p.slug)}`)}</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`
      ),
    ];

    res.type('application/xml');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
    );
  });

  app.post('/api/assistant/chat', async (req, res) => {
    try {
      const body = req.body as {
        message?: unknown;
        history?: unknown;
        appState?: unknown;
      };

      const message = typeof body?.message === 'string' ? body.message.trim() : '';
      if (!message) {
        res.status(400).json({ error: 'Please enter a message.' });
        return;
      }
      if (message.length > 2000) {
        res.status(400).json({ error: 'Message is too long. Please keep questions under 2,000 characters.' });
        return;
      }

      const rawHistory = Array.isArray(body?.history) ? body.history.slice(-12) : [];
      const history: ChatHistoryTurn[] = rawHistory
        .filter(
          (turn): turn is { role: 'user' | 'model'; text: string } =>
            Boolean(
              turn &&
                typeof turn === 'object' &&
                ((turn as ChatHistoryTurn).role === 'user' || (turn as ChatHistoryTurn).role === 'model') &&
                typeof (turn as ChatHistoryTurn).text === 'string' &&
                (turn as ChatHistoryTurn).text.trim().length > 0
            )
        )
        .map((turn) => ({
          role: turn.role,
          text: turn.text.trim().slice(0, 2000),
        }));

      const appState = sanitizeAppState(body?.appState);

      const result = await handleAssistantChat({
        message,
        history,
        appState,
      });

      res.json(result);
    } catch (err: unknown) {
      const errorObj = err as { status?: number; statusCode?: number; message?: string; code?: string };
      let status = Number(errorObj?.status || errorObj?.statusCode || 500);
      let rawMessage = errorObj?.message || 'Unable to reach the shopping assistant right now.';

      if (rawMessage.trim().startsWith('{')) {
        try {
          const parsed = JSON.parse(rawMessage) as { error?: { code?: number; message?: string; status?: string } };
          if (parsed?.error?.code) status = Number(parsed.error.code);
          if (parsed?.error?.message) rawMessage = parsed.error.message;
        } catch {
          // keep rawMessage fallback
        }
      }

      const safeStatus = status >= 400 && status < 600 ? status : 500;
      let userMessage =
        safeStatus === 400
          ? 'Invalid request payload. Please check your message and try again.'
          : 'Unable to reach the shopping assistant right now. Please try again in a moment.';

      if (
        errorObj?.code === 'MISSING_API_KEY' ||
        safeStatus === 403 ||
        (safeStatus === 400 && rawMessage.toLowerCase().includes('api key'))
      ) {
        userMessage =
          'AI assistant API key is missing or invalid. Please check your GEMINI_API_KEY in Settings > Secrets.';
      } else if (safeStatus === 429 || safeStatus === 503) {
        userMessage =
          'Noor is receiving high traffic right now. Please tap Retry in a few seconds, or reach Tahreem on WhatsApp.';
      }

      res.status(safeStatus).json({
        error: userMessage,
      });
    }
  });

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
