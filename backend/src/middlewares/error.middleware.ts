import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { UnauthorizedError, BadRequestError } from "@/lib/utils/errors";
import { createLogger } from "@/lib/utils/logger";

const log = createLogger("ErrorHandler");

export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (err instanceof ZodError) {
    return res.status(400).json({ error: err.errors[0].message });
  }

  if (err instanceof UnauthorizedError) {
    return res.status(401).json({ error: err.message });
  }

  if (err instanceof BadRequestError) {
    return res.status(400).json({ error: err.message });
  }

  log.error("Unhandled error:", err);
  return res.status(500).json({ error: "Internal Server Error" });
};
