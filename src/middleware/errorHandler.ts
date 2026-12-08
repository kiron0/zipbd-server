import { NextFunction, Request, Response } from "express";
import config from "../config";
import { sendResponse } from "../utils";

export class AppError extends Error {
  public readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
    this.name = "AppError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export interface CustomError extends Error {
  statusCode?: number;
}

export const errorHandler = (
  error: CustomError,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (res.headersSent) {
    return next(error);
  }

  const statusCode =
    error.statusCode && error.statusCode >= 400 && error.statusCode < 600
      ? error.statusCode
      : 500;
  const isServerError = statusCode >= 500;
  const message =
    isServerError && config.env === "production"
      ? "Internal server error"
      : error.message || "Internal server error";

  console.error("Error:", {
    statusCode,
    message: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
    timestamp: new Date().toISOString(),
  });

  sendResponse(res, {
    statusCode,
    success: false,
    message,
    error: config.env === "development" ? error.stack : undefined,
  });
};
