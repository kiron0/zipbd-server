# Contributing to ZipBD API

Thank you for contributing to ZipBD API. Please follow the structure and workflow below so changes stay easy to review and ship.

## Repository Structure

- `src/app.ts`: Express app setup, security headers, root overview JSON (`/`), and error handling.
- `src/app/routes/`: Route definitions mounted under `/api/v1`.
- `src/app/modules/controllers/`: Request validation and HTTP response handlers.
- `src/app/modules/services/`: Pre-sorted, `Map`-indexed postal lookup services.
- `src/docs/swagger.ts`: OpenAPI 3.0 specification and Swagger UI (`/docs`, `/docs.json`).
- `src/utils/postal-code.ts`: Verified Bangladesh postal code dataset (districts, cities/thanas, post offices).
- `src/utils/`: Shared helpers (`suggest.ts`, `rate-limiter.ts`, `response.ts`, `catch-async.ts`).
- `tests/`: Vitest dataset integrity, service, and docs tests.

## Contribution Workflow

1. Create a branch from `main`.
2. Make focused changes.
3. Add or update tests when behavior or data changes.
4. Run checks locally before opening a pull request.
5. Open the pull request against `main`.

## Updating Postal Codes

Postal data lives in `src/utils/postal-code.ts`:

```ts
type PostOfficeInfo = { postOffice: string; postalCode: string };
type CityInfo = { city: string; postOffices: PostOfficeInfo[] };
type DistrictInfo = { district: string; cities: CityInfo[] };
```

### When adding or updating entries

- Verify every postal code against official Bangladesh Post Office (`bdpost.gov.bd`) records.
- Use valid 4-digit postal codes with no duplicates across the dataset.
- Keep districts, cities, and post offices sorted strictly A–Z.
- Preserve proper casing (for example, `Gulshan Model Town`, not `gulshan model town`).
- Keep any example counts or documentation accurate if metadata totals change.

## Testing Guidelines

This project uses **Vitest** (`vitest run`).

- **When changing API behavior or services:**
  - Add or update tests in `tests/postal.test.ts` focused on observable behavior.
  - Keep edge cases covered (case-insensitivity, whitespace trimming, `404` suggestions, input bounds).
- **When updating postal codes:**
  - Run `bun run test` to validate dataset uniqueness, 4-digit formatting, A–Z ordering, and metadata counts.

## Local Checks

Run these commands before opening a pull request:

```bash
bun run format
bun run lint
bun run build
bun run test
```

## Pull Request Notes

- Keep changes scoped to a single fix, data update, or feature.
- Follow existing TypeScript strict mode and Prettier conventions (avoid `any`).
- Update `src/docs/swagger.ts` and `README.md` when adding or changing endpoints or response shapes.
- Include a brief source reference when adding or correcting postal codes.
- **License:** By contributing, you agree that your contributions are licensed under the repository's [MIT License](./LICENSE).
