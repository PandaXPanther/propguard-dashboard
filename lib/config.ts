// Runtime config — reads process.env (Next.js local) or falls back to
// Cloudflare Pages env vars injected via wrangler secret put / dashboard
export const config = {
  alpacaKey:    process.env.ALPACA_API_KEY    || '',
  alpacaSecret: process.env.ALPACA_API_SECRET || '',
  alpacaBase:   process.env.ALPACA_BASE_URL   || 'https://paper-api.alpaca.markets',
  accountSize:  parseFloat(process.env.ACCOUNT_SIZE || '100000'),
  preset:       (process.env.PRESET || 'apex').toLowerCase(),
};
