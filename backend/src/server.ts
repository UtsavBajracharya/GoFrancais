import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { config } from "./config.js";
import { pool } from "./db/pool.js";
import { errorHandler, notFound } from "./middleware/http.js";
import { accountRouter } from "./routes/account.js";
import { contentRouter } from "./routes/content.js";
import { learnerRouter, metaHandler } from "./routes/learner.js";
import { practiceRouter } from "./routes/practice.js";

const app = express();

app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({ origin: config.corsOrigin, credentials: false }));
app.use(express.json({ limit: "200kb" }));
app.use(morgan(config.nodeEnv === "production" ? "combined" : "dev"));

app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true, db: "up" });
  } catch {
    res.status(503).json({ ok: false, db: "down" });
  }
});

// Public routes first; the routers below apply requireAuth to everything they receive.
app.get("/api/meta", metaHandler);
app.use("/api", accountRouter);
app.use("/api", contentRouter);
app.use("/api", practiceRouter);
app.use("/api", learnerRouter);

app.use(notFound);
app.use(errorHandler);

const server = app.listen(config.port, () => {
  console.log(`GoFrançais API listening on http://localhost:${config.port}`);
});

function shutdown() {
  server.close(() => {
    pool.end().finally(() => process.exit(0));
  });
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
