# PropGuard Dashboard

PropGuard Dashboard is the hosted web UI for PropGuard, a prop firm compliance monitor that tracks Alpaca account equity against daily loss, max drawdown, and profit target rules.

Live dashboard: [https://11ed4e3e.propguard-dashboard.pages.dev/](https://11ed4e3e.propguard-dashboard.pages.dev/)

## What It Shows

- Account equity and buying power
- Today's P&L
- Daily loss usage against the configured firm limit
- Max drawdown usage against the configured firm limit
- Profit target progress
- Current rule preset
- Open positions when available

## Related Project

The monitor that sends Discord alerts and supplies the account data lives in the main PropGuard repo:

```bash
git clone https://github.com/PandaXPanther/propguard
```

## Local Development

```bash
npm install
npm run dev
```

Open the local Next.js URL shown in the terminal.

## Cloudflare Pages

Build the Pages output with:

```bash
npm run pages:build
```

Deploy with:

```bash
npm run pages:deploy
```

The configured Cloudflare Pages project name is `propguard-dashboard`.

## Environment Variables

Set these in Cloudflare Pages or in a local environment file:

```env
ALPACA_API_KEY=your_key
ALPACA_API_SECRET=your_secret
ALPACA_BASE_URL=https://paper-api.alpaca.markets
ACCOUNT_SIZE=50000
PRESET=apex
```

## Presets

| Preset | Daily Loss | Max Drawdown | Profit Target |
|--------|------------|--------------|---------------|
| `apex` | 3% | 6% | 10% |
| `topstep` | 3% | 5% | 10% |
| `ftmo` | 5% | 10% | 10% |
| `custom` | You set it | You set it | You set it |

## Author

Built by [Saras Totey](https://sarastotey.com).
