import { rateLimit } from "express-rate-limit";
import httpStatus from "http-status";
import config from "../config";
import { sendResponse } from "./response";

const DEFAULT_TIME_LIMIT_IN_MINUTES = 1;
const DEFAULT_MAX_REQUESTS = 60;

export const rateLimiter = (
  timeLimitInMinutes = DEFAULT_TIME_LIMIT_IN_MINUTES,
  maxRequests = DEFAULT_MAX_REQUESTS,
) => {
  const unit = timeLimitInMinutes === 1 ? "minute" : "minutes";

  return rateLimit({
    windowMs: timeLimitInMinutes * 60 * 1000,
    limit: maxRequests,
    skip: () => config.env !== "production",
    handler: (_req, res) => {
      sendResponse(res, {
        statusCode: httpStatus.TOO_MANY_REQUESTS,
        success: false,
        message: `Hi there! You have exceeded the request limit. Please try again in ${timeLimitInMinutes} ${unit}. Thank you for using our service!`,
      });
    },
    standardHeaders: "draft-8",
    legacyHeaders: false,
  });
};
