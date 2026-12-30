const crypto = require("crypto");

const { ApiError } = require("./errorHandler");

function tokensMatch(provided, expected) {
  const providedBuffer = Buffer.from(provided);
  const expectedBuffer = Buffer.from(expected);

  return (
    providedBuffer.length === expectedBuffer.length &&
    crypto.timingSafeEqual(providedBuffer, expectedBuffer)
  );
}

/**
 * Optional single-user authentication.
 * Keep AUTH_ENABLED=false for localhost-only use. Enable it before exposing
 * the API over a network, then send Authorization: Bearer <AUTH_TOKEN>.
 */
function authenticate(req, res, next) {
  if (process.env.AUTH_ENABLED !== "true") return next();

  const configuredToken = process.env.AUTH_TOKEN;

  if (!configuredToken) {
    return next(new ApiError(500, "Authentication is enabled but AUTH_TOKEN is not configured."));
  }

  const authorizationHeader = req.get("Authorization") || "";
  const bearerToken = authorizationHeader.startsWith("Bearer ")
    ? authorizationHeader.slice("Bearer ".length).trim()
    : "";
  const providedToken = bearerToken || (req.get("x-api-key") || "").trim();

  if (!providedToken || !tokensMatch(providedToken, configuredToken)) {
    return next(new ApiError(401, "Unauthorized."));
  }

  next();
}

module.exports = authenticate;
