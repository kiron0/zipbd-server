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
    <meta name="theme-color" content="#0f6b4a" />
    <link rel="icon" href="/favicon.ico?v=3" sizes="any" />
    <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png?v=3" />
    <link rel="icon" type="image/png" sizes="512x512" href="/icon.png?v=3" />
    <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=3" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Instrument+Sans:wght@400;500;600&display=swap" rel="stylesheet" />
    <link rel="stylesheet" href="${CSS_URL}" />
    <style>
      :root {
        --bg: #f7f4ee;
        --surface: #fdfbf7;
        --raised: #efe9df;
        --code-bg: #23201c;
        --code-text: #efe9de;
        --text: #1f1b16;
        --text-secondary: #5e554a;
        --text-muted: #7b7266;
        --postal: #0f6b4a;
        --postal-fg: #fdfbf7;
        --postal-soft: rgba(15, 107, 74, 0.09);
        --postal-border: rgba(15, 107, 74, 0.28);
        --border: rgba(31, 27, 22, 0.1);
        --border-strong: rgba(31, 27, 22, 0.16);
        --shadow-sm: 0 1px 2px rgba(31, 27, 22, 0.05);
        --ease: cubic-bezier(0.22, 1, 0.36, 1);
      }

      @media (prefers-color-scheme: dark) {
        :root {
          --bg: #161513;
          --surface: #1c1a18;
          --raised: #262421;
          --code-bg: #12110f;
          --code-text: #efe9de;
          --text: #efe9de;
          --text-secondary: #aaa398;
          --text-muted: #8a847a;
          --postal: #38b282;
          --postal-fg: #0f1a15;
          --postal-soft: rgba(56, 178, 130, 0.12);
          --postal-border: rgba(56, 178, 130, 0.3);
          --border: rgba(239, 233, 222, 0.09);
          --border-strong: rgba(239, 233, 222, 0.16);
          --shadow-sm: none;
        }
      }

      *,
      *::before,
      *::after {
        box-sizing: border-box;
      }

      body {
        margin: 0;
        overflow-x: clip;
        background: var(--bg);
        color: var(--text);
        font-family: "Instrument Sans", ui-sans-serif, system-ui, -apple-system, sans-serif;
        font-size: 15px;
        line-height: 1.5;
        -webkit-font-smoothing: antialiased;
      }

      .zipbd-bar {
        position: sticky;
        top: 0;
        z-index: 30;
        background: color-mix(in srgb, var(--bg) 92%, transparent);
        backdrop-filter: blur(8px);
        border-bottom: 1px solid var(--border);
      }

      .zipbd-bar-inner {
        max-width: 1120px;
        margin: 0 auto;
        padding: 0 24px;
        height: 56px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
      }

      .zipbd-brand {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        flex-shrink: 0;
        white-space: nowrap;
        color: var(--text);
        text-decoration: none;
        font-size: 16px;
        font-weight: 600;
        letter-spacing: -0.01em;
      }

      .zipbd-brand-icon {
        width: 24px;
        height: 24px;
        display: block;
        flex-shrink: 0;
      }

      .zipbd-nav {
        display: flex;
        align-items: center;
        gap: 4px;
        flex-shrink: 0;
      }

      .zipbd-nav a {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        height: 32px;
        padding: 0 12px;
        border-radius: 6px;
        white-space: nowrap;
        flex-shrink: 0;
        color: var(--text-secondary);
        text-decoration: none;
        font-size: 14px;
        font-weight: 400;
        transition: color 150ms var(--ease), background-color 150ms var(--ease),
          transform 150ms var(--ease);
      }

      .zipbd-nav a:hover {
        color: var(--text);
        background: var(--raised);
      }

      .zipbd-nav a:active {
        transform: scale(0.98);
      }

      .zipbd-nav a:focus-visible,
      .zipbd-brand:focus-visible {
        outline: 2px solid var(--postal);
        outline-offset: 2px;
      }

      .zipbd-nav a.zipbd-nav-cta {
        background: var(--postal);
        color: var(--postal-fg);
        font-size: 13px;
        font-weight: 500;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12);
      }

      .zipbd-nav a.zipbd-nav-cta:hover {
        background: var(--postal);
        color: var(--postal-fg);
        opacity: 0.92;
      }

      /* Hide Swagger standalone topbar & models panel */
      .topbar,
      .swagger-ui section.models,
      .swagger-ui .models,
      .swagger-ui .info a.link,
      .swagger-ui .info .base-url,
      .swagger-ui .info .url {
        display: none !important;
      }

      /* Theme sync for Swagger UI */
      .swagger-ui {
        font-family: "Instrument Sans", ui-sans-serif, system-ui, sans-serif;
        color: var(--text);
        padding-bottom: 48px;
      }

      .swagger-ui .wrapper {
        max-width: 1120px;
        margin: 0 auto;
        padding: 0 24px;
      }

      .swagger-ui .info {
        margin: 40px 0 24px;
      }

      .swagger-ui .info .title {
        font-family: "Instrument Sans", ui-sans-serif, system-ui, sans-serif;
        font-size: clamp(28px, 4vw, 40px);
        font-weight: 500;
        letter-spacing: -0.02em;
        color: var(--text);
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px;
      }

      .swagger-ui .info .title small {
        background: var(--postal-soft);
        border: 1px solid var(--postal-border);
        border-radius: 6px;
        color: var(--postal);
        font-family: "IBM Plex Mono", ui-monospace, monospace;
        font-size: 11px;
        font-weight: 500;
        padding: 3px 8px;
        top: 0;
        margin: 0;
        vertical-align: middle;
      }

      .swagger-ui .info .title small pre {
        color: var(--postal);
        font-family: inherit;
        margin: 0;
      }

      .swagger-ui .info p,
      .swagger-ui .info li,
      .swagger-ui .info table {
        font-family: "Instrument Sans", ui-sans-serif, system-ui, sans-serif;
        color: var(--text-secondary);
        font-size: 15px;
        line-height: 1.55;
      }

      .swagger-ui .opblock-tag-section {
        margin-bottom: 12px;
      }

      .swagger-ui .opblock-tag {
        font-family: "Instrument Sans", ui-sans-serif, system-ui, sans-serif;
        font-weight: 500;
        font-size: 18px;
        letter-spacing: -0.01em;
        color: var(--text);
        border-bottom: 1px solid var(--border);
        padding: 12px 0;
        margin: 0 0 12px;
      }

      .swagger-ui .opblock-tag:hover {
        background: transparent;
      }

      .swagger-ui .opblock-tag small {
        font-family: "Instrument Sans", ui-sans-serif, system-ui, sans-serif;
        color: var(--text-muted);
        font-size: 13px;
        font-weight: 400;
        padding: 0 8px;
      }

      .swagger-ui .opblock-tag svg,
      .swagger-ui .opblock-summary svg,
      .swagger-ui .expand-operation svg,
      .swagger-ui .opblock-control-arrow svg {
        fill: var(--text-muted);
      }

      .swagger-ui .opblock.opblock-get {
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 12px;
        box-shadow: var(--shadow-sm);
        margin: 0 0 12px;
        overflow: hidden;
      }

      .swagger-ui .opblock.opblock-get .opblock-summary {
        border-color: transparent;
        padding: 10px 14px;
      }

      .swagger-ui .opblock.opblock-get.is-open .opblock-summary {
        border-bottom: 1px solid var(--border);
      }

      .swagger-ui .opblock .opblock-summary-control {
        align-items: center;
        gap: 8px;
        min-width: 0;
      }

      .swagger-ui .opblock.opblock-get .opblock-summary-method {
        background: var(--postal);
        color: var(--postal-fg);
        border-radius: 6px;
        font-family: "IBM Plex Mono", ui-monospace, monospace;
        font-size: 12px;
        font-weight: 500;
        min-width: 56px;
        padding: 5px 10px;
        text-align: center;
        text-shadow: none;
        flex-shrink: 0;
      }

      .swagger-ui .opblock .opblock-summary-path {
        font-family: "IBM Plex Mono", ui-monospace, monospace;
        font-size: 13px;
        font-weight: 500;
        color: var(--text);
        padding: 0 4px;
        min-width: 0;
        max-width: 100%;
        overflow-wrap: anywhere;
      }

      .swagger-ui .opblock .opblock-summary-path a,
      .swagger-ui .opblock .opblock-summary-path span {
        color: var(--text);
      }

      .swagger-ui .opblock .opblock-summary-description {
        font-family: "Instrument Sans", ui-sans-serif, system-ui, sans-serif;
        color: var(--text-secondary);
        font-size: 13px;
        padding: 0 8px;
      }

      .swagger-ui .opblock-body {
        background: var(--surface);
      }

      .swagger-ui .opblock .opblock-section-header {
        background: color-mix(in srgb, var(--raised) 65%, transparent);
        border-bottom: 1px solid var(--border);
        border-top: 1px solid var(--border);
        box-shadow: none;
        padding: 10px 16px;
      }

      .swagger-ui .opblock .opblock-section-header h4,
      .swagger-ui .opblock .opblock-section-header label,
      .swagger-ui .tab li,
      .swagger-ui .response-col_status,
      .swagger-ui .response-col_description,
      .swagger-ui .parameter__name,
      .swagger-ui .parameter__type,
      .swagger-ui .parameter__in,
      .swagger-ui .prop-format,
      .swagger-ui table thead tr th,
      .swagger-ui table thead tr td {
        font-family: "Instrument Sans", ui-sans-serif, system-ui, sans-serif;
        color: var(--text);
      }

      .swagger-ui .parameter__type,
      .swagger-ui .parameter__in,
      .swagger-ui .response-col_links,
      .swagger-ui .responses-inner h4,
      .swagger-ui .responses-inner h5,
      .swagger-ui .opblock-description-wrapper p,
      .swagger-ui .opblock-external-docs-wrapper p,
      .swagger-ui .opblock-title_normal p {
        color: var(--text-secondary);
      }

      .swagger-ui .parameter__name.required::after {
        color: var(--postal);
      }

      .swagger-ui table thead tr th,
      .swagger-ui table thead tr td {
        border-bottom-color: var(--border);
      }

      .swagger-ui .table-container {
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        padding: 12px 16px;
      }

      .swagger-ui input[type="text"],
      .swagger-ui input[type="search"],
      .swagger-ui input[type="password"],
      .swagger-ui input[type="email"],
      .swagger-ui textarea,
      .swagger-ui select {
        background: var(--bg);
        color: var(--text);
        border: 1px solid var(--border-strong);
        border-radius: 6px;
        font-family: "IBM Plex Mono", ui-monospace, monospace;
        font-size: 13px;
        box-shadow: none;
      }

      .swagger-ui input:focus,
      .swagger-ui textarea:focus,
      .swagger-ui select:focus {
        outline: 2px solid var(--postal);
        outline-offset: 1px;
        border-color: var(--postal);
      }

      .swagger-ui .btn {
        font-family: "Instrument Sans", ui-sans-serif, system-ui, sans-serif;
        border-radius: 6px;
        border-color: var(--border-strong);
        color: var(--text);
        background: var(--surface);
        box-shadow: none;
        font-weight: 500;
        transition: color 150ms var(--ease), background-color 150ms var(--ease),
          border-color 150ms var(--ease), opacity 150ms var(--ease);
      }

      .swagger-ui .btn:hover {
        background: var(--raised);
        box-shadow: none;
      }

      .swagger-ui .btn.execute {
        background: var(--postal);
        border-color: var(--postal);
        color: var(--postal-fg);
      }

      .swagger-ui .btn.execute:hover {
        background: var(--postal);
        color: var(--postal-fg);
        opacity: 0.92;
      }

      .swagger-ui .btn.cancel {
        color: #c43628;
        border-color: rgba(196, 54, 40, 0.35);
      }

      .swagger-ui .highlight-code pre,
      .swagger-ui .microlight,
      .swagger-ui pre.curl {
        background: var(--code-bg) !important;
        color: var(--code-text) !important;
        border: 1px solid var(--border);
        border-radius: 8px;
        font-family: "IBM Plex Mono", ui-monospace, monospace !important;
        font-size: 12px;
        line-height: 1.55;
      }

      .swagger-ui .copy-to-clipboard {
        background: var(--raised);
        border: 1px solid var(--border);
        border-radius: 6px;
      }

      .swagger-ui .model,
      .swagger-ui .model-box,
      .swagger-ui .responses-wrapper,
      .swagger-ui .live-responses-table {
        background: transparent;
        color: var(--text);
      }

      .swagger-ui .model-box {
        background: color-mix(in srgb, var(--raised) 50%, transparent);
        border: 1px solid var(--border);
        border-radius: 8px;
      }

      .swagger-ui .model-title,
      .swagger-ui .prop-name,
      .swagger-ui .prop-type,
      .swagger-ui .model-toggle::after {
        color: var(--text);
      }

      .swagger-ui .prop-type {
        color: var(--postal);
      }

      .swagger-ui .response-control-media-type__accept-message {
        color: var(--postal);
      }

      .swagger-ui .scheme-container {
        background: var(--surface);
        border-bottom: 1px solid var(--border);
        box-shadow: none;
        padding: 16px 0;
      }

      .swagger-ui .loading-container .loading::after {
        color: var(--text-secondary);
      }

      .swagger-ui .response-col_status,
      .swagger-ui .response-undocumented {
        font-family: "IBM Plex Mono", ui-monospace, monospace;
        font-size: 13px;
      }

      .swagger-ui .markdown p,
      .swagger-ui .markdown code,
      .swagger-ui .renderedMarkdown p,
      .swagger-ui .renderedMarkdown code {
        color: var(--text-secondary);
      }

      .swagger-ui .markdown code,
      .swagger-ui .renderedMarkdown code {
        background: var(--raised);
        border-radius: 4px;
        font-family: "IBM Plex Mono", ui-monospace, monospace;
        color: var(--text);
      }

      @media (prefers-color-scheme: dark) {
        .swagger-ui .btn.cancel {
          color: #f07668;
          border-color: rgba(240, 118, 104, 0.35);
        }
        .swagger-ui .opblock-summary-view-schema svg,
        .swagger-ui .view-line-link svg,
        .swagger-ui .copy-to-clipboard button {
          filter: invert(0.85);
        }
        .swagger-ui .loading-container .loading::before {
          border-color: var(--border-strong);
          border-top-color: var(--postal);
        }
      }

      /* Mobile responsiveness */
      @media (max-width: 640px) {
        .zipbd-bar-inner {
          padding: 0 16px;
          gap: 10px;
        }
        .zipbd-brand {
          gap: 8px;
          font-size: 15px;
        }
        .zipbd-nav {
          gap: 2px;
        }
        .zipbd-nav a {
          padding: 0 9px;
          font-size: 13px;
        }
        .zipbd-nav a.zipbd-nav-cta {
          padding: 0 10px;
          font-size: 12px;
        }
        .swagger-ui .wrapper {
          padding: 0 16px;
        }
        .swagger-ui .info {
          margin: 24px 0 16px;
        }
        .swagger-ui .opblock.opblock-get .opblock-summary {
          padding: 10px 12px;
        }
        .swagger-ui .opblock .opblock-summary-control {
          flex-wrap: wrap;
          align-items: center;
          gap: 6px 8px;
        }
        .swagger-ui .opblock.opblock-get .opblock-summary-method {
          min-width: 48px;
          padding: 4px 8px;
          font-size: 11px;
        }
        .swagger-ui .opblock .opblock-summary-path {
          flex: 1 1 calc(100% - 64px);
          font-size: 11.5px;
          line-height: 1.45;
          padding: 0;
        }
        .swagger-ui .opblock .opblock-summary-description {
          flex: 1 1 100%;
          padding: 2px 0 0;
          font-size: 12px;
        }
        .swagger-ui .opblock .opblock-section-header {
          flex-wrap: wrap;
          gap: 8px;
          padding: 10px 12px;
        }
        .swagger-ui .table-container {
          padding: 10px 12px;
        }
        .swagger-ui .execute-wrapper {
          padding: 12px;
        }
        .swagger-ui .execute-wrapper .btn,
        .swagger-ui .btn-group .btn {
          width: 100%;
        }
        .swagger-ui .btn-group {
          flex-direction: column;
          gap: 8px;
          padding: 12px;
        }
        .swagger-ui .response-col_description__inner {
          overflow-x: auto;
        }
        .swagger-ui .responses-inner {
          padding: 12px;
        }
      }

      @media (max-width: 420px) {
        .hide-xs {
          display: none;
        }
        .zipbd-nav a {
          padding: 0 8px;
          font-size: 12px;
        }
      }
    </style>
  </head>
  <body>
    <header class="zipbd-bar">
      <div class="zipbd-bar-inner">
        <a href="/" class="zipbd-brand">
          <img src="/icon.png?v=3" alt="ZipBD" width="24" height="24" class="zipbd-brand-icon" />
          <span>ZipBD</span>
        </a>
        <nav class="zipbd-nav" aria-label="Documentation navigation">
          <a href="/">Home</a>
          <a href="/download">Download</a>
          <a href="/docs.json" class="zipbd-nav-cta"><span class="hide-xs">OpenAPI&nbsp;</span>JSON</a>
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
