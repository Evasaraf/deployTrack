export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const notFound = (req, res, next) =>
  next(new ApiError(404, `Route not found: ${req.originalUrl}`));

export const errorHandler = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message || "Server error";

  if (err.name === "ZodError") {
    status = 400;
    message = err.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join(", ");
  } else if (err.code === 11000) {
    status = 409;
    message = "Duplicate value: that record already exists";
  } else if (err.name === "CastError") {
    status = 400;
    message = "Invalid ID";
  } else if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    status = 401;
    message = "Invalid or expired token";
  }

  if (status === 500) console.error(err);
  res.status(status).json({ success: false, message });
};