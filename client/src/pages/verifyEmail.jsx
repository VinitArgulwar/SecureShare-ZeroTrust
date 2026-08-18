import { API_BASE_URL } from "../config";
import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

function VerifyEmail() {
    const [searchParams] = useSearchParams();
    const [email, setEmail] = useState("");
    const [otp, setOtp] = useState("");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(false);
    const [resendLoading, setResendLoading] = useState(false);

    const navigate = useNavigate();

    useEffect(() => {
        const emailParam = searchParams.get("email");
        if (emailParam) {
            setEmail(emailParam);
        }
        const otpParam = searchParams.get("otp");
        if (otpParam) {
            setOtp(otpParam);
        }
    }, [searchParams]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");
        setLoading(true);

        try {
            const response = await fetch(`${API_BASE_URL}/api/auth/verify-email`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, otp })
            });

            const data = await response.json();

            if (!response.ok) {
                setError(data.message || "Verification failed");
                return;
            }

            setSuccess("Email verified successfully! Redirecting to login...");
            setTimeout(() => {
                navigate("/login");
            }, 3000);

        } catch (error) {
            console.error(error);
            setError("Connection failed. Make sure server is running.");
        } finally {
            setLoading(false);
        }
    };

    const handleResendOtp = async (e) => {
        if (e) e.preventDefault();
        if (!email) {
            setError("Please enter your email address first.");
            return;
        }
        setError("");
        setSuccess("");
        setResendLoading(true);

        try {
            const response = await fetch(`${API_BASE_URL}/api/auth/resend-verification`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email })
            });

            const data = await response.json();

            if (!response.ok) {
                setError(data.message || "Failed to resend verification OTP");
                return;
            }

            setSuccess("A new verification OTP code has been sent to your email.");
        } catch (error) {
            console.error(error);
            setError("Connection failed. Make sure server is running.");
        } finally {
            setResendLoading(false);
        }
    };

    return (
        <div className="login-page">
            <div className="login-container">
                <h1>SecureShare</h1>
                <h2>Verify Email</h2>
                <p>Enter the 6-digit OTP code sent to your email to activate your account</p>

                <form onSubmit={handleSubmit}>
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

                    <div className="form-group">
                        <label>OTP Code</label>
                        <input
                            type="text"
                            placeholder="Enter 6-digit code"
                            value={otp}
                            onChange={(e) => setOtp(e.target.value)}
                            maxLength={6}
                            required
                            style={{ letterSpacing: "4px", textAlign: "center", fontWeight: "bold", fontSize: "18px" }}
                        />
                    </div>

                    <button type="submit" disabled={loading || resendLoading}>
                        {loading ? "Verifying..." : "Verify Account"}
                    </button>
                </form>

                {error && <p style={{ color: "red", marginTop: "10px", textAlign: "center" }}>{error}</p>}
                {success && <p style={{ color: "green", marginTop: "10px", textAlign: "center" }}>{success}</p>}

                <p style={{ marginTop: "20px", textAlign: "center", color: "var(--text-muted)", fontSize: "14px" }}>
                    Didn't receive the code?{" "}
                    <button
                        onClick={handleResendOtp}
                        disabled={loading || resendLoading}
                        style={{
                            background: "none",
                            border: "none",
                            color: "var(--primary)",
                            cursor: "pointer",
                            textDecoration: "underline",
                            padding: 0,
                            font: "inherit",
                            fontWeight: "500",
                            marginLeft: "4px"
                        }}
                    >
                        {resendLoading ? "Resending..." : "Resend OTP"}
                    </button>
                </p>

                <p style={{ marginTop: "15px", textAlign: "center" }}>
                    Already verified? <a href="/login">Login here</a>
                </p>
            </div>
        </div>
    );
}

export default VerifyEmail;
