import httpStatus from "http-status";
import { AppError } from "../../../middleware/errorHandler";
import type {
  CityInfo,
  DistrictInfo,
  PostalEntry,
  Response,
} from "../../../types";
import { getSuggestions, postalData } from "../../../utils";

interface IndexedDistrict {
  district: string;
  cities: CityInfo[];
  cityNames: string[];
  cityMap: Map<string, PostalEntry[]>;
}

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

let totalCitiesCount = 0;
let totalPostOfficesCount = 0;

for (const d of sortedPostalData) {
  const cityNames: string[] = [];
  const cityMap = new Map<string, PostalEntry[]>();

  for (const c of d.cities) {
    totalCitiesCount += 1;
    cityNames.push(c.city);

    const entries: PostalEntry[] = c.postOffices.map((po) => ({
      city: c.city,
      postOffice: po.postOffice,
      postalCode: po.postalCode,
    }));
    cityMap.set(c.city.toLowerCase(), entries);
    totalPostOfficesCount += c.postOffices.length;
  }

  districtIndex.set(d.district.toLowerCase(), {
    district: d.district,
    cities: d.cities,
    cityNames,
    cityMap,
  });
}

const datasetMetadata: Response["metadata"] = {
  totalDistricts: sortedPostalData.length,
  totalCities: totalCitiesCount,
  totalPostOffices: totalPostOfficesCount,
};

export function getDatasetMetadata(): Response["metadata"] {
  return { ...datasetMetadata };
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
