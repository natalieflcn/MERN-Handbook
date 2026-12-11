import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env.ts";
import { apiLimiter } from "./config/rateLimit.ts";
import * as errorController from "./controllers/errorController.ts";
import { identifyUser } from "./middleware/auth.ts";
import { healthRouter } from "./routes/healthRoutes.ts";
import adminRouter from "./routes/adminRoutes.ts";
import authRouter from "./routes/authRoutes.ts";
import meRouter from "./routes/meRoutes.ts";
import subjectRouter from "./routes/subjectRoutes.ts";

// The Express app: its middleware and routes. server.ts starts it. Keeping
// the two apart lets tests use the app without opening a port.
export const app = express();

// ---- Middleware (runs in this order on every request) -----------------

// Adds security headers to every response.
app.use(helmet());

// Keeps password reset tokens out of the logs.
morgan.token("url", (req: express.Request) =>
  req.originalUrl.replace(/(\/password-reset\/)[^/?]+/, "$1[hidden]"),
);

// Logs each request: colored and short in development, detailed in production.
app.use(morgan(env.isProduction ? "combined" : "dev"));

// Lets the frontend, on another origin, call the API. `credentials` allows
// cookies, which the login will need.
app.use(cors({ origin: env.clientOrigin, credentials: true }));

// After cors, so the frontend can read a "too many requests" error.
app.use("/api", apiLimiter);

// Turns a JSON request body into req.body, and cookies into req.cookies.
app.use(express.json());
app.use(cookieParser());

// Works out who is logged in, from their cookie.
app.use(identifyUser);

// ---- Routes -----------------------------------------------------------

app.use("/api/v1/health", healthRouter);
app.use("/api/v1/subjects", subjectRouter);
app.use("/api/v1/me", meRouter);
app.use("/api/v1/admin", adminRouter);
app.use("/api/v1", authRouter);

// ---- Errors (last, so they catch everything above) --------------------

app.use(errorController.handleNotFound);
app.use(errorController.handleError);
