// @ts-check
import { defineConfig, envField } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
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
  output: 'static',
  adapter: cloudflare({ imageService: 'passthrough' }),
  i18n: {
    locales: ['pl', 'en'],
    defaultLocale: 'pl',
    routing: { prefixDefaultLocale: false },
  },
  integrations: [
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
