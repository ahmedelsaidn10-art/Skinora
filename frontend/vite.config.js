import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const projectRoot = fileURLToPath(new URL('.', import.meta.url));
const htmlPages = [
  'index.html',
  'pages/customer/shop.html',
  'pages/customer/product-details.html',
  'pages/customer/cart.html',
  'pages/customer/wishlist.html',
  'pages/customer/checkout.html',
  'pages/customer/order-confirmation.html',
  'pages/customer/my-orders.html',
  'pages/customer/login.html',
  'pages/customer/register.html',
  'pages/customer/verify-otp.html',
  'pages/customer/my-profile.html',
  'pages/admin/login.html',
  'pages/admin/dashboard.html',
  'pages/admin/products.html',
  'pages/admin/product-form.html',
  'pages/admin/orders.html',
  'pages/admin/customers.html',
];

export default defineConfig({
  root: projectRoot,
  publicDir: 'public',
  plugins: [tailwindcss()],
  server: {
    proxy: {
      '/api': {
        target: process.env.SKINORA_API_ORIGIN || 'https://skinora-flame.vercel.app',
        changeOrigin: true,
        headers: { origin: 'https://skinora-2zjt.vercel.app' },
      },
    },
  },
  build: {
    rollupOptions: {
      input: htmlPages.map((page) => resolve(projectRoot, page)),
    },
  },
});

