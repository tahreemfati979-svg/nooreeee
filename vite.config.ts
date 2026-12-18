import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {defineConfig} from 'vite';

const rootDir = import.meta.dirname ?? path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'inject-lcp-hero-preload',
        transformIndexHtml: {
          order: 'post',
          handler(_html, ctx) {
            const assets = ctx.bundle ? Object.values(ctx.bundle) : [];
            const smAsset = assets.find(
              (item) =>
                item.type === 'asset' &&
                item.fileName.includes('hero_skincare_model_glow_1796208078109-sm-')
            );
            const lgAsset = assets.find(
              (item) =>
                item.type === 'asset' &&
                item.fileName.includes('hero_skincare_model_glow_1796208078109-') &&
                !item.fileName.includes('-sm-')
            );

            const smHref = smAsset
              ? `/${smAsset.fileName}`
              : '/src/assets/images/hero_skincare_model_glow_1796208078109-sm.webp';
            const lgHref = lgAsset
              ? `/${lgAsset.fileName}`
              : '/src/assets/images/hero_skincare_model_glow_1796208078109.webp';

            return [
              {
                tag: 'link',
                attrs: {
                  rel: 'preload',
                  as: 'image',
                  type: 'image/webp',
                  href: smHref,
                  media: '(max-width: 640px)',
                  fetchpriority: 'high',
                },
                injectTo: 'head',
              },
              {
                tag: 'link',
                attrs: {
                  rel: 'preload',
                  as: 'image',
                  type: 'image/webp',
                  href: lgHref,
                  media: '(min-width: 641px)',
                  fetchpriority: 'high',
                },
                injectTo: 'head',
              },
            ];
          },
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(rootDir, '.'),
      },
    },
    build: {
      minify: 'esbuild',
      modulePreload: {
        resolveDependencies: (_filename, deps) =>
          deps.filter((dep) => !dep.includes('vendor-motion') && !dep.includes('vendor-gsap')),
      },
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined;
            if (
              id.includes('node_modules/react/') ||
              id.includes('node_modules/react-dom/') ||
              id.includes('node_modules/scheduler/') ||
              id.includes('node_modules/react-router')
            ) {
              return 'vendor-react';
            }
            if (id.includes('gsap')) {
              return 'vendor-gsap';
            }
            if (id.includes('motion')) {
              return 'vendor-motion';
            }
            if (id.includes('lucide-react')) {
              return 'vendor-icons';
            }
            return undefined;
          },
        },
      },
    },
    server: {
      port: 3000,
      host: '0.0.0.0',
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
