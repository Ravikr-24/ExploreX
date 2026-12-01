
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Not authorized. Token is missing.",
      });
    }

    const token = authHeader.split(" ")[1];

    let decoded;

    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      return res.status(401).json({
        message: "Not authorized. Invalid or expired token.",
      });
    }

    // Fetch latest user information from MongoDB
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(401).json({
        message: "User no longer exists. Please login again.",
      });
    }

    // Check whether JWT was issued before a password reset
    const tokenVersion = decoded.tokenVersion ?? 0;
    const currentVersion = user.tokenVersion ?? 0;

    if (tokenVersion !== currentVersion) {
      return res.status(401).json({
        message: "Session expired. Please login again.",
      });
    }

    // Attach current database user to request
    req.user = user;

    next();
  } catch (error) {
    next(error);
  }
};

module.exports = protect;
