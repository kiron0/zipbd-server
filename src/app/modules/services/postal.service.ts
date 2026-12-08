import httpStatus from "http-status";
import { AppError } from "../../../middleware/errorHandler";
import type {
  CityInfo,
  DistrictInfo,
  PostalEntry,
  Response,
} from "../../../types";
import { getSuggestions, postalData } from "../../../utils";

export interface ExportRecord {
  district: string;
  city: string;
  postOffice: string;
  postalCode: string;
}

export interface DownloadResult {
  data:
    | string
    | {
        total: number;
        timestamp: string;
        data: ExportRecord[];
      };
  message: string;
  contentType: string;
  filename: string;
}

interface IndexedDistrict {
  district: string;
  cities: CityInfo[];
  cityNames: string[];
  cityMap: Map<string, PostalEntry[]>;
  flattened: ExportRecord[];
}

const VALID_EXPORT_FORMATS = new Set(["json", "csv", "xml", "txt"]);

// Pre-sort and index the static dataset once at startup for O(1) lookups.
const sortedPostalData: DistrictInfo[] = [...postalData]
  .map((d) => ({
    district: d.district,
    cities: [...d.cities]
      .map((c) => ({
        city: c.city,
        postOffices: [...c.postOffices].sort((a, b) =>
          a.postOffice.localeCompare(b.postOffice),
        ),
      }))
      .sort((a, b) => a.city.localeCompare(b.city)),
  }))
  .sort((a, b) => a.district.localeCompare(b.district));

const sortedDistrictNames: string[] = sortedPostalData.map((d) => d.district);
const districtIndex = new Map<string, IndexedDistrict>();
const allExportRecords: ExportRecord[] = [];

let totalCitiesCount = 0;
let totalPostOfficesCount = 0;

for (const d of sortedPostalData) {
  const cityNames: string[] = [];
  const cityMap = new Map<string, PostalEntry[]>();
  const flattened: ExportRecord[] = [];

  for (const c of d.cities) {
    totalCitiesCount += 1;
    cityNames.push(c.city);

    const entries: PostalEntry[] = c.postOffices.map((po) => ({
      city: c.city,
      postOffice: po.postOffice,
      postalCode: po.postalCode,
    }));
    cityMap.set(c.city.toLowerCase(), entries);

    for (const po of c.postOffices) {
      totalPostOfficesCount += 1;
      const record: ExportRecord = {
        district: d.district,
        city: c.city,
        postOffice: po.postOffice,
        postalCode: po.postalCode,
      };
      flattened.push(record);
      allExportRecords.push(record);
    }
  }

  flattened.sort((a, b) => a.postOffice.localeCompare(b.postOffice));

  districtIndex.set(d.district.toLowerCase(), {
    district: d.district,
    cities: d.cities,
    cityNames,
    cityMap,
    flattened,
  });
}

allExportRecords.sort((a, b) => a.postOffice.localeCompare(b.postOffice));

const datasetMetadata: Response["metadata"] = {
  totalDistricts: sortedPostalData.length,
  totalCities: totalCitiesCount,
  totalPostOffices: totalPostOfficesCount,
};

export function getDatasetMetadata(): Response["metadata"] {
  return { ...datasetMetadata };
}

function escapeCsvCell(value: string): string {
  const neutralized = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toFilenameSlug(value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "data";
}

export async function getAllDistrictsService(): Promise<{
  data: string[];
  message: string;
}> {
  return {
    data: sortedDistrictNames,
    message: `Found ${sortedDistrictNames.length} districts`,
  };
}

export async function getCitiesByDistrictService(district: string): Promise<{
  found: boolean;
  data: string[];
  message: string;
  suggestions?: string[];
}> {
  if (!district || typeof district !== "string" || !district.trim()) {
    throw new AppError(httpStatus.BAD_REQUEST, "District is required");
  }

  const normalizedDistrict = district.trim().toLowerCase();
  const matched = districtIndex.get(normalizedDistrict);

  if (!matched) {
    const suggestions = getSuggestions(district, sortedDistrictNames);
    return {
      found: false,
      data: [],
      message: "District not found",
      ...(suggestions.length ? { suggestions } : {}),
    };
  }

  return {
    found: true,
    data: matched.cityNames,
    message: `Found ${matched.cityNames.length} cities in ${matched.district}`,
  };
}

export async function getPostOfficesByDistrictService(
  district: string,
  city: string,
): Promise<{
  found: boolean;
  data: PostalEntry[];
  message: string;
  suggestions?: string[];
}> {
  if (!district || typeof district !== "string" || !district.trim()) {
    throw new AppError(httpStatus.BAD_REQUEST, "District is required");
  }

  if (!city || typeof city !== "string" || !city.trim()) {
    throw new AppError(httpStatus.BAD_REQUEST, "City is required");
  }

  const lowerDistrict = district.trim().toLowerCase();
  const lowerCity = city.trim().toLowerCase();

  const matchedDistrict = districtIndex.get(lowerDistrict);

  if (!matchedDistrict) {
    const suggestions = getSuggestions(district, sortedDistrictNames);
    return {
      found: false,
      data: [],
      message: "District not found",
      ...(suggestions.length ? { suggestions } : {}),
    };
  }

  const postOffices = matchedDistrict.cityMap.get(lowerCity);
  if (!postOffices) {
    const suggestions = getSuggestions(city, matchedDistrict.cityNames);
    return {
      found: false,
      data: [],
      message: "City not found in the specified district",
      ...(suggestions.length ? { suggestions } : {}),
    };
  }

  const canonicalCity = postOffices[0]?.city ?? city.trim();

  return {
    found: true,
    data: postOffices,
    message: `Found ${postOffices.length} post offices in ${matchedDistrict.district}, ${canonicalCity}`,
  };
}

export async function getAllDataService(): Promise<Response> {
  return {
    data: sortedPostalData,
    metadata: datasetMetadata,
    message: `Found ${datasetMetadata.totalDistricts} districts, ${datasetMetadata.totalCities} cities, and ${datasetMetadata.totalPostOffices} post offices`,
  };
}

export async function downloadDataService(
  format: string = "json",
  district?: string,
  city?: string,
): Promise<DownloadResult> {
  const normalizedFormat = format.trim().toLowerCase() || "json";
  if (!VALID_EXPORT_FORMATS.has(normalizedFormat)) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      `Invalid format "${format}". Supported formats: json, csv, xml, txt`,
    );
  }

  const trimmedDistrict = district?.trim();
  const trimmedCity = city?.trim();

  if (trimmedCity && !trimmedDistrict) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "District query parameter is required when filtering by city",
    );
  }

  let dataToExport: ExportRecord[];
  let filenameScope = "all";

  if (trimmedDistrict) {
    const matchedDistrict = districtIndex.get(trimmedDistrict.toLowerCase());
    if (!matchedDistrict) {
      throw new AppError(httpStatus.NOT_FOUND, "District not found");
    }

    filenameScope = toFilenameSlug(matchedDistrict.district);

    if (trimmedCity) {
      const lowerCity = trimmedCity.toLowerCase();
      const exactEntries = matchedDistrict.cityMap.get(lowerCity);

      if (exactEntries) {
        dataToExport = exactEntries.map((entry) => ({
          district: matchedDistrict.district,
          city: entry.city,
          postOffice: entry.postOffice,
          postalCode: entry.postalCode,
        }));
      } else {
        const partialEntries = matchedDistrict.flattened.filter((entry) =>
          entry.city.toLowerCase().includes(lowerCity),
        );

        if (partialEntries.length === 0) {
          throw new AppError(
            httpStatus.NOT_FOUND,
            "City not found in the specified district",
          );
        }

        dataToExport = partialEntries;
      }

      filenameScope = `${filenameScope}-${toFilenameSlug(trimmedCity)}`;
    } else {
      dataToExport = matchedDistrict.flattened;
    }
  } else {
    dataToExport = allExportRecords;
  }

  const timestamp = new Date().toISOString().split("T")[0];

  switch (normalizedFormat) {
    case "csv": {
      const csvHeaders = "District,City,Post Office,Postal Code\n";
      const csvData = dataToExport
        .map((entry) =>
          [
            escapeCsvCell(entry.district),
            escapeCsvCell(entry.city),
            escapeCsvCell(entry.postOffice),
            escapeCsvCell(entry.postalCode),
          ].join(","),
        )
        .join("\n");

      return {
        data: csvHeaders + csvData,
        message: `Downloaded ${dataToExport.length} records in CSV format`,
        contentType: "text/csv; charset=utf-8",
        filename: `postal-codes-${filenameScope}-${timestamp}.csv`,
      };
    }

    case "xml": {
      const xmlEntries = dataToExport
        .map(
          (entry) => `  <entry>
    <district>${escapeXml(entry.district)}</district>
    <city>${escapeXml(entry.city)}</city>
    <postOffice>${escapeXml(entry.postOffice)}</postOffice>
    <postalCode>${escapeXml(entry.postalCode)}</postalCode>
  </entry>`,
        )
        .join("\n");

      const xmlContent = `<?xml version="1.0" encoding="UTF-8"?>
<postalCodes>
${xmlEntries}
</postalCodes>`;

      return {
        data: xmlContent,
        message: `Downloaded ${dataToExport.length} records in XML format`,
        contentType: "application/xml; charset=utf-8",
        filename: `postal-codes-${filenameScope}-${timestamp}.xml`,
      };
    }

    case "txt": {
      const txtContent = dataToExport
        .map(
          (entry) =>
            `${entry.district}\t${entry.city}\t${entry.postOffice}\t${entry.postalCode}`,
        )
        .join("\n");

      return {
        data: txtContent,
        message: `Downloaded ${dataToExport.length} records in TXT format`,
        contentType: "text/plain; charset=utf-8",
        filename: `postal-codes-${filenameScope}-${timestamp}.txt`,
      };
    }

    case "json":
    default:
      return {
        data: {
          total: dataToExport.length,
          timestamp: new Date().toISOString(),
          data: dataToExport,
        },
        message: `Downloaded ${dataToExport.length} records in JSON format`,
        contentType: "application/json; charset=utf-8",
        filename: `postal-codes-${filenameScope}-${timestamp}.json`,
      };
  }
}
