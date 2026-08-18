import { API_BASE_URL } from "../config";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

function ForgotPassword() {
    const [email, setEmail] = useState("");
    const [otp, setOtp] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [otpSent, setOtpSent] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const navigate = useNavigate();

    // Stage 1: Request Reset OTP
    const handleRequestOtp = async (e) => {
        e.preventDefault();
        setMessage("");
        setError("");
        setLoading(true);

        try {
            const response = await fetch(`${API_BASE_URL}/api/auth/forgot-password`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email })
            });

            const data = await response.json();

            if (!response.ok) {
                setError(data.message || "Failed to process request");
                return;
            }

            setOtpSent(true);
            setMessage("A 6-digit recovery OTP code has been sent to your email.");
        } catch (error) {
            console.error(error);
            setError("Connection failed. Make sure server is running.");
        } finally {
            setLoading(false);
        }
    };

    // Stage 2: Reset Password using OTP
    const handleResetPassword = async (e) => {
        e.preventDefault();
        setMessage("");
        setError("");

        if (password !== confirmPassword) {
            setError("Passwords do not match");
            return;
        }

        setLoading(true);

        try {
            const response = await fetch(`${API_BASE_URL}/api/auth/reset-password`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, otp, password })
            });

            const data = await response.json();

            if (!response.ok) {
                setError(data.message || "Failed to reset password");
                return;
            }

            setMessage("Password reset successfully! Redirecting to login...");
            setTimeout(() => {
                navigate("/login");
            }, 3000);
        } catch (error) {
            console.error(error);
            setError("Connection failed during password reset.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page">
            <div className="login-container">
                <h1>SecureShare</h1>
                <h2>Reset Password</h2>
                <p>{otpSent ? "Enter the recovery OTP code and your new password" : "Enter your email address to receive a recovery OTP code"}</p>

                {message && <p style={{ color: "green", marginTop: "10px", marginBottom: "15px", textAlign: "center", fontSize: "14px" }}>{message}</p>}

                {!otpSent ? (
                    <form onSubmit={handleRequestOtp}>
                        <div className="form-group">
                            <label>Email Address</label>
                            <input
                                type="email"
                                placeholder="Enter your email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>

                        <button type="submit" disabled={loading}>
                            {loading ? "Sending..." : "Send Reset OTP"}
                        </button>
                    </form>
                ) : (
                    <form onSubmit={handleResetPassword}>
                        <div className="form-group">
                            <label>6-Digit Reset OTP</label>
                            <input
                                type="text"
                                placeholder="******"
                                value={otp}
                                onChange={(e) => setOtp(e.target.value)}
                                maxLength={6}
                                required
                                style={{ letterSpacing: "4px", textAlign: "center", fontWeight: "bold", fontSize: "18px" }}
                            />
                        </div>

                        <div className="form-group">
                            <label>New Password</label>
                            <input
                                type="password"
                                placeholder="Enter new password (min 8 chars)"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label>Confirm Password</label>
                            <input
                                type="password"
                                placeholder="Confirm new password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                required
                            />
                        </div>

                        <button type="submit" disabled={loading}>
                            {loading ? "Resetting..." : "Update Password"}
                        </button>

                        <button
                            type="button"
                            className="delete-button"
                            style={{ width: "100%", marginTop: "10px", backgroundColor: "#334155", color: "white" }}
                            onClick={() => {
                                setOtpSent(false);
                                setOtp("");
                                setMessage("");
                                setError("");
                            }}
                        >
                            Cancel
                        </button>
                    </form>
                )}

                {error && <p style={{ color: "red", marginTop: "15px", textAlign: "center", fontSize: "14px" }}>{error}</p>}

                {!otpSent && (
                    <p style={{ marginTop: "20px", textAlign: "center" }}>
                        Remember your password? <Link to="/login">Login here</Link>
                    </p>
                )}
            </div>
        </div>
    );
}

export default ForgotPassword;
