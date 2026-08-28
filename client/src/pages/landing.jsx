import { Link } from "react-router-dom";

function Landing() {
    return (
        <div className="landing-page">
            {/* Animated background elements */}
            <div className="landing-bg-glow landing-bg-glow-1"></div>
            <div className="landing-bg-glow landing-bg-glow-2"></div>
            <div className="landing-bg-glow landing-bg-glow-3"></div>

            {/* Floating grid pattern */}
            <div className="landing-grid-pattern"></div>

            {/* Main content */}
            <div className="landing-content">
                {/* Badge */}
                <div className="landing-badge">
                    <span className="landing-badge-dot"></span>
                    Zero-Trust Architecture
                </div>

                {/* Hero heading */}
                <h1 className="landing-title">
                    Share Files.<br />
                    <span className="landing-title-gradient">Not Your Security.</span>
                </h1>

                {/* Description */}
                <p className="landing-description">
                    SecureShare is a zero-trust file sharing platform built for privacy-first collaboration. 
                    End-to-end encryption, granular access control, and real-time audit logs — 
                    so your files stay yours, always.
                </p>

                {/* CTA Buttons */}
                <div className="landing-cta-group">
                    <Link to="/register" className="landing-btn landing-btn-primary">
                        <span>Get Started</span>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M5 12h14M12 5l7 7-7 7" />
                        </svg>
                    </Link>
                    <Link to="/login" className="landing-btn landing-btn-secondary">
                        Sign In
                    </Link>
                </div>

                {/* Feature cards */}
                <div className="landing-features">
                    <div className="landing-feature-card">
                        <div className="landing-feature-icon">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                                <path d="M7 11V7a5 5 0 0110 0v4" />
                            </svg>
                        </div>
                        <h3>End-to-End Encryption</h3>
                        <p>Files are encrypted before upload and decrypted only by authorized recipients.</p>
                    </div>

                    <div className="landing-feature-card">
                        <div className="landing-feature-icon">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                            </svg>
                        </div>
                        <h3>Zero-Trust Access</h3>
                        <p>Every request is verified. No implicit trust — role-based permissions at every layer.</p>
                    </div>

                    <div className="landing-feature-card">
                        <div className="landing-feature-icon">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                                <polyline points="14 2 14 8 20 8" />
                                <line x1="16" y1="13" x2="8" y2="13" />
                                <line x1="16" y1="17" x2="8" y2="17" />
                                <polyline points="10 9 9 9 8 9" />
                            </svg>
                        </div>
                        <h3>Audit Logs</h3>
                        <p>Track every access, download, and share event with real-time activity monitoring.</p>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Landing;
