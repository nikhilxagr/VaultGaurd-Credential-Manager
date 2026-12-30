const rateLimit = require("express-rate-limit");
const config = require("../config/env");

const createRateLimiter = ({ windowMs, max, message }) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({
        ok: false,
        error: message,
        details: null,
      });
    },
  });

const apiRateLimiter = createRateLimiter({
  windowMs: config.RATE_LIMIT_WINDOW_MS,
  max: config.RATE_LIMIT_MAX_REQUESTS,
  message: "Too many requests. Please try again later.",
});

const authRateLimiter = createRateLimiter({
  windowMs: config.AUTH_RATE_LIMIT_WINDOW_MS,
  max: config.AUTH_RATE_LIMIT_MAX_REQUESTS,
  message: "Too many authentication attempts. Please try again later.",
});

module.exports = {
  apiRateLimiter,
  authRateLimiter,
};
