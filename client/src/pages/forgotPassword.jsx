import { API_BASE_URL } from "../config";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

function ForgotPassword() {
    const [email, setEmail] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const navigate = useNavigate();

    const handleSubmit = async (e) => {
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

            setMessage("If that email is registered, a password reset link has been sent. Check your inbox.");
        } catch (error) {
            console.error(error);
            setError("Connection failed. Make sure server is running.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page">
            <div className="login-container">
                <h1>SecureShare</h1>
                <h2>Reset Password</h2>
                <p>Enter your email address to receive a password reset link</p>

                {message && <p style={{ color: "green", marginTop: "10px", marginBottom: "15px", textAlign: "center", fontSize: "14px" }}>{message}</p>}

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

                    <button type="submit" disabled={loading}>
                        {loading ? "Sending..." : "Send Reset Link"}
                    </button>
                </form>

                {error && <p style={{ color: "red", marginTop: "15px", textAlign: "center", fontSize: "14px" }}>{error}</p>}

                <p style={{ marginTop: "20px", textAlign: "center" }}>
                    Remember your password? <Link to="/login">Login here</Link>
                </p>
            </div>
        </div>
    );
}

export default ForgotPassword;
