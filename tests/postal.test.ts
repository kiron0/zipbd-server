import { describe, expect, it } from "vitest";
import { app } from "../src/app";
import {
  getAllDataService,
  getAllDistrictsService,
  getCitiesByDistrictService,
  getDatasetMetadata,
  getPostOfficesByDistrictService,
} from "../src/app/modules/services/postal.service";
import { mountSwagger, swaggerSpec } from "../src/docs/swagger";
import { getSuggestions, postalData } from "../src/utils";

describe("Postal dataset integrity", () => {
  it("contains all 64 districts with valid unique 4-digit postal codes sorted A-Z", () => {
    expect(postalData.length).toBe(64);
    const seenCodes = new Set<string>();

    for (let i = 0; i < postalData.length; i++) {
      const d = postalData[i];
      if (i > 0) {
        expect(
          d.district.localeCompare(postalData[i - 1].district),
        ).toBeGreaterThanOrEqual(0);
      }
      expect(d.district).toBe(d.district.trim());

      const seenCities = new Set<string>();
      for (let j = 0; j < d.cities.length; j++) {
        const c = d.cities[j];
        if (j > 0) {
          expect(
            c.city.localeCompare(d.cities[j - 1].city),
          ).toBeGreaterThanOrEqual(0);
        }
        expect(seenCities.has(c.city.toLowerCase())).toBe(false);
        seenCities.add(c.city.toLowerCase());

        for (let k = 0; k < c.postOffices.length; k++) {
          const po = c.postOffices[k];
          if (k > 0) {
            expect(
              po.postOffice.localeCompare(c.postOffices[k - 1].postOffice),
            ).toBeGreaterThanOrEqual(0);
          }
          expect(/^\d{4}$/.test(po.postalCode)).toBe(true);
          expect(seenCodes.has(po.postalCode)).toBe(false);
          seenCodes.add(po.postalCode);
        }
      }
    }
  });

  it("matches live metadata counts", async () => {
    const meta = getDatasetMetadata();
    const all = await getAllDataService();
    expect(all.metadata).toEqual(meta);
    expect(meta.totalDistricts).toBe(64);
    expect(meta.totalCities).toBe(491);
    expect(meta.totalPostOffices).toBe(1369);
  });
});

describe("Postal services", () => {
  it("lists all 64 districts", async () => {
    const res = await getAllDistrictsService();
    expect(res.data.length).toBe(64);
    expect(res.data).toContain("Dhaka");
  });

  it("returns cities for a district case-insensitively and suggests on typos", async () => {
    const found = await getCitiesByDistrictService("  dHaKa ");
    expect(found.found).toBe(true);
    expect(found.data).toContain("Gulshan");

    const missed = await getCitiesByDistrictService("dhak");
    expect(missed.found).toBe(false);
    expect(missed.suggestions).toContain("Dhaka");
  });

  it("returns verified post offices including newly added codes", async () => {
    const gulshan = await getPostOfficesByDistrictService("dhaka", "gulshan");
    expect(gulshan.found).toBe(true);
    expect(gulshan.data).toEqual([
      { city: "Gulshan", postOffice: "Banani TSO", postalCode: "1213" },
      { city: "Gulshan", postOffice: "Gulshan Model Town", postalCode: "1212" },
    ]);

    const mirpur = await getPostOfficesByDistrictService("dhaka", "mirpur");
    expect(
      mirpur.data.some(
        (p) => p.postOffice === "Mirpur TSO" && p.postalCode === "1216",
      ),
    ).toBe(true);

    const gazipur = await getPostOfficesByDistrictService(
      "gazipur",
      "gazipur sadar",
    );
    expect(gazipur.data.some((p) => p.postalCode === "1705")).toBe(true);
    expect(gazipur.data.some((p) => p.postalCode === "1707")).toBe(true);

    const manikganj = await getPostOfficesByDistrictService(
      "manikganj",
      "daulatpur",
    );
    expect(manikganj.found).toBe(true);
    expect(manikganj.data[0]?.postalCode).toBe("1860");
  });

  it("bounds suggestion input length and ignores empty queries", () => {
    expect(getSuggestions("", ["Dhaka", "Khulna"])).toEqual([]);
    expect(getSuggestions("a".repeat(10000), ["Dhaka", "Khulna"])).toEqual([]);
  });
});

describe("Root route & API docs", () => {
  it("returns welcome JSON with author and credits on GET /", () => {
    const router = (
      app as unknown as {
        router?: {
          stack?: Array<{
            route?: {
              path?: string;
              stack?: Array<{ handle: (req: unknown, res: unknown) => void }>;
            };
          }>;
        };
      }
    ).router;
    const rootLayer = router?.stack?.find((l) => l.route?.path === "/");
    expect(rootLayer).toBeDefined();

    let statusCode = 0;
    let body: Record<string, unknown> = {};
    rootLayer?.route?.stack?.[0]?.handle(
      {},
      {
        setHeader: () => {},
        status(code: number) {
          statusCode = code;
          return this;
        },
        json(payload: Record<string, unknown>) {
          body = payload;
        },
      },
    );

    expect(statusCode).toBe(200);
    expect(body.name).toBe("ZipBD API");
    expect(body.docs).toBe("/docs");
    expect(body.openapi).toBe("/docs.json");
    expect(body.baseUrl).toBe("/api/v1");
    expect(body.endpoints).toEqual({
      districts: "/districts",
      citiesByDistrict: "/districts/:district/cities",
      postOfficesByCity: "/districts/:district/cities/:city/post-offices",
      all: "/all",
    });
    expect(body.author).toEqual({
      name: "Toufiq Hasan Kiron",
      website: "https://kiron.dev",
      github: "https://github.com/kiron0",
    });
    expect(Array.isArray(body.credits)).toBe(true);
    expect(body.endpoints).not.toHaveProperty("download");
  });

  it("serves Swagger UI HTML and OpenAPI spec without download route", () => {
    const spec = swaggerSpec as {
      info?: { title?: string; description?: string };
      paths?: Record<string, unknown>;
    };
    expect(spec.info?.title).toBe("ZipBD API");
    expect(spec.info?.description).toContain("1,369");
    expect(Object.keys(spec.paths ?? {})).toContain("/districts");
    expect(Object.keys(spec.paths ?? {})).not.toContain("/api/v1/districts");
    expect(Object.keys(spec.paths ?? {})).not.toContain("/download");

    let docsHtml = "";
    let docsJson: unknown = null;
    const fakeApp = {
      get(
        route: string,
        handler: (
          req: unknown,
          res: {
            setHeader: () => void;
            type: () => { send: (body: string) => void };
            send: (body: unknown) => void;
          },
        ) => void,
      ) {
        handler(
          {},
          {
            setHeader: () => {},
            type: () => ({
              send: (body: string) => {
                if (route === "/docs") docsHtml = body;
              },
            }),
            send: (body: unknown) => {
              if (route === "/docs.json") docsJson = body;
            },
          },
        );
      },
    };

    mountSwagger(fakeApp as unknown as Parameters<typeof mountSwagger>[0]);
    expect(docsHtml).toContain("ZipBD");
    expect(docsHtml).toContain("swagger-ui");
    expect(docsHtml).not.toContain("zipbd-bar");
    expect(docsHtml).not.toContain("/icon.png");
    expect(docsHtml).not.toContain("/favicon.ico");
    expect(docsHtml).not.toContain("/og.png");
    expect(docsHtml).not.toContain("/download");
    expect(docsJson).toBe(swaggerSpec);
  });
});
