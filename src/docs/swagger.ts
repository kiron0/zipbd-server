import type { Application, Request, Response } from "express";
import swaggerJsdoc, { type Options } from "swagger-jsdoc";
import { getDatasetMetadata } from "../app/modules/services/postal.service";

const CSS_URL = "https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui.css";
const JS_BUNDLE_URL =
  "https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui-bundle.js";
const JS_STANDALONE_URL =
  "https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui-standalone-preset.js";

const metadata = getDatasetMetadata();

const swaggerDefinition = {
  openapi: "3.0.0",
  info: {
    title: "ZipBD API",
    version: "1.0.0",
    description:
      "Bangladesh postal codes API. Use these endpoints to query districts, cities and post offices.",
  },
  tags: [
    { name: "Postal", description: "Districts, cities and post offices" },
    { name: "Export", description: "Data download and export" },
  ],
  components: {
    schemas: {
      PostOfficeInfo: {
        title: "PostOfficeInfo",
        description: "Post office name and 4-digit postal code",
        type: "object",
        properties: {
          postOffice: { type: "string", example: "Banani TSO" },
          postalCode: { type: "string", example: "1213" },
        },
        required: ["postOffice", "postalCode"],
      },
      PostalEntry: {
        title: "PostalEntry",
        description: "Represents a single post office entry within a city",
        type: "object",
        properties: {
          city: { type: "string", example: "Gulshan" },
          postOffice: { type: "string", example: "Banani TSO" },
          postalCode: { type: "string", example: "1213" },
        },
        required: ["city", "postOffice", "postalCode"],
        example: {
          city: "Gulshan",
          postOffice: "Banani TSO",
          postalCode: "1213",
        },
      },
      DistrictListResponse: {
        title: "DistrictListResponse",
        description: "Response containing a list of district names",
        allOf: [
          { $ref: "#/components/schemas/ApiResponse" },
          {
            type: "object",
            properties: {
              data: {
                type: "array",
                items: { type: "string" },
                example: ["Dhaka", "Chittagong"],
              },
            },
          },
        ],
      },
      CityListResponse: {
        title: "CityListResponse",
        description: "Response containing a list of city names for a district",
        allOf: [
          { $ref: "#/components/schemas/ApiResponse" },
          {
            type: "object",
            properties: {
              data: {
                type: "array",
                items: { type: "string" },
                example: ["Dhaka Sadar", "Gulshan"],
              },
            },
          },
        ],
      },
      PostOfficeListResponse: {
        title: "PostOfficeListResponse",
        description:
          "Response containing a list of post office entries for a city",
        allOf: [
          { $ref: "#/components/schemas/ApiResponse" },
          {
            type: "object",
            properties: {
              data: {
                type: "array",
                items: { $ref: "#/components/schemas/PostalEntry" },
              },
            },
          },
        ],
      },
      AllDataResponse: {
        title: "AllDataResponse",
        description: "Complete dataset with metadata for all districts",
        allOf: [
          { $ref: "#/components/schemas/ApiResponse" },
          {
            type: "object",
            properties: {
              data: {
                type: "object",
                properties: {
                  postalData: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        district: { type: "string" },
                        cities: {
                          type: "array",
                          items: {
                            type: "object",
                            properties: {
                              city: { type: "string" },
                              postOffices: {
                                type: "array",
                                items: {
                                  $ref: "#/components/schemas/PostOfficeInfo",
                                },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                  metadata: { $ref: "#/components/schemas/Metadata" },
                },
              },
            },
          },
        ],
      },
      DownloadJsonResponse: {
        title: "DownloadJsonResponse",
        description:
          "JSON payload returned when format=json is used for downloads",
        type: "object",
        properties: {
          total: { type: "integer", example: metadata.totalPostOffices },
          timestamp: { type: "string", format: "date-time" },
          data: {
            type: "array",
            items: {
              type: "object",
              properties: {
                district: { type: "string", example: "Dhaka" },
                city: { type: "string", example: "Gulshan" },
                postOffice: { type: "string", example: "Banani TSO" },
                postalCode: { type: "string", example: "1213" },
              },
            },
          },
        },
        required: ["total", "timestamp", "data"],
      },
      ApiResponse: {
        title: "ApiResponse",
        description: "Standard API response wrapper used across endpoints",
        type: "object",
        properties: {
          statusCode: { type: "integer", example: 200 },
          success: { type: "boolean", example: true },
          message: { type: "string", nullable: true },
          data: { nullable: true },
          error: { type: "string", nullable: true },
          suggestions: {
            type: "array",
            items: { type: "string" },
            nullable: true,
            description:
              "Suggested names for district or city when an exact match is not found",
          },
        },
        required: ["statusCode", "success"],
      },
      Metadata: {
        title: "Metadata",
        description:
          "Aggregated statistics about the dataset returned by some endpoints",
        type: "object",
        properties: {
          totalDistricts: { type: "integer", example: metadata.totalDistricts },
          totalCities: { type: "integer", example: metadata.totalCities },
          totalPostOffices: {
            type: "integer",
            example: metadata.totalPostOffices,
          },
        },
        example: metadata,
      },
    },
  },
  paths: {
    "/api/v1/districts": {
      get: {
        tags: ["Postal"],
        summary: "List all districts",
        responses: {
          200: {
            description: "OK",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/DistrictListResponse" },
              },
            },
          },
          429: {
            description: "Too Many Requests",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ApiResponse" },
              },
            },
          },
        },
      },
    },
    "/api/v1/districts/{district}/cities": {
      get: {
        tags: ["Postal"],
        summary: "List cities in a district",
        parameters: [
          {
            name: "district",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
        ],
        responses: {
          200: {
            description: "OK",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CityListResponse" },
              },
            },
          },
          404: {
            description: "District not found (may include suggestions)",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ApiResponse" },
              },
            },
          },
          429: {
            description: "Too Many Requests",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ApiResponse" },
              },
            },
          },
        },
      },
    },
    "/api/v1/districts/{district}/cities/{city}/post-offices": {
      get: {
        tags: ["Postal"],
        summary: "List post offices in a city within a district",
        parameters: [
          {
            name: "district",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
          {
            name: "city",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
        ],
        responses: {
          200: {
            description: "OK",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/PostOfficeListResponse" },
              },
            },
          },
          404: {
            description: "District or city not found (may include suggestions)",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ApiResponse" },
              },
            },
          },
          429: {
            description: "Too Many Requests",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ApiResponse" },
              },
            },
          },
        },
      },
    },
    "/api/v1/all": {
      get: {
        tags: ["Postal"],
        summary: "Get all postal data with metadata",
        responses: {
          200: {
            description: "OK",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/AllDataResponse" },
              },
            },
          },
          429: {
            description: "Too Many Requests",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ApiResponse" },
              },
            },
          },
        },
      },
    },
    "/api/v1/download": {
      get: {
        tags: ["Export"],
        summary: "Download postal data in various formats",
        parameters: [
          {
            name: "format",
            in: "query",
            description: "Output format",
            required: false,
            schema: {
              type: "string",
              enum: ["json", "csv", "xml", "txt"],
              default: "json",
            },
          },
          {
            name: "district",
            in: "query",
            required: false,
            schema: { type: "string" },
          },
          {
            name: "city",
            in: "query",
            description: "Optional city filter (requires district)",
            required: false,
            schema: { type: "string" },
          },
        ],
        responses: {
          200: {
            description: "OK",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/DownloadJsonResponse" },
              },
              "text/csv": { schema: { type: "string" } },
              "application/xml": { schema: { type: "string" } },
              "text/plain": { schema: { type: "string" } },
            },
          },
          400: {
            description: "Invalid query parameters",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ApiResponse" },
              },
            },
          },
          404: {
            description: "District or city not found",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ApiResponse" },
              },
            },
          },
          429: {
            description: "Too Many Requests",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ApiResponse" },
              },
            },
          },
        },
      },
    },
  },
} as const;

const options: Options = { definition: swaggerDefinition, apis: [] };
export const swaggerSpec = swaggerJsdoc(options);

export function mountSwagger(app: Application): void {
  app.get("/docs.json", (_req: Request, res: Response) => {
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.setHeader("Content-Type", "application/json");
    res.send(swaggerSpec);
  });

  app.get("/docs", (_req: Request, res: Response) => {
    const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>ZipBD — API Docs</title>
    <link rel="icon" href="/favicon.ico?v=2" sizes="any" />
    <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png?v=2" />
    <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=2" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Instrument+Sans:wght@400;500;600&display=swap" rel="stylesheet" />
    <link rel="stylesheet" href="${CSS_URL}" />
    <style>
      :root {
        --bg: #f7f4ee;
        --surface: #fdfbf7;
        --raised: #efe9df;
        --text: #1f1b16;
        --text-secondary: #5e554a;
        --postal: #0f6b4a;
        --border: rgba(31, 27, 22, 0.1);
      }
      body {
        margin: 0;
        background: var(--bg);
        color: var(--text);
        font-family: "Instrument Sans", ui-sans-serif, system-ui, sans-serif;
      }
      .zipbd-bar {
        position: sticky;
        top: 0;
        z-index: 30;
        background: rgba(247, 244, 238, 0.94);
        backdrop-filter: blur(8px);
        border-bottom: 1px solid var(--border);
      }
      .zipbd-bar-inner {
        max-width: 1460px;
        margin: 0 auto;
        padding: 0 24px;
        height: 56px;
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      .zipbd-brand {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        color: var(--text);
        text-decoration: none;
        font-size: 16px;
        font-weight: 600;
        letter-spacing: -0.01em;
      }
      .zipbd-brand-icon { width: 24px; height: 24px; display: block; flex-shrink: 0; }
      .zipbd-nav {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .zipbd-nav a {
        display: inline-flex;
        align-items: center;
        height: 32px;
        padding: 0 12px;
        border-radius: 6px;
        color: var(--text-secondary);
        text-decoration: none;
        font-size: 14px;
        transition: color 150ms cubic-bezier(0.22, 1, 0.36, 1), background-color 150ms cubic-bezier(0.22, 1, 0.36, 1);
      }
      .zipbd-nav a:hover {
        color: var(--text);
        background: var(--raised);
      }
      .topbar { display: none; }
      .swagger-ui { font-family: "Instrument Sans", ui-sans-serif, system-ui, sans-serif; color: var(--text); }
      .swagger-ui .wrapper { padding: 0 24px; }
      .swagger-ui .info { margin: 32px 0 24px; }
      .swagger-ui .info .title { font-family: "Instrument Sans", sans-serif; font-weight: 500; color: var(--text); }
      .swagger-ui .info .title small { background: var(--postal); border-radius: 6px; font-family: "IBM Plex Mono", monospace; }
      .swagger-ui .opblock-tag { font-family: "Instrument Sans", sans-serif; font-weight: 500; font-size: 1.05rem; border-bottom-color: var(--border); }
      .swagger-ui .opblock.opblock-get { background: var(--surface); border-color: var(--border); border-radius: 10px; box-shadow: 0 1px 2px rgba(31, 27, 22, 0.04); }
      .swagger-ui .opblock.opblock-get .opblock-summary-method { background: var(--postal); border-radius: 6px; font-family: "IBM Plex Mono", monospace; font-weight: 500; }
      .swagger-ui .opblock.opblock-get .opblock-summary { border-color: var(--border); }
      .swagger-ui .opblock .opblock-summary-path { font-family: "IBM Plex Mono", monospace; font-size: 13px; color: var(--text); }
      .swagger-ui .btn { border-radius: 6px; box-shadow: none; }
      .swagger-ui .btn.execute { background: var(--postal); border-color: var(--postal); }
      .swagger-ui section.models, .swagger-ui .models { display: none !important; }
      .swagger-ui .info a.link, .swagger-ui .info .base-url, .swagger-ui .info .url { display: none !important; }
    </style>
  </head>
  <body>
    <header class="zipbd-bar">
      <div class="zipbd-bar-inner">
        <a href="/" class="zipbd-brand">
          <img src="/icon.png?v=2" alt="ZipBD" width="24" height="24" class="zipbd-brand-icon" />
          <span>ZipBD</span>
        </a>
        <nav class="zipbd-nav" aria-label="Documentation navigation">
          <a href="/">Overview</a>
          <a href="/download">Download</a>
          <a href="/docs.json">OpenAPI JSON</a>
        </nav>
      </div>
    </header>
    <div id="swagger-ui"></div>
    <script src="${JS_BUNDLE_URL}"></script>
    <script src="${JS_STANDALONE_URL}"></script>
    <script>
      window.ui = SwaggerUIBundle({
        url: '/docs.json',
        dom_id: '#swagger-ui',
        deepLinking: true,
        docExpansion: 'list',
        defaultModelsExpandDepth: -1,
        defaultModelExpandDepth: 0,
        displayRequestDuration: true,
        validatorUrl: null,
        presets: [SwaggerUIBundle.presets.apis, SwaggerUIStandalonePreset],
        layout: 'StandaloneLayout'
      });
    </script>
  </body>
</html>`;
    res.type("text/html").send(html);
  });
}
