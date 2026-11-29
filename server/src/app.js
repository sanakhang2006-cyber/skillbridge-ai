import cors from "cors";
import express from "express";
import analyzeRouter from "./routes/analyze.js";
import { AppError } from "./utils/errors.js";

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: "1mb" }));

  // Handle malformed JSON request bodies cleanly
  app.use((err, _req, _res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
      return next(
        new AppError("Malformed JSON in request body.", 400, "INVALID_JSON")
      );
    }
    return next(err);
  });

  app.use("/analyze", analyzeRouter);

  app.use((req, _res, next) => {
    next(
      new AppError(
        `Route not found: ${req.method} ${req.originalUrl}`,
        404,
        "NOT_FOUND"
      )
    );
  });

  // Centralized error handler
  app.use((err, _req, res, _next) => {
    if (err instanceof AppError) {
      return res.status(err.statusCode).json({
        error: {
          code: err.code,
          message: err.message,
          ...(err.details ? { details: err.details } : {}),
        },
      });
    }

    console.error("Unhandled server error:", err?.message || err);
    return res.status(500).json({
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An unexpected internal error occurred.",
      },
    });
  });

  return app;
}
