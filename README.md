# ZipBD API — Bangladesh Postal Code REST API

Free, open-source public REST API providing verified four-digit postal codes for all **64 districts**, **491 cities/thanas**, and **1,369 post offices** in Bangladesh.

- **API Info (JSON):** `https://zipbd-api.vercel.app/`
- **Interactive Docs (Swagger UI):** `https://zipbd-api.vercel.app/docs`
- **OpenAPI 3.0 Spec:** `https://zipbd-api.vercel.app/docs.json`
- **Base URL:** `https://zipbd-api.vercel.app/api/v1`

No API key or registration required.

## Highlights

- **Complete Coverage** — All 64 districts across all 8 divisions, sorted A–Z at every level
- **Fast Lookups** — Pre-sorted, `Map`-indexed in-memory dataset for $O(1)$ district and city queries
- **Smart Suggestions** — Fuzzy Levenshtein `suggestions` returned on `404` when a name is misspelled
- **Production Hardened** — Rate limiting (`60 req/min` in production), security headers, strict parameter validation, and `Cache-Control` caching
- **Interactive Docs** — Clean Swagger UI at `/docs` synced with automatic light and dark modes (zero template bloat)

## Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/` | API overview JSON with endpoints, coverage, author, and credits |
| `GET` | `/docs` | Interactive Swagger UI documentation |
| `GET` | `/docs.json` | Raw OpenAPI 3.0 specification |
| `GET` | `/api/v1/districts` | List all 64 districts |
| `GET` | `/api/v1/districts/:district/cities` | List cities/thanas in a district |
| `GET` | `/api/v1/districts/:district/cities/:city/post-offices` | List post offices and postal codes in a city |
| `GET` | `/api/v1/all` | Complete hierarchical dataset with `metadata` counts |

## Quick Start

### cURL

```bash
# API overview & credits
curl https://zipbd-api.vercel.app/

# List all districts
curl https://zipbd-api.vercel.app/api/v1/districts

# List cities in Dhaka
curl https://zipbd-api.vercel.app/api/v1/districts/dhaka/cities

# List post offices in Gulshan, Dhaka
curl https://zipbd-api.vercel.app/api/v1/districts/dhaka/cities/gulshan/post-offices

# Fetch full dataset with metadata
curl https://zipbd-api.vercel.app/api/v1/all
```

### JavaScript / TypeScript (`fetch`)

```ts
const res = await fetch(
  "https://zipbd-api.vercel.app/api/v1/districts/dhaka/cities/gulshan/post-offices",
);
const { data } = await res.json();
console.log(data);
```

### Python (`requests`)

```python
import requests

res = requests.get(
    "https://zipbd-api.vercel.app/api/v1/districts/dhaka/cities/gulshan/post-offices",
    timeout=10,
)
print(res.json()["data"])
```

## Response Format

### Root Overview (`GET /`)

```json
{
  "name": "ZipBD API",
  "version": "1.0.0",
  "description": "Free public REST API for Bangladesh postal codes covering all 64 districts, cities/thanas, and verified post offices.",
  "docs": "/docs",
  "openapi": "/docs.json",
  "endpoints": {
    "districts": "/api/v1/districts",
    "citiesByDistrict": "/api/v1/districts/:district/cities",
    "postOfficesByCity": "/api/v1/districts/:district/cities/:city/post-offices",
    "all": "/api/v1/all"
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

### Success (`200 OK`)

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

### Not Found with Fuzzy Suggestions (`404 Not Found`)

```json
{
  "statusCode": 404,
  "success": false,
  "message": "District not found",
  "suggestions": ["Dhaka"]
}
```

### Rate Limits & Errors

- **`400 Bad Request`** — Missing or invalid route parameters
- **`404 Not Found`** — Unknown district or city (with optional `suggestions` array)
- **`429 Too Many Requests`** — Exceeded `60 requests/minute` per IP in production (standard `RateLimit-*` headers returned)

## Dataset Coverage

| Metric | Count |
| --- | --- |
| Districts | 64 |
| Cities / Thanas | 491 |
| Post Offices | 1,369 |

Lookups are case-insensitive and whitespace-trimmed.

## Self-Hosting

### Prerequisites

- [Bun](https://bun.sh/) (recommended) or Node.js 20+

### Local Setup

```bash
bun install
cp .env.example .env
bun run dev
```

Open `http://localhost:8000` for the JSON overview or `http://localhost:8000/docs` for Swagger UI.

### Environment Variables

| Variable | Default | Description |
| --- | --- | --- |
| `NODE_ENV` | `development` | `development` or `production` (enables rate limiting) |
| `PORT` | `8000` | HTTP port for local server (ignored on Vercel serverless) |

### Scripts

| Command | Description |
| --- | --- |
| `bun run dev` | Start dev server with auto-reload |
| `bun run lint` | Type-check with `tsc --noEmit` |
| `bun run build` | Clean and compile TypeScript to `dist/` |
| `bun run test` | Run Vitest suite |
| `bun run format` | Format source files with Prettier |
| `bun run start` | Run compiled server (`./dist/index.js`) |

## Contributing

Contributions — especially verified Bangladesh Post Office additions or corrections — are welcome!

Postal records live in `src/utils/postal-code.ts`:

```ts
type PostOfficeInfo = { postOffice: string; postalCode: string };
type CityInfo = { city: string; postOffices: PostOfficeInfo[] };
type DistrictInfo = { district: string; cities: CityInfo[] };
```

Before opening a pull request:

1. Verify every postal code against official Bangladesh Post Office (`bdpost.gov.bd`) records
2. Keep districts, cities, and post offices sorted A–Z with no duplicates and 4-digit codes
3. Update `src/docs/swagger.ts` if you change any endpoint or response shape
4. Run `bun run format && bun run lint && bun run build && bun run test`

## Author & Credits

- **Author:** [Toufiq Hasan Kiron](https://kiron.dev) ([@kiron0](https://github.com/kiron0))
- **Data source:** Bangladesh Post Office (Directorate of Posts)

## License

MIT — see [LICENSE](./LICENSE).
