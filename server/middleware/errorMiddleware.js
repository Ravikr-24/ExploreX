
const errorMiddleware = (err, req, res, next) => {
  console.error("Server Error:", err);

  // Multer file upload errors
  if (err.name === "MulterError") {

    // File size exceeds 5 MB
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({
        message: "File size must not exceed 5 MB",
      });
    }

    // More than 5 images uploaded
    if (err.code === "LIMIT_UNEXPECTED_FILE") {
      return res.status(400).json({
        message: "You can upload a maximum of 5 images",
      });
    }

    return res.status(400).json({
      message: "Invalid file upload",
    });
  }


  // Invalid image file type
  if (
    err.message === "Only image files are allowed" ||
    err.message === "Only JPG, PNG and WEBP images are allowed"
  ) {
    return res.status(400).json({
      message: "Only JPG, PNG and WEBP images are allowed",
    });
  }


  // Mongoose validation error
  if (err.name === "ValidationError") {
    return res.status(400).json({
      message: "Validation failed",
      errors: Object.values(err.errors).map(
        (error) => error.message
      ),
    });
  }

  // Invalid MongoDB ObjectId
  if (err.name === "CastError") {
    return res.status(400).json({
      message: "Invalid ID format",
    });
  }

  // MongoDB duplicate key error
  if (err.code === 11000) {
    return res.status(400).json({
      message: "Duplicate value already exists",
    });
  }

  // Custom error status
  const statusCode = err.statusCode || 500;

  return res.status(statusCode).json({
    message:
      statusCode === 500
        ? "Internal server error"
        : err.message,
  });
};

module.exports = errorMiddleware;
