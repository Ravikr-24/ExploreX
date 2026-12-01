
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const transporter = require("../config/email");

// Hash helper
const hashValue = (value) => {
  return crypto.createHash("sha256").update(value).digest("hex");
};

// Compare hashes safely
const compareHashes = (value1, value2) => {
  const buffer1 = Buffer.from(value1, "hex");
  const buffer2 = Buffer.from(value2, "hex");

  return (
    buffer1.length === buffer2.length &&
    crypto.timingSafeEqual(buffer1, buffer2)
  );
};

// Register user
const registerUser = async (req, res, next) => {
  try {
    const { name, email, mobile, password } = req.body;

    if (!name || !email || !mobile || !password) {
      return res.status(400).json({
        message: "Please provide name, email, mobile and password",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingEmail = await User.findOne({
      email: normalizedEmail,
    });

    if (existingEmail) {
      return res.status(400).json({
        message: "User already exists with this email",
      });
    }

    const existingMobile = await User.findOne({ mobile });

    if (existingMobile) {
      return res.status(400).json({
        message: "This mobile number is already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email: normalizedEmail,
      mobile,
      password: hashedPassword,
      role: "user",
      mobileVerified: false,
    });

    return res.status(201).json({
      message: "User registered successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        role: user.role,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        message: "Email or mobile number already registered",
      });
    }

    next(error);
  }
};

// Login user
const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Please provide email and password",
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const isPasswordCorrect = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordCorrect) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const token = jwt.sign(
      {
        id: user._id,
        role: user.role,
        tokenVersion: user.tokenVersion ?? 0,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "1d",
      }
    );

    return res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};



// Forgot password - Send OTP
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email || typeof email !== "string") {
      return res.status(400).json({
        message: "Please provide a valid email address",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const genericResponse = {
      message:
        "If an account exists with this email, an OTP has been sent.",
    };

    const user = await User.findOne({
      email: normalizedEmail,
    });

    // Do not reveal whether an account exists
    if (!user) {
      return res.status(200).json(genericResponse);
    }

    // Resend cooldown: 60 seconds
    const now = Date.now();

    if (user.passwordResetOtpLastSentAt) {
      const elapsed =
        now - user.passwordResetOtpLastSentAt.getTime();

      if (elapsed < 60 * 1000) {
        return res.status(200).json(genericResponse);
      }
    }

    // Generate secure six-digit OTP
    const otp = crypto.randomInt(100000, 1000000).toString();

    // Save only the OTP hash
    user.passwordResetOtpHash = hashValue(otp);
    user.passwordResetOtpExpires = new Date(now + 5 * 60 * 1000);
    user.passwordResetOtpAttempts = 0;
    user.passwordResetOtpLastSentAt = new Date(now);

    // Invalidate any previous reset token
    user.passwordResetTokenHash = undefined;
    user.passwordResetTokenExpires = undefined;

    await user.save();

    try {
      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: user.email,
        subject: "ExploreX Password Reset OTP",
        text: `Your ExploreX password reset OTP is ${otp}. It expires in 5 minutes. Do not share this OTP with anyone.`,
        html: `
          <div style="font-family: Arial, sans-serif; padding: 20px;">
            <h2>ExploreX Password Reset</h2>
            <p>You requested to reset your ExploreX password.</p>
            <h1 style="letter-spacing: 6px;">${otp}</h1>
            <p>This OTP expires in 5 minutes.</p>
            <p>Do not share this OTP with anyone.</p>
            <p>If you did not request this, please ignore this email.</p>
          </div>
        `,
      });
    } catch (emailError) {
      // Remove unusable OTP and reset cooldown if sending failed
      user.passwordResetOtpHash = undefined;
      user.passwordResetOtpExpires = undefined;
      user.passwordResetOtpAttempts = 0;
      user.passwordResetOtpLastSentAt = undefined;

      await user.save();

      console.error("Password reset email failed:", emailError.message);

      // Keep the response generic
      return res.status(200).json(genericResponse);
    }

    return res.status(200).json(genericResponse);
  } catch (error) {
    next(error);
  }
};

// Verify OTP
const verifyResetOtp = async (req, res, next) => {
  try {
    const { email, otp } = req.body;

    if (
      !email ||
      typeof email !== "string" ||
      !/^\d{6}$/.test(String(otp || ""))
    ) {
      return res.status(400).json({
        message: "Please provide a valid email and 6-digit OTP",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: normalizedEmail,
    }).select("+passwordResetOtpHash");

    if (!user || !user.passwordResetOtpHash) {
      return res.status(400).json({
        message: "Invalid or expired OTP",
      });
    }

    if (
      !user.passwordResetOtpExpires ||
      user.passwordResetOtpExpires.getTime() <= Date.now()
    ) {
      user.passwordResetOtpHash = undefined;
      user.passwordResetOtpExpires = undefined;
      user.passwordResetOtpAttempts = 0;

      await user.save();

      return res.status(400).json({
        message: "Invalid or expired OTP",
      });
    }

    // Maximum five incorrect attempts
    if (user.passwordResetOtpAttempts >= 5) {
      user.passwordResetOtpHash = undefined;
      user.passwordResetOtpExpires = undefined;
      user.passwordResetOtpAttempts = 0;

      await user.save();

      return res.status(429).json({
        message: "OTP attempts exceeded. Please request a new OTP.",
      });
    }

    const submittedOtpHash = hashValue(String(otp));

    const isOtpCorrect = compareHashes(
      submittedOtpHash,
      user.passwordResetOtpHash
    );


    if (!isOtpCorrect) {
      user.passwordResetOtpAttempts += 1;

      const attemptsExceeded =
        user.passwordResetOtpAttempts >= 5;

      if (attemptsExceeded) {
        // Invalidate OTP after fifth incorrect attempt
        user.passwordResetOtpHash = undefined;
        user.passwordResetOtpExpires = undefined;
        user.passwordResetOtpAttempts = 0;
      }

      await user.save();

      if (attemptsExceeded) {
        return res.status(429).json({
          message:
            "OTP attempts exceeded. Please request a new OTP.",
        });
      }

      return res.status(400).json({
        message: "Invalid or expired OTP",
      });
    }


    // Generate a secure one-time reset token
    const resetToken = crypto.randomBytes(32).toString("hex");

    user.passwordResetTokenHash = hashValue(resetToken);
    user.passwordResetTokenExpires = new Date(
      Date.now() + 10 * 60 * 1000
    );

    // OTP can no longer be reused
    user.passwordResetOtpHash = undefined;
    user.passwordResetOtpExpires = undefined;
    user.passwordResetOtpAttempts = 0;
    user.passwordResetOtpLastSentAt = undefined;

    await user.save();

    return res.status(200).json({
      message: "OTP verified successfully",
      resetToken,
    });
  } catch (error) {
    next(error);
  }
};

// Reset password

const resetPassword = async (req, res, next) => {
  try {
    const { email, resetToken, newPassword } = req.body;

    if (
      !email ||
      typeof email !== "string" ||
      !resetToken ||
      typeof resetToken !== "string" ||
      !newPassword
    ) {
      return res.status(400).json({
        message: "Please provide email, reset token and new password",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters long",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const resetTokenHash = hashValue(resetToken);

    const user = await User.findOne({
      email: normalizedEmail,
      passwordResetTokenHash: resetTokenHash,
      passwordResetTokenExpires: {
        $gt: new Date(),
      },
    }).select("+passwordResetTokenHash");

    if (!user) {
      return res.status(400).json({
        message: "Invalid or expired reset token",
      });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    // Invalidate all previously issued JWT tokens
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;

    // Clear reset information after successful password update
    user.passwordResetTokenHash = undefined;
    user.passwordResetTokenExpires = undefined;

    user.passwordResetOtpHash = undefined;
    user.passwordResetOtpExpires = undefined;
    user.passwordResetOtpAttempts = 0;
    user.passwordResetOtpLastSentAt = undefined;

    await user.save();

    return res.status(200).json({
      message: "Password reset successfully. Please login again.",
    });
  } catch (error) {
    next(error);
  }
};


module.exports = {
  registerUser,
  loginUser,
  forgotPassword,
  verifyResetOtp,
  resetPassword,
};
