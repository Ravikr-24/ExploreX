
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api from "../services/api";
import "../styles/passwordReset.css";

export default function ResetPassword() {
  const navigate = useNavigate();
  const location = useLocation();

  const email = location.state?.email;
  const resetToken = location.state?.resetToken;

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const getPasswordStrength = (password) => {
    let score = 0;

    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[a-z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    if (!password) return { label: "", score: 0 };
    if (score <= 2) return { label: "Weak", score };
    if (score <= 4) return { label: "Medium", score };

    return { label: "Strong", score };
  };

  const strength = getPasswordStrength(newPassword);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email || !resetToken) {
      setError("Invalid or expired reset session. Please try again.");
      return;
    }

    if (newPassword.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      await api.post("/auth/reset-password", {
        email,
        resetToken,
        newPassword,
      });

      navigate("/login", {
        replace: true,
        state: {
          message: "Password reset successfully. Please login.",
        },
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to reset password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  if (!email || !resetToken) {
    return (
      <div className="password-page">
        <div className="password-card">
          <h2>Invalid Reset Session</h2>
          <p>Please request a new password reset OTP.</p>
          <button onClick={() => navigate("/forgot-password")}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="password-page">
      <div className="password-card">
        <h2>Reset Password</h2>
        <p>Create a new password for your account.</p>

        <form onSubmit={handleSubmit}>
          <div className="password-input-wrapper">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Enter new password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />

            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>

          {newPassword && (
            <div className="password-strength">
              <div className="strength-bars">
                {[1, 2, 3, 4, 5].map((bar) => (
                  <span
                    key={bar}
                    className={
                      bar <= strength.score
                        ? `strength-active strength-${strength.label.toLowerCase()}`
                        : ""
                    }
                  />
                ))}
              </div>

              <p>
                Password Strength: <strong>{strength.label}</strong>
              </p>
            </div>
          )}

          <div className="password-input-wrapper">
            <input
              type={showConfirmPassword ? "text" : "password"}
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />

            <button
              type="button"
              className="password-toggle"
              onClick={() =>
                setShowConfirmPassword(!showConfirmPassword)
              }
            >
              {showConfirmPassword ? "Hide" : "Show"}
            </button>
          </div>

          {confirmPassword && (
            <p
              className={
                newPassword === confirmPassword
                  ? "password-match"
                  : "password-error"
              }
            >
              {newPassword === confirmPassword
                ? "Passwords match"
                : "Passwords do not match"}
            </p>
          )}

          {error && <p className="password-error">{error}</p>}

          <button type="submit" disabled={loading}>
            {loading ? "Updating..." : "Reset Password"}
          </button>
        </form>
      </div>
    </div>
  );
}
