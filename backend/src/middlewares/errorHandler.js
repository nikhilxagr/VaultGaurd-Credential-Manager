const config = require("../config/env");
const { HttpError } = require("../utils/httpError");

const errorHandler = (err, _req, res, _next) => {
  const isMalformedJson = err?.type === "entity.parse.failed";
  const statusCode = isMalformedJson
    ? 400
    : err instanceof HttpError
      ? err.statusCode
      : 500;

  if (statusCode >= 500) {
    console.error("[SERVER_ERROR]", err);
  }

  const rawMessage = isMalformedJson
    ? "Invalid JSON request body."
    : err.message || "Internal Server Error";

  const message =
    statusCode >= 500 && config.NODE_ENV === "production"
      ? "Internal Server Error"
      : rawMessage;

  res.status(statusCode).json({
    ok: false,
    error: message,
    details: err instanceof HttpError ? err.details : null,
  });
};

module.exports = { errorHandler };
