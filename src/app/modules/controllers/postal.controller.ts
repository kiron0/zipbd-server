import httpStatus from "http-status";
import { AppError } from "../../../middleware/errorHandler";
import { catchAsync, sendResponse } from "../../../utils";
import {
  downloadDataService,
  getAllDataService,
  getAllDistrictsService,
  getCitiesByDistrictService,
  getPostOfficesByDistrictService,
} from "../services/postal.service";

function getSingleParam(value: unknown, fieldName: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new AppError(httpStatus.BAD_REQUEST, `${fieldName} is required`);
  }
  return value;
}

function getOptionalQueryString(
  value: unknown,
  fieldName: string,
): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string") {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      `Invalid query parameter "${fieldName}"`,
    );
  }
  return value;
}

const PUBLIC_CACHE_HEADER =
  "public, max-age=3600, stale-while-revalidate=86400";

export const getAllDistricts = catchAsync(async (_req, res) => {
  const { data, message } = await getAllDistrictsService();

  res.setHeader("Cache-Control", PUBLIC_CACHE_HEADER);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    data,
    message,
  });
});

export const getCitiesByDistrict = catchAsync(async (req, res) => {
  const district = getSingleParam(req.params.district, "District");

  const { found, data, message, suggestions } =
    await getCitiesByDistrictService(district);

  if (found) {
    res.setHeader("Cache-Control", PUBLIC_CACHE_HEADER);
  }

  sendResponse(res, {
    statusCode: found ? httpStatus.OK : httpStatus.NOT_FOUND,
    success: found,
    ...(found ? { data } : {}),
    ...(suggestions && suggestions.length ? { suggestions } : {}),
    message,
  });
});

export const getPostOfficesByDistrict = catchAsync(async (req, res) => {
  const district = getSingleParam(req.params.district, "District");
  const city = getSingleParam(req.params.city, "City");

  const { found, data, message, suggestions } =
    await getPostOfficesByDistrictService(district, city);

  if (found) {
    res.setHeader("Cache-Control", PUBLIC_CACHE_HEADER);
  }

  sendResponse(res, {
    statusCode: found ? httpStatus.OK : httpStatus.NOT_FOUND,
    success: found,
    ...(found ? { data } : {}),
    ...(suggestions && suggestions.length ? { suggestions } : {}),
    message,
  });
});

export const getAllData = catchAsync(async (_req, res) => {
  const { data, metadata, message } = await getAllDataService();

  res.setHeader("Cache-Control", PUBLIC_CACHE_HEADER);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    data: {
      postalData: data,
      metadata,
    },
    message,
  });
});

export const downloadData = catchAsync(async (req, res) => {
  const format = getOptionalQueryString(req.query.format, "format") ?? "json";
  const district = getOptionalQueryString(req.query.district, "district");
  const city = getOptionalQueryString(req.query.city, "city");

  const { data, contentType, filename } = await downloadDataService(
    format,
    district,
    city,
  );

  res.setHeader("Content-Type", contentType);
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.setHeader("Cache-Control", "no-store");

  res.status(httpStatus.OK).send(data);
});
