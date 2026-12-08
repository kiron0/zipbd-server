import ejs from "ejs";
import path from "path";
import { fileURLToPath } from "url";
import { describe, expect, it } from "vitest";
import {
  downloadDataService,
  getAllDataService,
  getAllDistrictsService,
  getCitiesByDistrictService,
  getDatasetMetadata,
  getPostOfficesByDistrictService,
} from "../src/app/modules/services/postal.service";
import { AppError } from "../src/middleware/errorHandler";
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

describe("Data export & security", () => {
  it("escapes XML special characters and sanitizes filenames", async () => {
    const xml = await downloadDataService("xml", "CoxsBazar");
    expect(typeof xml.data).toBe("string");
    expect(xml.data as string).toContain("Cox&apos;s Bazar Sadar");
    expect(xml.filename).toMatch(
      /^postal-codes-coxsbazar-\d{4}-\d{2}-\d{2}\.xml$/,
    );
  });

  it("exports CSV, TXT, and JSON cleanly", async () => {
    const csv = await downloadDataService("csv", "dhaka", "gulshan");
    expect(typeof csv.data).toBe("string");
    expect(csv.data as string).toContain(
      '"Dhaka","Gulshan","Banani TSO","1213"',
    );

    const txt = await downloadDataService("txt", "dhaka", "gulshan");
    expect(typeof txt.data).toBe("string");
    expect(txt.data as string).toContain("Dhaka\tGulshan\tBanani TSO\t1213");

    const json = await downloadDataService("json", "dhaka", "gulshan");
    expect(typeof json.data).toBe("object");
  });

  it("rejects unsupported formats and city-without-district with 400", async () => {
    await expect(downloadDataService("exe")).rejects.toBeInstanceOf(AppError);
    await expect(
      downloadDataService("json", undefined, "gulshan"),
    ).rejects.toBeInstanceOf(AppError);
  });
});

describe("EJS views", () => {
  it("renders index.ejs and download.ejs with live metadata", async () => {
    const stats = getDatasetMetadata();
    const viewsDir = path.join(
      path.dirname(fileURLToPath(import.meta.url)),
      "../views",
    );

    const indexHtml = await ejs.renderFile(path.join(viewsDir, "index.ejs"), {
      stats,
      enableAnalytics: false,
    });
    expect(indexHtml).toContain("ZipBD");
    expect(indexHtml).toContain("1,369");

    const downloadHtml = await ejs.renderFile(
      path.join(viewsDir, "download.ejs"),
      { stats, enableAnalytics: false },
    );
    expect(downloadHtml).toContain("Download postal code datasets");
    expect(downloadHtml).toContain("1,369");
  });
});
