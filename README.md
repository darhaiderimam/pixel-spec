# Pixel Spec

[![CI](https://github.com/darhaiderimam/pixel-spec/actions/workflows/ci.yml/badge.svg)](https://github.com/darhaiderimam/pixel-spec/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-ready-2496ed?logo=docker&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-green)
[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-black?logo=vercel&logoColor=white)](https://pixel-spec.vercel.app/)

**Event catalog + payload studio** for Meta Conversions API and GA4 Measurement Protocol.

Not a copy checker. You pick an event contract, fill params, get a copyable JSON payload and a **dry-run HTTP preview**. Nothing is sent to Meta or Google.

## Live demo

**https://pixel-spec.vercel.app/**

![Pixel Spec screenshot](docs/screenshot.png)

## Features

- Meta CAPI catalog (`Purchase`, `Lead`, `ViewContent`)
- GA4 MP catalog (`purchase`, `generate_lead`, `view_item`)
- Payload builder with required / optional tracking
- Dry-run request preview (URL, headers, body)
- Vitest + GitHub Actions CI

## Quick start

```bash
git clone https://github.com/darhaiderimam/pixel-spec.git
cd pixel-spec
npm install
npm run dev
```

Open **http://localhost:8097**

```bash
docker compose up --build
```

## API

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Health |
| GET | `/api/catalog` | Catalog summaries |
| GET | `/api/catalog?platform=meta_capi` | Full catalog |
| POST | `/api/build` | Build payload + dry-run |

```bash
curl -s -X POST http://localhost:8097/api/build \
  -H "Content-Type: application/json" \
  -d '{"platform":"meta_capi","eventId":"Purchase","values":{"email":"a@b.com","value":"10","currency":"USD"},"pixelId":"123"}'
```

## License

MIT · [@darhaiderimam](https://github.com/darhaiderimam)
