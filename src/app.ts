import cors from "cors";
import "dotenv/config";
import express, { Application, Request, Response } from "express";
import httpStatus from "http-status";
import path from "path";
import { getDatasetMetadata } from "./app/modules/services/postal.service";
import { postalRoutes } from "./app/routes/postal.route";
import config from "./config";
import { mountSwagger } from "./docs/swagger";
import { errorHandler } from "./middleware/errorHandler";
import { sendResponse } from "./utils";

const app: Application = express();

app.disable("x-powered-by");
app.set("trust proxy", 1);

app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()",
  );
  next();
});

app.use(cors());
app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));

app.use(
  express.static(path.join(__dirname, "../public"), {
    maxAge: config.env === "production" ? "7d" : 0,
  }),
);

app.use("/api/v1", postalRoutes);

app.get("/", (_req: Request, res: Response) => {
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.status(httpStatus.OK).json({
    name: "ZipBD API",
    version: "1.0.0",
    description:
      "Free public REST API for Bangladesh postal codes covering all 64 districts, cities/thanas, and verified post offices.",
    docs: "/docs",
    openapi: "/docs.json",
    endpoints: {
      districts: "/api/v1/districts",
      citiesByDistrict: "/api/v1/districts/:district/cities",
      postOfficesByCity:
        "/api/v1/districts/:district/cities/:city/post-offices",
      all: "/api/v1/all",
    },
    coverage: getDatasetMetadata(),
    rateLimit: "60 requests per minute in production",
    author: {
      name: "Toufiq Hasan Kiron",
      website: "https://kiron.dev",
      github: "https://github.com/kiron0",
    },
    credits: [
      "Bangladesh Post Office (Directorate of Posts) — official postal code records",
      "ZipBD open-source contributors",
    ],
    repository: "https://github.com/kiron0/zipbd-api",
    license: "MIT",
  });
});

mountSwagger(app);

app.use((_req: Request, res: Response) => {
  sendResponse(res, {
    statusCode: httpStatus.NOT_FOUND,
    success: false,
    message:
      "Not Found. The resource you are looking for does not exist on this server. Please check the URL or refer to the API documentation at /docs.",
  });
});

app.use(errorHandler);

export { app };
