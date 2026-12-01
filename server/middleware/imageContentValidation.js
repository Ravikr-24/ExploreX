
const allowedTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const validateImageContent = async (req, res, next) => {
  try {
    const { fileTypeFromBuffer } = await import("file-type");

    const files = [
      ...(req.file ? [req.file] : []),
      ...(req.files || []),
    ];

    // No uploaded files: let the controller handle it
    if (files.length === 0) {
      return next();
    }

    for (const file of files) {
      const detectedType = await fileTypeFromBuffer(file.buffer);

      if (
        !detectedType ||
        !allowedTypes.includes(detectedType.mime)
      ) {
        return res.status(400).json({
          message: "Invalid image content. Only JPG, PNG and WEBP images are allowed.",
        });
      }
    }

    next();
  } catch (error) {
    next(error);
  }
};

module.exports = validateImageContent;
