<div align="center">
  <img src="https://cdn.jsdelivr.net/gh/kiron0/zipbd@main/public/icon.png" alt="ZipBD" width="76" height="76" />

  <h1>ZipBD API</h1>

  <p>
    Free, open-source REST API for Bangladesh postal codes.<br />
    All 64 districts, 491 cities/thanas, and 1,369 verified post offices — zero auth required.
  </p>

  <p>
    <a href="https://api.zip.kiron.dev/docs"><strong>Interactive Docs</strong></a>
    &nbsp;·&nbsp;
    <a href="https://api.zip.kiron.dev/docs.json">OpenAPI Spec</a>
    &nbsp;·&nbsp;
    <a href="https://api.zip.kiron.dev/">API Info</a>
    &nbsp;·&nbsp;
    <a href="https://github.com/kiron0/zipbd">Web App</a>
    &nbsp;·&nbsp;
    <a href="https://github.com/kiron0/zipbd-api/issues">Report Issue</a>
  </p>

  <p>
    <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-0f6b4a?style=flat-square" alt="MIT License" /></a>
    <img src="https://img.shields.io/badge/TypeScript-6-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Express-5-1f1b16?style=flat-square&logo=express&logoColor=white" alt="Express 5" />
    <img src="https://img.shields.io/badge/districts-64-0f6b4a?style=flat-square" alt="64 Districts" />
    <img src="https://img.shields.io/badge/post%20offices-1%2C369-0f6b4a?style=flat-square" alt="1,369 Post Offices" />
    <img src="https://img.shields.io/badge/rate%20limit-60%2Fmin-5e554a?style=flat-square" alt="60 req/min" />
  </p>
</div>

---

## Base URL

```text
https://api.zip.kiron.dev/api/v1
```

No API key, token, or registration required.

## Highlights

- **Complete Coverage** — 64 districts across all 8 divisions, sorted A–Z at every level
- **Fast Indexed Lookups** — Pre-sorted, `Map`-indexed in-memory dataset for $O(1)$ queries
- **Fuzzy Suggestions** — Returns Levenshtein `suggestions` on `404` when a district or city is misspelled
- **Production Hardened** — Rate limiting (`60 req/min`), security headers, strict parameter validation, and `Cache-Control`
- **Interactive Docs** — Clean Swagger UI at `/docs` with automatic light/dark mode and raw spec at `/docs.json`

## Endpoints

All API endpoints below are relative to the base URL `https://api.zip.kiron.dev/api/v1`:

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/districts` | List all 64 districts |
| `GET` | `/districts/:district/cities` | List cities/thanas in a district |
| `GET` | `/districts/:district/cities/:city/post-offices` | List post offices and 4-digit postal codes in a city |
| `GET` | `/all` | Complete hierarchical dataset with `metadata` counts |

Lookups are case-insensitive and whitespace-trimmed.

### Docs & Overview

Served at the root origin (`https://api.zip.kiron.dev`):

| Method | Route | Description |
| --- | --- | --- |
| `GET` | `/` | API overview JSON with endpoints, coverage, author, and credits |
| `GET` | `/docs` | Interactive Swagger UI documentation |
| `GET` | `/docs.json` | Raw OpenAPI 3.0 specification |

## Quick Start

### cURL

```bash
# API overview & credits
curl https://api.zip.kiron.dev/

# List all districts
curl https://api.zip.kiron.dev/api/v1/districts

# List cities in Dhaka
curl https://api.zip.kiron.dev/api/v1/districts/dhaka/cities

# List post offices in Gulshan, Dhaka
curl https://api.zip.kiron.dev/api/v1/districts/dhaka/cities/gulshan/post-offices

# Fetch complete dataset with metadata
curl https://api.zip.kiron.dev/api/v1/all
```

### JavaScript / TypeScript

```ts
const res = await fetch(
  "https://api.zip.kiron.dev/api/v1/districts/dhaka/cities/gulshan/post-offices",
);
const { data } = await res.json();
console.log(data);
```

### Python

```python
import requests

res = requests.get(
    "https://api.zip.kiron.dev/api/v1/districts/dhaka/cities/gulshan/post-offices",
    timeout=10,
)
print(res.json()["data"])
```

## Response Examples

<details>
<summary><strong>Root overview — <code>GET /</code></strong></summary>

```json
{
  "name": "ZipBD API",
  "version": "1.0.0",
  "description": "Free public REST API for Bangladesh postal codes covering all 64 districts, cities/thanas, and verified post offices.",
  "docs": "/docs",
  "openapi": "/docs.json",
  "baseUrl": "/api/v1",
  "endpoints": {
    "districts": "/districts",
    "citiesByDistrict": "/districts/:district/cities",
    "postOfficesByCity": "/districts/:district/cities/:city/post-offices",
    "all": "/all"
  },
  "coverage": {
    "totalDistricts": 64,
    "totalCities": 491,
    "totalPostOffices": 1369
  },
  "rateLimit": "60 requests per minute in production",
  "author": {
    "name": "Toufiq Hasan Kiron",
    "website": "https://kiron.dev",
    "github": "https://github.com/kiron0"
  },
  "credits": [
    "Bangladesh Post Office (Directorate of Posts) — official postal code records",
    "ZipBD open-source contributors"
  ],
  "repository": "https://github.com/kiron0/zipbd-api",
  "license": "MIT"
}
```

</details>

<details>
<summary><strong>Success — <code>200 OK</code></strong></summary>

```json
{
  "statusCode": 200,
  "success": true,
  "message": "Found 2 post offices in Dhaka, Gulshan",
  "data": [
    {
      "city": "Gulshan",
      "postOffice": "Banani TSO",
      "postalCode": "1213"
    },
    {
      "city": "Gulshan",
      "postOffice": "Gulshan Model Town",
      "postalCode": "1212"
    }
  ]
}
```

</details>

<details>
<summary><strong>Not found with suggestions — <code>404 Not Found</code></strong></summary>

```json
{
  "statusCode": 404,
  "success": false,
  "message": "District not found",
  "suggestions": ["Dhaka"]
}
```

</details>

### Status Codes

| Status | Meaning |
| --- | --- |
| `200` | Request succeeded |
| `400` | Missing or invalid route parameter |
| `404` | Unknown district or city (may include `suggestions`) |
| `429` | Rate limit exceeded (`60 req/min` per IP in production) |

## Dataset Coverage

| Metric | Count |
| --- | --- |
| Divisions | 8 |
| Districts | 64 |
| Cities / Thanas | 491 |
| Post Offices | 1,369 |

## Self-Hosting

```bash
git clone https://github.com/kiron0/zipbd-api.git
cd zipbd-api
bun install
cp .env.example .env
bun run dev
```

| Variable | Default | Description |
| --- | --- | --- |
| `NODE_ENV` | `development` | `development` or `production` (enables rate limiting) |
| `PORT` | `8000` | HTTP port for local server (ignored on Vercel) |

### Scripts

| Command | Description |
| --- | --- |
| `bun run dev` | Start dev server with auto-reload |
| `bun run lint` | Type-check with `tsc --noEmit` |
| `bun run build` | Clean and compile TypeScript to `dist/` |
| `bun run test` | Run Vitest suite |
| `bun run format` | Format code with Prettier |
| `bun run start` | Run compiled production build |

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for repository structure, postal code guidelines, testing, and pull request requirements.

## Author & Credits

- **Author:** [Toufiq Hasan Kiron](https://kiron.dev) ([@kiron0](https://github.com/kiron0))
- **Data source:** Bangladesh Post Office (Directorate of Posts)

## License

MIT — see [LICENSE](./LICENSE).
