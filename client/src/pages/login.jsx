import { API_BASE_URL } from "../config";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [otp, setOtp] = useState("");
    const [otpRequired, setOtpRequired] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(false);

    const navigate = useNavigate();

    // Stage 1: Password Login
    const handleLoginSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");
        setLoading(true);

        try {
            const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (!response.ok) {
                // If account is unverified, backend redirects or gives warning
                if (data.unverified) {
                    setError(data.message);
                    setTimeout(() => {
                        navigate(`/verify-email?email=${encodeURIComponent(email)}`);
                    }, 2000);
                    return;
                }
                setError(data.message || "Login failed");
                return;
            }

            if (data.otpRequired) {
                setOtpRequired(true);
                setSuccess("Credentials verified. Please enter the 6-digit OTP sent to your email.");
            } else {
                // In case 2FA was bypassed (fallback), log in directly
                localStorage.setItem("token", data.token);
                localStorage.setItem("user", JSON.stringify(data.user));
                navigate("/dashboard");
            }

        } catch (error) {
            console.error(error);
            setError("Unable to connect to server");
        } finally {
            setLoading(false);
        }
    };

    // Stage 2: OTP Verification
    const handleOtpSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");
        setLoading(true);

        try {
            const response = await fetch(`${API_BASE_URL}/api/auth/verify-otp`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, otp })
            });

            const data = await response.json();

            if (!response.ok) {
                setError(data.message || "OTP verification failed");
                return;
            }

            setSuccess("Login successful!");
            localStorage.setItem("token", data.token);
            localStorage.setItem("user", JSON.stringify(data.user));

            setTimeout(() => {
                navigate("/dashboard");
            }, 1000);

        } catch (error) {
            console.error(error);
            setError("OTP verification connection error");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page">
            <div className="login-container">
                <h1>SecureShare</h1>
                <h2>{otpRequired ? "Two-Factor Auth" : "Welcome Back"}</h2>
                <p>{otpRequired ? "Enter your 2FA OTP code" : "Login to securely access your files"}</p>

                {success && <p style={{ color: "green", fontSize: "13px", marginBottom: "15px", textAlign: "center" }}>{success}</p>}

                {!otpRequired ? (
                    <form onSubmit={handleLoginSubmit}>
                        <div className="form-group">
                            <label>Email</label>
                            <input
                                type="email"
                                placeholder="Enter your email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label>Password</label>
                            <input
                                type="password"
                                placeholder="Enter your password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                        </div>

                        <div style={{ textAlign: "right", marginBottom: "15px" }}>
                            <Link to="/forgot-password" style={{ fontSize: "12px", color: "var(--primary)" }}>
                                Forgot Password?
                            </Link>
                        </div>

                        <button type="submit" disabled={loading}>
                            {loading ? "Verifying..." : "Login"}
                        </button>
                    </form>
                ) : (
                    <form onSubmit={handleOtpSubmit}>
                        <div className="form-group">
                            <label>6-Digit OTP Code</label>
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

                        <button type="submit" disabled={loading}>
                            {loading ? "Verifying OTP..." : "Verify & Login"}
                        </button>

                        <button
                            type="button"
                            className="delete-button"
                            style={{ width: "100%", marginTop: "10px", backgroundColor: "#334155", color: "white" }}
                            onClick={() => {
                                setOtpRequired(false);
                                setOtp("");
                                setSuccess("");
                                setError("");
                            }}
                        >
                            Back to Login
                        </button>
                    </form>
                )}

                {error && (
                    <p style={{ color: "red", marginTop: "15px", textAlign: "center", fontSize: "14px" }}>
                        {error}
                    </p>
                )}

                {!otpRequired && (
                    <p>
                        Don't have an account?{" "}
                        <Link to="/register">Register</Link>
                    </p>
                )}
            </div>
        </div>
    );
}

export default Login;