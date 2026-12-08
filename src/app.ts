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

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "../views"));
app.use(
  express.static(path.join(__dirname, "../public"), {
    maxAge: config.env === "production" ? "7d" : 0,
  }),
);

app.locals.enableAnalytics = config.env === "production";

app.use("/api/v1", postalRoutes);

app.get("/", (_req: Request, res: Response) => {
  res.render("index", { stats: getDatasetMetadata() });
});

app.get("/download", (_req: Request, res: Response) => {
  res.render("download", { stats: getDatasetMetadata() });
});

mountSwagger(app);

app.use((_req: Request, res: Response) => {
  sendResponse(res, {
    statusCode: httpStatus.NOT_FOUND,
    success: false,
    message:
      "Not Found. The resource you are looking for does not exist on this server. Please check the URL or refer to the API documentation.",
  });
});

app.use(errorHandler);

export { app };
