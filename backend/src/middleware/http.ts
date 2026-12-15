import type { ErrorRequestHandler, NextFunction, Request, RequestHandler, Response } from "express";
import jwt from "jsonwebtoken";
import { z, ZodError } from "zod";
import { config } from "../config.js";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      userId?: number;
    }
  }
}

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export function signToken(userId: number): string {
  return jwt.sign({ sub: String(userId) }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn as jwt.SignOptions["expiresIn"],
  });
}

/** Requires a valid `Authorization: Bearer <jwt>` header. */
export const requireAuth: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return next(new HttpError(401, "Please log in to continue."));
  try {
    const payload = jwt.verify(token, config.jwtSecret) as jwt.JwtPayload;
    const id = Number(payload.sub);
    if (!Number.isInteger(id)) throw new Error("bad subject");
    req.userId = id;
    next();
  } catch {
    next(new HttpError(401, "Your session has expired. Please log in again."));
  }
};

/** Non-null user id for handlers behind requireAuth. */
export function uid(req: Request): number {
  if (req.userId === undefined) throw new HttpError(401, "Not authenticated");
  return req.userId;
}

/** Parse and validate with a zod schema; throws a 400 with field messages. */
export function parse<T extends z.ZodType>(schema: T, data: unknown): z.infer<T> {
  return schema.parse(data);
}

export function intParam(value: unknown, name = "id"): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) throw new HttpError(400, `Invalid ${name}`);
  return n;
}

export const notFound: RequestHandler = (_req, _res, next) => next(new HttpError(404, "Not found"));

export const errorHandler: ErrorRequestHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
) => {
  if (err instanceof ZodError) {
    const fields: Record<string, string> = {};
    for (const issue of err.issues) fields[issue.path.join(".") || "body"] = issue.message;
    const first = err.issues[0];
    res.status(400).json({
      error: first ? `${first.path.join(".") || "Input"}: ${first.message}` : "Invalid input",
      fields,
    });
    return;
  }
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message, details: err.details });
    return;
  }
  const pgCode = (err as { code?: string })?.code;
  if (pgCode === "ECONNREFUSED" || pgCode === "3D000" || pgCode === "28P01") {
    console.error("[db]", (err as Error).message);
    res.status(503).json({ error: "Database unavailable. Check DATABASE_URL and that PostgreSQL is running." });
    return;
  }
  console.error("[error]", err);
  res.status(500).json({ error: "Something went wrong. Please try again." });
};
