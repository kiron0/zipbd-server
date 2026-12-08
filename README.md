# ZipBD Server — Bangladesh Postal Code API

A fast, lightweight REST API providing verified postal code data for all 64 districts of Bangladesh. Built with Node.js, Express 5, and TypeScript.

## Features

- **Complete Coverage**: All 64 districts of Bangladesh (491 cities/thanas, 1,369 verified post offices) with hierarchical District → City → Post Office data
- **Fast Indexed Lookups**: Pre-sorted and `Map`-indexed in-memory dataset for $O(1)$ district and city lookups
- **Smart Suggestions**: Fuzzy Levenshtein suggestions returned when a district or city name is misspelled (`404` with `suggestions`)
- **Multi-Format Export**: Download full or filtered datasets in **JSON**, **CSV**, **XML**, and **TXT** formats (with CSV formula neutralization and XML escaping)
- **Interactive Docs**: Swagger UI at `/docs` and OpenAPI 3.0 spec at `/docs.json`
- **Production Hardened**: Rate limiting (`60 req/min` in production with `trust proxy`), security headers, strict parameter validation, and HTTP caching (`Cache-Control`)

## Getting Started

### Prerequisites

- [Bun](https://bun.sh/) (recommended) or Node.js 20+

### Installation & Local Development

```bash
# Install dependencies
bun install

# Create environment file
cp .env.example .env

# Start development server
bun run dev
```

The server starts on `http://localhost:8000` by default:

- Landing page: `http://localhost:8000/`
- Download UI: `http://localhost:8000/download`
- Swagger UI: `http://localhost:8000/docs`
- OpenAPI JSON: `http://localhost:8000/docs.json`

### Environment Variables

| Variable   | Default       | Description                                            |
| ---------- | ------------- | ------------------------------------------------------ |
| `NODE_ENV` | `development` | `development` or `production` (enables rate limiting)  |
| `PORT`     | `8000`        | HTTP server port (ignored on Vercel serverless deploy) |

### Available Scripts

| Command          | Description                          |
| ---------------- | ------------------------------------ |
| `bun run dev`    | Start dev server with auto-reload    |
| `bun run build`  | Clean and compile TypeScript to `dist/` |
| `bun run start`  | Run compiled production server       |
| `bun run format` | Format codebase with Prettier        |

## API Reference

All API endpoints are mounted under `/api/v1` and return A–Z sorted data.

| Method | Endpoint                                                 | Description                                        |
| ------ | -------------------------------------------------------- | -------------------------------------------------- |
| `GET`  | `/api/v1/districts`                                      | List all 64 districts                              |
| `GET`  | `/api/v1/districts/:district/cities`                     | List all cities/thanas in a district               |
| `GET`  | `/api/v1/districts/:district/cities/:city/post-offices`  | List post offices and postal codes in a city       |
| `GET`  | `/api/v1/all`                                            | Full hierarchical dataset with summary `metadata`  |
| `GET`  | `/api/v1/download`                                       | Export data (`format=json\|csv\|xml\|txt`, optional `district` and `city`) |

### Examples

```bash
# List all districts
curl http://localhost:8000/api/v1/districts

# List cities in a district
curl http://localhost:8000/api/v1/districts/dhaka/cities

# List post offices for a city in a district
curl http://localhost:8000/api/v1/districts/dhaka/cities/gulshan/post-offices

# Fetch full dataset with metadata
curl http://localhost:8000/api/v1/all

# Download dataset (json | csv | xml | txt)
curl "http://localhost:8000/api/v1/download?format=csv&district=dhaka&city=gulshan"
```

### Standard Response Shape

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

When a district or city is not found, the API returns HTTP `404` with `success: false` and optional `suggestions: string[]` containing close matches. Rate-limited requests return HTTP `429`.

## Contributing

### Updating Postal Codes

Postal data lives in `src/utils/postal-code.ts`:

```ts
type PostOfficeInfo = { postOffice: string; postalCode: string };
type CityInfo = { city: string; postOffices: PostOfficeInfo[] };
type DistrictInfo = { district: string; cities: CityInfo[] };
```

Guidelines:

- Keep districts, cities, and post offices sorted A–Z
- Ensure every postal code is a verified 4-digit Bangladesh Post Office code
- Avoid duplicate entries and preserve proper casing (e.g., `Gulshan Model Town`)
- Run `bun run build` and `bun run format` before opening a pull request
- Keep `src/docs/swagger.ts` updated if you add or modify endpoints

## License

This project is licensed under the MIT License — see the [LICENSE](./LICENSE) file for details.

## Acknowledgments

- Bangladesh Post Office (Directorate of Posts) for official postal code records
- All contributors and users
