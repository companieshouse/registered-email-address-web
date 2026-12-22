import "reflect-metadata";
import express, { NextFunction, Request, Response } from "express";
import nunjucks from "nunjucks";
import path from "path";
import { logger } from "./utils/common/logger";
import router_dispatch from "./router_dispatch";
import cookieParser from "cookie-parser";
import { pageNotFound, serverErrorHandler } from "./utils/error/error";
import { createEnsureSessionCookieSetMiddleware, createSessionMiddleware } from "./middleware/session_middleware";
import { SessionStore } from "@companieshouse/node-session-handler";
import Redis from "ioredis";

import {
    CACHE_SERVER,
    APPLICATION_NAME,
    CDN_URL_CSS,
    CDN_URL_JS,
    CDN_HOST,
    CHS_URL,
    HOME_URL,
    PIWIK_URL,
    PIWIK_SITE_ID,
} from "./config";
import { createCsrfProtectionMiddleware, csrfErrorHandler } from "./middleware/csrf_middleware";

const app = express();

const redis = new Redis(CACHE_SERVER);
const sessionStore = new SessionStore(redis);

const sessionMiddleware = createSessionMiddleware(sessionStore);
const ensureSessionCookiePresentMiddleware = createEnsureSessionCookieSetMiddleware();
const csrfProtectionMiddleware = createCsrfProtectionMiddleware(sessionStore);

app.set("views", [
    path.join(__dirname, "/views"),
    path.join(__dirname, "/node_modules/govuk-frontend"),
    path.join(__dirname, "../node_modules/govuk-frontend"),
    path.join(__dirname, "/node_modules/@companieshouse/"),
    path.join(__dirname, "../node_modules/@companieshouse/"),
]);

const nunjucksLoaderOpts = {
    watch: process.env.NUNJUCKS_LOADER_WATCH !== "false",
    noCache: process.env.NUNJUCKS_LOADER_NO_CACHE !== "true",
};

const njk = new nunjucks.Environment(new nunjucks.FileSystemLoader(app.get("views"), nunjucksLoaderOpts));

njk.express(app);
app.set("view engine", "njk");

// Serve static files
app.use(express.static(path.join(__dirname, "/../assets/public")));

njk.addGlobal("cdnUrlCss", CDN_URL_CSS);
njk.addGlobal("cdnUrlJs", CDN_URL_JS);
njk.addGlobal("cdnHost", CDN_HOST);
njk.addGlobal("chsUrl", CHS_URL);

njk.addGlobal("PIWIK_URL", PIWIK_URL);
njk.addGlobal("PIWIK_SITE_ID", PIWIK_SITE_ID);
njk.addGlobal("SERVICE_NAME", APPLICATION_NAME);

// If app is behind a front-facing proxy, and to use the X-Forwarded-* headers to determine the connection and the IP address of the client
app.enable("trust proxy");

// parse body into req.body
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
// Express 5 leaves req.body undefined when there is no body; Express 4 set it to {}
app.use(function normaliseRequestBody(req: Request, res: Response, next: NextFunction) {
    req.body ??= {};
    next();
});

// Unhandled exceptions
process.on("uncaughtException", (err: any) => {
    logger.error(`${err.name} - uncaughtException: ${err.message} - ${err.stack}`);
    process.exit(1);
});

// Unhandled promise rejections
process.on("unhandledRejection", (err: any) => {
    logger.error(`${err.name} - unhandledRejection: ${err.message} - ${err.stack}`);
    process.exit(1);
});

// Apply middleware
app.use(cookieParser());

app.use(sessionMiddleware);

// Scope to the application routes rather than all routes to not put on
// healthcheck route since could cause application to become unhealthy
app.use(HOME_URL, ensureSessionCookiePresentMiddleware);

app.use(csrfProtectionMiddleware);

// Channel all requests through router dispatch
router_dispatch(app);

app.use(csrfErrorHandler);

app.use(pageNotFound);

// Unhandled errors, including rejected promises from async route handlers
app.use(serverErrorHandler);

export default app;
