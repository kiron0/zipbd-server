import type { Response } from "express";

interface IApiResponse<T> {
  statusCode: number;
  success: boolean;
  message?: string | null;
  data?: T | null;
  error?: string | null;
  suggestions?: string[] | null;
}

export const sendResponse = <T>(res: Response, data: IApiResponse<T>): void => {
  const responseData: IApiResponse<T> = {
    statusCode: data.statusCode,
    success: data.success,
    message: data.message ?? null,
    ...(data.data !== undefined ? { data: data.data } : {}),
    ...(data.error !== undefined ? { error: data.error } : {}),
    ...(data.suggestions !== undefined
      ? { suggestions: data.suggestions }
      : {}),
  };

  res.status(data.statusCode).json(responseData);
};
