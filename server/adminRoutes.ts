import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import multer from 'multer';
import type { Product, SiteContentConfig } from '../src/types/index.ts';
import {
  handleChangePassword,
  handleGetSession,
  handleLogin,
  handleLogout,
  handleSetupAdmin,
  requireAdmin,
  requireCsrf,
} from './auth.ts';
import {
  UPLOADS_DIR,
  addReviewToProduct,
  countActiveSessions,
  createCategory,
  createCustomer,
  createCustomerOrder,
  createProduct,
  deleteCategory,
  deleteCustomer,
  deleteOrder,
  deleteProduct,
  deleteUploadedMedia,
  getActivities,
  getAllCategories,
  getAllProducts,
  getCatalogVersion,
  getCategoryBySlug,
  getCustomerWithOrders,
  getOrderById,
  getOverviewMetrics,
  getProductById,
  getProductBySlug,
  getSiteContent,
  listUploadedMedia,
  logActivity,
  queryAdminProducts,
  queryCustomers,
  queryOrders,
  revokeOtherSessions,
  saveUploadedMedia,
  updateCategory,
  updateCustomer,
  updateOrderStatus,
  updateProduct,
  updateProductStock,
  updateSiteContentSection,
} from './db.ts';
import {
  categoryInputSchema,
  categoryUpdateSchema,
  contentAnnouncementSchema,
  contentContactInfoSchema,
  contentFeaturedCollectionsSchema,
  contentHeroSchema,
  contentOffersSchema,
  contentPromoBannersSchema,
  contentStoreSettingsSchema,
  customerInputSchema,
  orderCreateSchema,
  orderStatusPatchSchema,
  productInputSchema,
  reviewCreateSchema,
  slugify,
  stockPatchSchema,
} from './validators.ts';

function detectImageType(buffer: Buffer): { ext: string; mime: string } | null {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: '.jpg', mime: 'image/jpeg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: '.png', mime: 'image/png' };
  }
  // GIF: GIF87a / GIF89a
  if (
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38 &&
    (buffer[4] === 0x37 || buffer[4] === 0x39) &&
    buffer[5] === 0x61
  ) {
    return { ext: '.gif', mime: 'image/gif' };
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: '.webp', mime: 'image/webp' };
  }
  return null;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
    files: 1,
  },
});

function parsePositiveInt(raw: unknown, fallback: number): number {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
}

function getActor(req: express.Request): string {
  return req.adminSession?.email || 'admin';
}

// ---------- Public Storefront API Router (mounted at /api) ----------
export const publicCatalogRouter = express.Router();

publicCatalogRouter.get('/catalog', (_req, res) => {
  try {
    res.setHeader('Cache-Control', 'no-store');
    const products = getAllProducts({ onlyAvailable: true });
    const categories = getAllCategories({ onlyActive: true });
    const siteContent = getSiteContent();
    res.json({
      version: getCatalogVersion(),
      products,
      categories,
      siteContent,
    });
  } catch (err) {
    console.error('GET /api/catalog failed:', err);
    res.status(500).json({ error: 'Unable to load storefront catalog.' });
  }
});

publicCatalogRouter.post('/orders', (req, res) => {
  try {
    const parsed = orderCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Please check your shipping details and cart items.',
      });
      return;
    }
    const result = createCustomerOrder(parsed.data);
    if ('error' in result) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    logActivity(
      'storefront',
      'order_created',
      'order',
      result.order.id,
      `New order #${result.order.orderNumber} from ${result.order.customerName} (${result.order.total.toLocaleString()} PKR)`
    );
    res.status(201).json({ order: result.order });
  } catch (err) {
    console.error('POST /api/orders failed:', err);
    res.status(500).json({ error: 'Unable to save order. Please try again.' });
  }
});

publicCatalogRouter.post('/products/:productId/reviews', (req, res) => {
  try {
    const productId = String(req.params.productId || '').trim();
    if (!productId || productId.length > 60) {
      res.status(400).json({ error: 'Invalid product ID.' });
      return;
    }
    const parsed = reviewCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Please provide a valid review.',
      });
      return;
    }
    const review = addReviewToProduct(productId, parsed.data);
    if (!review) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.status(201).json({ review });
  } catch (err) {
    console.error('POST /api/products/:productId/reviews failed:', err);
    res.status(500).json({ error: 'Unable to save review right now.' });
  }
});

// ---------- Protected Admin API Router (mounted at /api/admin) ----------
export const adminRouter = express.Router();

// Ensure admin responses are never cached
adminRouter.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

// Auth endpoints (public or self-authenticated)
adminRouter.get('/auth/session', handleGetSession);
adminRouter.post('/auth/setup', handleSetupAdmin);
adminRouter.post('/auth/login', handleLogin);
adminRouter.post('/auth/logout', handleLogout);
adminRouter.post('/auth/change-password', requireAdmin, requireCsrf, handleChangePassword);

// Everything below requires valid HTTP-only admin session + CSRF check on mutations
adminRouter.use(requireAdmin);
adminRouter.use(requireCsrf);

// Overview & Activity
adminRouter.get('/overview', (_req, res) => {
  try {
    res.json(getOverviewMetrics());
  } catch (err) {
    console.error('GET /api/admin/overview failed:', err);
    res.status(500).json({ error: 'Unable to load dashboard overview.' });
  }
});

adminRouter.get('/activities', (req, res) => {
  try {
    const limit = Math.min(100, parsePositiveInt(req.query.limit, 30));
    const offset = Math.max(0, Number(req.query.offset) || 0);
    res.json(getActivities(limit, offset));
  } catch (err) {
    console.error('GET /api/admin/activities failed:', err);
    res.status(500).json({ error: 'Unable to load activity log.' });
  }
});

adminRouter.get('/sessions', (_req, res) => {
  try {
    res.json({ activeCount: countActiveSessions() });
  } catch (err) {
    console.error('GET /api/admin/sessions failed:', err);
    res.status(500).json({ error: 'Unable to load active sessions.' });
  }
});

adminRouter.post('/sessions/revoke-others', (req, res) => {
  try {
    const keepHash = req.adminSession!.tokenHash;
    const revoked = revokeOtherSessions(keepHash);
    logActivity(getActor(req), 'sessions_revoked', 'auth', '', `Revoked ${revoked} other admin session(s)`);
    res.json({ revoked, activeCount: countActiveSessions() });
  } catch (err) {
    console.error('POST /api/admin/sessions/revoke-others failed:', err);
    res.status(500).json({ error: 'Unable to revoke other sessions.' });
  }
});

// Products CRUD
adminRouter.get('/products', (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const availability =
      req.query.availability === 'available' || req.query.availability === 'hidden'
        ? req.query.availability
        : 'all';
    const stock =
      req.query.stock === 'low' || req.query.stock === 'out' || req.query.stock === 'in'
        ? req.query.stock
        : 'all';
    const page = parsePositiveInt(req.query.page, 1);
    const limit = Math.min(100, parsePositiveInt(req.query.limit, 12));
    res.json(queryAdminProducts({ search, category, availability, stock, page, limit }));
  } catch (err) {
    console.error('GET /api/admin/products failed:', err);
    res.status(500).json({ error: 'Unable to load products.' });
  }
});

adminRouter.get('/products/:id', (req, res) => {
  try {
    const product = getProductById(String(req.params.id));
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ product });
  } catch (err) {
    console.error('GET /api/admin/products/:id failed:', err);
    res.status(500).json({ error: 'Unable to load product.' });
  }
});

adminRouter.post('/products', (req, res) => {
  try {
    const parsed = productInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid product fields.',
      });
      return;
    }
    const data = parsed.data;
    const baseSlug = data.slug || slugify(data.name.en) || `product-${Date.now()}`;
    let slug = baseSlug;
    let suffix = 2;
    while (getProductBySlug(slug)) {
      slug = `${baseSlug}-${suffix++}`;
    }

    const id = data.id && !getProductById(data.id) ? data.id : `nb-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
    const created = createProduct({
      ...data,
      category: data.category as Product['category'],
      id,
      slug,
      originalPrice: data.originalPrice ?? undefined,
      images: data.images.filter(Boolean),
    });

    logActivity(getActor(req), 'product_created', 'product', created.id, `Added product "${created.name.en}"`);
    res.status(201).json({ product: created });
  } catch (err) {
    console.error('POST /api/admin/products failed:', err);
    res.status(500).json({ error: 'Unable to create product.' });
  }
});

adminRouter.put('/products/:id', (req, res) => {
  try {
    const id = String(req.params.id);
    const existing = getProductById(id);
    if (!existing) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const parsed = productInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid product fields.',
      });
      return;
    }
    const data = parsed.data;
    let slug = data.slug || existing.slug || slugify(data.name.en) || id;
    const clash = getProductBySlug(slug);
    if (clash && clash.id !== id) {
      slug = `${slug}-${crypto.randomBytes(2).toString('hex')}`;
    }

    const updated = updateProduct(id, {
      ...data,
      category: data.category as Product['category'],
      id,
      slug,
      originalPrice: data.originalPrice ?? undefined,
      images: data.images.filter(Boolean),
    });
    if (!updated) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    logActivity(getActor(req), 'product_updated', 'product', updated.id, `Updated product "${updated.name.en}"`);
    res.json({ product: updated });
  } catch (err) {
    console.error('PUT /api/admin/products/:id failed:', err);
    res.status(500).json({ error: 'Unable to update product.' });
  }
});

adminRouter.patch('/products/:id/stock', (req, res) => {
  try {
    const id = String(req.params.id);
    const parsed = stockPatchSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid stock update.' });
      return;
    }
    const updated = updateProductStock(
      id,
      parsed.data.stock,
      parsed.data.lowStockThreshold,
      parsed.data.isAvailable
    );
    if (!updated) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    logActivity(
      getActor(req),
      'inventory_updated',
      'product',
      updated.id,
      `Set stock for "${updated.name.en}" to ${updated.stock} (${updated.isAvailable ? 'available' : 'hidden'})`
    );
    res.json({ product: updated });
  } catch (err) {
    console.error('PATCH /api/admin/products/:id/stock failed:', err);
    res.status(500).json({ error: 'Unable to update inventory.' });
  }
});

adminRouter.delete('/products/:id', (req, res) => {
  try {
    const id = String(req.params.id);
    const existing = getProductById(id);
    if (!existing) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    deleteProduct(id);
    logActivity(getActor(req), 'product_deleted', 'product', id, `Deleted product "${existing.name.en}"`);
    res.json({ ok: true, id });
  } catch (err) {
    console.error('DELETE /api/admin/products/:id failed:', err);
    res.status(500).json({ error: 'Unable to delete product.' });
  }
});

// Categories CRUD
adminRouter.get('/categories', (_req, res) => {
  try {
    res.json({ items: getAllCategories() });
  } catch (err) {
    console.error('GET /api/admin/categories failed:', err);
    res.status(500).json({ error: 'Unable to load categories.' });
  }
});

adminRouter.post('/categories', (req, res) => {
  try {
    const parsed = categoryInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid category data.' });
      return;
    }
    if (getCategoryBySlug(parsed.data.slug)) {
      res.status(409).json({ error: 'A category with that slug already exists.' });
      return;
    }
    const created = createCategory(parsed.data);
    logActivity(getActor(req), 'category_created', 'category', created.slug, `Created category "${created.name.en}"`);
    res.status(201).json({ category: created });
  } catch (err) {
    console.error('POST /api/admin/categories failed:', err);
    res.status(500).json({ error: 'Unable to create category.' });
  }
});

adminRouter.put('/categories/:slug', (req, res) => {
  try {
    const slug = String(req.params.slug);
    const parsed = categoryUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid category update.' });
      return;
    }
    const updated = updateCategory(slug, parsed.data);
    if (!updated) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    logActivity(getActor(req), 'category_updated', 'category', updated.slug, `Updated category "${updated.name.en}"`);
    res.json({ category: updated });
  } catch (err) {
    console.error('PUT /api/admin/categories/:slug failed:', err);
    res.status(500).json({ error: 'Unable to update category.' });
  }
});

adminRouter.delete('/categories/:slug', (req, res) => {
  try {
    const slug = String(req.params.slug);
    const existing = getCategoryBySlug(slug);
    if (!existing) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    if ((existing.productCount || 0) > 0 && req.query.force !== '1') {
      res.status(409).json({
        error: `This category still has ${existing.productCount} product(s). Reassign or remove those products first.`,
      });
      return;
    }
    deleteCategory(slug);
    logActivity(getActor(req), 'category_deleted', 'category', slug, `Deleted category "${existing.name.en}"`);
    res.json({ ok: true, slug });
  } catch (err) {
    console.error('DELETE /api/admin/categories/:slug failed:', err);
    res.status(500).json({ error: 'Unable to delete category.' });
  }
});

// Orders CRUD
adminRouter.get('/orders', (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const page = parsePositiveInt(req.query.page, 1);
    const limit = Math.min(100, parsePositiveInt(req.query.limit, 12));
    res.json(queryOrders({ search, status, page, limit }));
  } catch (err) {
    console.error('GET /api/admin/orders failed:', err);
    res.status(500).json({ error: 'Unable to load orders.' });
  }
});

adminRouter.get('/orders/:id', (req, res) => {
  try {
    const order = getOrderById(String(req.params.id));
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    res.json({ order });
  } catch (err) {
    console.error('GET /api/admin/orders/:id failed:', err);
    res.status(500).json({ error: 'Unable to load order details.' });
  }
});

adminRouter.patch('/orders/:id', (req, res) => {
  try {
    const id = String(req.params.id);
    const parsed = orderStatusPatchSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid order update.' });
      return;
    }
    const updated = updateOrderStatus(id, parsed.data.status, parsed.data.paymentStatus, parsed.data.notes);
    if (!updated) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    logActivity(
      getActor(req),
      'order_updated',
      'order',
      updated.id,
      `Order #${updated.orderNumber} set to ${updated.status} (payment: ${updated.paymentStatus})`
    );
    res.json({ order: updated });
  } catch (err) {
    console.error('PATCH /api/admin/orders/:id failed:', err);
    res.status(500).json({ error: 'Unable to update order.' });
  }
});

adminRouter.delete('/orders/:id', (req, res) => {
  try {
    const id = String(req.params.id);
    const existing = getOrderById(id);
    if (!existing) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    deleteOrder(id);
    logActivity(getActor(req), 'order_deleted', 'order', id, `Deleted order #${existing.orderNumber}`);
    res.json({ ok: true, id });
  } catch (err) {
    console.error('DELETE /api/admin/orders/:id failed:', err);
    res.status(500).json({ error: 'Unable to delete order.' });
  }
});

// Customers CRUD
adminRouter.get('/customers', (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const page = parsePositiveInt(req.query.page, 1);
    const limit = Math.min(100, parsePositiveInt(req.query.limit, 12));
    res.json(queryCustomers({ search, page, limit }));
  } catch (err) {
    console.error('GET /api/admin/customers failed:', err);
    res.status(500).json({ error: 'Unable to load customers.' });
  }
});

adminRouter.get('/customers/:id', (req, res) => {
  try {
    const detail = getCustomerWithOrders(String(req.params.id));
    if (!detail) {
      res.status(404).json({ error: 'Customer not found.' });
      return;
    }
    res.json(detail);
  } catch (err) {
    console.error('GET /api/admin/customers/:id failed:', err);
    res.status(500).json({ error: 'Unable to load customer profile.' });
  }
});

adminRouter.post('/customers', (req, res) => {
  try {
    const parsed = customerInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid customer details.' });
      return;
    }
    const created = createCustomer(parsed.data);
    logActivity(getActor(req), 'customer_created', 'customer', created.id, `Added customer "${created.fullName}"`);
    res.status(201).json({ customer: created });
  } catch (err) {
    console.error('POST /api/admin/customers failed:', err);
    res.status(500).json({ error: 'Unable to create customer.' });
  }
});

adminRouter.put('/customers/:id', (req, res) => {
  try {
    const id = String(req.params.id);
    const parsed = customerInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid customer details.' });
      return;
    }
    const updated = updateCustomer(id, parsed.data);
    if (!updated) {
      res.status(404).json({ error: 'Customer not found.' });
      return;
    }
    logActivity(getActor(req), 'customer_updated', 'customer', updated.id, `Updated customer "${updated.fullName}"`);
    res.json({ customer: updated });
  } catch (err) {
    console.error('PUT /api/admin/customers/:id failed:', err);
    res.status(500).json({ error: 'Unable to update customer.' });
  }
});

adminRouter.delete('/customers/:id', (req, res) => {
  try {
    const id = String(req.params.id);
    const detail = getCustomerWithOrders(id);
    if (!detail) {
      res.status(404).json({ error: 'Customer not found.' });
      return;
    }
    deleteCustomer(id);
    logActivity(getActor(req), 'customer_deleted', 'customer', id, `Deleted customer "${detail.customer.fullName}"`);
    res.json({ ok: true, id });
  } catch (err) {
    console.error('DELETE /api/admin/customers/:id failed:', err);
    res.status(500).json({ error: 'Unable to delete customer.' });
  }
});

// Website Content & Store Settings
adminRouter.get('/content', (_req, res) => {
  try {
    res.json({ siteContent: getSiteContent() });
  } catch (err) {
    console.error('GET /api/admin/content failed:', err);
    res.status(500).json({ error: 'Unable to load website content.' });
  }
});

const CONTENT_VALIDATORS = {
  announcement: contentAnnouncementSchema,
  hero: contentHeroSchema,
  promoBanners: contentPromoBannersSchema,
  featuredCollections: contentFeaturedCollectionsSchema,
  offers: contentOffersSchema,
  contactInfo: contentContactInfoSchema,
  storeSettings: contentStoreSettingsSchema,
} as const;

adminRouter.put('/content/:section', (req, res) => {
  try {
    const section = String(req.params.section) as keyof SiteContentConfig;
    if (!(section in CONTENT_VALIDATORS)) {
      res.status(400).json({ error: 'Unknown content section.' });
      return;
    }
    const schema = CONTENT_VALIDATORS[section];
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid content values.' });
      return;
    }
    const updated = updateSiteContentSection(section, parsed.data);
    logActivity(getActor(req), 'content_updated', 'content', section, `Updated website section: ${section}`);
    res.json({ siteContent: updated });
  } catch (err) {
    console.error('PUT /api/admin/content/:section failed:', err);
    res.status(500).json({ error: 'Unable to save website content.' });
  }
});

// Media Library & Uploads
adminRouter.get('/media', (_req, res) => {
  try {
    res.json({ items: listUploadedMedia() });
  } catch (err) {
    console.error('GET /api/admin/media failed:', err);
    res.status(500).json({ error: 'Unable to load uploaded media.' });
  }
});

adminRouter.post('/upload', (req, res) => {
  upload.single('file')(req, res, (multerErr) => {
    if (multerErr) {
      const msg =
        multerErr instanceof multer.MulterError && multerErr.code === 'LIMIT_FILE_SIZE'
          ? 'Image must be 5 MB or smaller.'
          : 'Unable to read uploaded file.';
      res.status(400).json({ error: msg });
      return;
    }
    const file = req.file;
    if (!file || !file.buffer || file.buffer.length === 0) {
      res.status(400).json({ error: 'Please select an image file to upload.' });
      return;
    }
    const detected = detectImageType(file.buffer);
    if (!detected) {
      res.status(400).json({ error: 'Only PNG, JPG, WebP, and GIF images are supported.' });
      return;
    }

    try {
      if (!fs.existsSync(UPLOADS_DIR)) {
        fs.mkdirSync(UPLOADS_DIR, { recursive: true });
      }
      const id = crypto.randomUUID();
      const filename = `${id}${detected.ext}`;
      const resolvedUploads = path.resolve(UPLOADS_DIR);
      const targetPath = path.resolve(resolvedUploads, filename);
      if (!targetPath.startsWith(resolvedUploads + path.sep)) {
        res.status(400).json({ error: 'Invalid upload path.' });
        return;
      }

      fs.writeFileSync(targetPath, file.buffer);
      const media = {
        id,
        filename,
        mimeType: detected.mime,
        sizeBytes: file.buffer.length,
        url: `/uploads/${filename}`,
        createdAt: new Date().toISOString(),
      };
      saveUploadedMedia(media);
      logActivity(getActor(req), 'media_uploaded', 'media', id, `Uploaded image ${filename}`);
      res.status(201).json({ media });
    } catch (err) {
      console.error('POST /api/admin/upload failed:', err);
      res.status(500).json({ error: 'Unable to store uploaded image.' });
    }
  });
});

adminRouter.delete('/media/:id', (req, res) => {
  try {
    const id = String(req.params.id);
    const removed = deleteUploadedMedia(id);
    if (!removed) {
      res.status(404).json({ error: 'Media item not found.' });
      return;
    }
    const resolvedUploads = path.resolve(UPLOADS_DIR);
    const targetPath = path.resolve(resolvedUploads, path.basename(removed.filename));
    if (targetPath.startsWith(resolvedUploads + path.sep) && fs.existsSync(targetPath)) {
      fs.unlinkSync(targetPath);
    }
    logActivity(getActor(req), 'media_deleted', 'media', id, `Removed image ${removed.filename}`);
    res.json({ ok: true, id });
  } catch (err) {
    console.error('DELETE /api/admin/media/:id failed:', err);
    res.status(500).json({ error: 'Unable to delete media file.' });
  }
});
