export function errorHandler(error, _req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (error.name === "MulterError") {
    const message = error.code === "LIMIT_FILE_SIZE"
      ? "Each uploaded image must be 5 MB or smaller."
      : "The uploaded image does not meet the upload limits.";
    return res.status(400).json({ message });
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
