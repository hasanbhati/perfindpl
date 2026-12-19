// @ts-check
import { copyFile } from 'node:fs/promises';
import { defineConfig, envField } from 'astro/config';
import node from '@astrojs/node';
import sitemap from '@astrojs/sitemap';

const DEMO_ORIGINS = [
  'https://perfind.in',
  'https://washing-service-production.up.railway.app',
  'https://yaga-studio-production.up.railway.app',
  'https://linkiac.eu',
  'https://ossqual.in',
  'https://hasanbhati.com',
];

export default defineConfig({
  site: 'https://www.perfind.pl',
  trailingSlash: 'always',
  output: 'server',
  adapter: node({ mode: 'standalone', bodySizeLimit: 64 * 1024 }),
  session: false,
  i18n: {
    locales: ['pl', 'en'],
    defaultLocale: 'pl',
    routing: { prefixDefaultLocale: false },
  },
  integrations: [
    {
      name: 'hostinger',
      hooks: {
        // The entry file must be in the build output alongside client/ and server/.
        'astro:build:done': () => copyFile('scripts/server.mjs', 'dist/server.mjs'),
      },
    },
    sitemap({
      filter: (page) => !/\/(dziekujemy|thank-you)\//.test(page),
      i18n: { defaultLocale: 'pl', locales: { pl: 'pl', en: 'en' } },
    }),
  ],
  env: {
    schema: {
      RESEND_API_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      CONTACT_TO: envField.string({ context: 'server', access: 'public', default: 'contact@perfind.pl' }),
      CONTACT_FROM: envField.string({ context: 'server', access: 'public', default: 'PerFind website <website@perfind.pl>' }),
    },
  },
  security: {
    // Hostinger terminates HTTPS before forwarding requests to Node.
    allowedDomains: [
      { hostname: 'www.perfind.pl', protocol: 'https' },
      { hostname: 'perfind.pl', protocol: 'https' },
    ],
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        "media-src 'self'",
        "connect-src 'self'",
        `frame-src ${DEMO_ORIGINS.join(' ')}`,
        "form-action 'self'",
        "base-uri 'self'",
        "object-src 'none'",
      ],
    },
  },
});
