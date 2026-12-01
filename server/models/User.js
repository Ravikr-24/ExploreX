
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    // Registered mobile number in international format
    mobile: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      match: /^\+[1-9]\d{7,14}$/,
    },

    mobileVerified: {
      type: Boolean,
      default: false,
    },

    password: {
      type: String,
      required: true,
      minlength: 8,
    },

    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
    tokenVersion: {
      type: Number,
      default: 0,
      min: 0,
    },

    profileImage: {
      type: String,
      default: "",
    },

    // Password reset OTP information
    passwordResetOtpHash: {
      type: String,
      select: false,
    },

    passwordResetOtpExpires: {
      type: Date,
    },

    passwordResetOtpAttempts: {
      type: Number,
      default: 0,
    },

    passwordResetOtpLastSentAt: {
      type: Date,
    },

    // One-time password reset token
    passwordResetTokenHash: {
      type: String,
      select: false,
    },

    passwordResetTokenExpires: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

const User = mongoose.model("User", userSchema);

module.exports = User;
