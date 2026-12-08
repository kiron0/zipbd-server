import { Router } from "express";
import { rateLimiter } from "../../utils/rate-limiter";
import {
  downloadData,
  getAllData,
  getAllDistricts,
  getCitiesByDistrict,
  getPostOfficesByDistrict,
} from "../modules/controllers/postal.controller";

const router = Router();

router.use(rateLimiter());

router.use((_req, res, next) => {
  const startTime = process.hrtime.bigint();
  res.setHeader("X-API-Version", "1.0");

  const originalWriteHead = res.writeHead.bind(res);
  res.writeHead = ((...args: Parameters<typeof res.writeHead>) => {
    if (!res.headersSent) {
      const elapsedMs = Number(process.hrtime.bigint() - startTime) / 1e6;
      res.setHeader("X-Response-Time", `${elapsedMs.toFixed(2)}ms`);
    }
    return originalWriteHead(...args);
  }) as typeof res.writeHead;

  next();
});

router.get("/districts", getAllDistricts);
router.get("/districts/:district/cities", getCitiesByDistrict);
router.get(
  "/districts/:district/cities/:city/post-offices",
  getPostOfficesByDistrict,
);

router.get("/download", downloadData);

router.get("/all", getAllData);

export { router as postalRoutes };
