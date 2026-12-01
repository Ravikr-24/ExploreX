
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api from "../services/api";
import "../styles/passwordReset.css";

export default function VerifyOtp() {
  const navigate = useNavigate();
  const location = useLocation();

  const email = location.state?.email;
  const otpSentAt = location.state?.otpSentAt;

  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [seconds, setSeconds] = useState(() => {
    if (!otpSentAt) return 60;

    return Math.max(
      0,
      60 - Math.floor((Date.now() - otpSentAt) / 1000)
    );
  });

  useEffect(() => {
    if (!email) {
      navigate("/forgot-password", { replace: true });
    }
  }, [email, navigate]);

  useEffect(() => {
    if (seconds <= 0) return;

    const timer = setTimeout(() => {
      setSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearTimeout(timer);
  }, [seconds]);

  const handleVerify = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter a valid 6-digit OTP.");
      return;
    }

    try {
      setLoading(true);

      const response = await api.post("/auth/verify-reset-otp", {
        email,
        otp,
      });

      navigate("/reset-password", {
        state: {
          email,
          resetToken: response.data.resetToken,
        },
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Invalid or expired OTP."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setError("");
    setMessage("");

    try {
      setResending(true);

      await api.post("/auth/forgot-password", { email });

      setOtp("");
      setSeconds(60);

      setMessage(
        "If your request is eligible, a new OTP will be sent to your email."
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to resend OTP. Please try again later."
      );
    } finally {
      setResending(false);
    }
  };

  if (!email) return null;

  return (
    <div className="password-page">
      <div className="password-card">
        <h2>Verify OTP</h2>

        <p>
          Enter the 6-digit OTP sent to your registered email.
        </p>

        <form onSubmit={handleVerify}>
          <input
            type="text"
            inputMode="numeric"
            placeholder="Enter 6-digit OTP"
            value={otp}
            maxLength={6}
            onChange={(e) =>
              setOtp(e.target.value.replace(/\D/g, ""))
            }
            required
          />

          {error && <p className="password-error">{error}</p>}
          {message && <p className="password-success">{message}</p>}

          <button type="submit" disabled={loading}>
            {loading ? "Verifying..." : "Verify OTP"}
          </button>
        </form>

        <div className="resend-section">
          {seconds > 0 ? (
            <p>
              Resend OTP in <strong>{seconds}s</strong>
            </p>
          ) : (
            <button
              type="button"
              className="resend-button"
              onClick={handleResendOtp}
              disabled={resending}
            >
              {resending ? "Sending..." : "Resend OTP"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
