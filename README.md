# zoya SPEAKS · BE HEARD

[![CI](https://github.com/LehakoeThinane/Zoya-Website/actions/workflows/ci.yml/badge.svg)](https://github.com/LehakoeThinane/Zoya-Website/actions/workflows/ci.yml)

Astro + Tailwind site for ZoyaSpeaks / BE HEARD / BUWA: static content pages up front, a small serverless "Bridge" API behind them that talks to BiznizFlowPilot (CRM/portal), PayFast (payments), and Turnstile (bot protection).

## Development

```bash
npm install
npm run dev      # http://localhost:4321
npm run check    # typecheck
npm run build    # production build to dist/
```

Copy `.env.example` to `.env` and fill in real values before the Bridge API routes (`src/pages/api/**`) will work end to end.

## CI

Every push and pull request runs via [GitHub Actions](.github/workflows/ci.yml):

1. **Typecheck & Build** — `astro check` then `astro build`
2. **Lighthouse CI** — builds and audits the site, reporting performance/accessibility/best-practices/SEO scores (currently informational, see `.lighthouserc.json`)

## Deploy

Not yet connected. The intended path is Cloudflare Pages' native Git integration (no extra tooling, no secrets in this repo):

1. Cloudflare dashboard → Workers & Pages → Create → Pages → Connect to Git → select this repo
2. Build command: `npm run build`, output directory: `dist`, framework preset: Astro
3. Pushes to `main` deploy to production; pull requests get preview URLs

## Structure

- `src/pages/` — routes (content pages + `api/**` Bridge endpoints)
- `src/components/` — component library (Nav, DoorCard, PillarBadge, FormIsland, etc.)
- `src/lib/` — server-side integrations (BiznizFlowPilot, PayFast, Turnstile, email, alerts)
