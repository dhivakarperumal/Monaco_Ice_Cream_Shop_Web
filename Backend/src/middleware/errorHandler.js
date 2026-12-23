export function errorHandler(error, _req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  const statusCode = Number.isInteger(error.statusCode)
    ? error.statusCode
    : Number.isInteger(error.status)
      ? error.status
      : 500;

  if (statusCode >= 500) {
    console.error("API error:", error);
  }

  res.status(statusCode).json({
    message: statusCode >= 500 ? "Internal server error." : error.message,
  });
}
