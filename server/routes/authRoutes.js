
const express = require("express");

const {
  registerUser,
  loginUser,
  forgotPassword,
  verifyResetOtp,
  resetPassword,
} = require("../controllers/authController");

const {
  authLimiter,
  forgotPasswordLimiter,
  verifyOtpLimiter,
  resetPasswordLimiter,
} = require("../middleware/rateLimitMiddleware");

const {
  registerValidation,
  loginValidation,
  forgotPasswordValidation,
  verifyResetOtpValidation,
  resetPasswordValidation,
} = require("../validators/authValidator");



const validateRequest = require("../middleware/validationMiddleware");

const router = express.Router();

// Register new user
router.post(
  "/register",
  authLimiter,
  registerValidation,
  validateRequest,
  registerUser
);

// Login user
router.post(
  "/login",
  authLimiter,
  loginValidation,
  validateRequest,
  loginUser
);

// Request password reset OTP
router.post(
  "/forgot-password",
  forgotPasswordLimiter,
  forgotPasswordValidation,
  validateRequest,
  forgotPassword
);

// Verify password reset OTP
router.post(
  "/verify-reset-otp",
  verifyOtpLimiter,
  verifyResetOtpValidation,
  validateRequest,
  verifyResetOtp
);

// Reset password
router.post(
  "/reset-password",
  resetPasswordLimiter,
  resetPasswordValidation,
  validateRequest,
  resetPassword
);
module.exports = router;
