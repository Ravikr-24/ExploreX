
const { fileTypeFromBuffer } = require("file-type");

const imageValidationMiddleware = async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return next();
    }

    const allowedImageTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    for (const file of req.files) {
      const detectedType = await fileTypeFromBuffer(file.buffer);

      if (
        !detectedType ||
        !allowedImageTypes.includes(detectedType.mime)
      ) {
        return res.status(400).json({
          message: "Invalid image file. Only JPEG, PNG and WEBP images are allowed.",
        });
      }

      file.mimetype = detectedType.mime;
    }

    next();
  } catch (error) {
    next(error);
  }
};

module.exports = imageValidationMiddleware;
