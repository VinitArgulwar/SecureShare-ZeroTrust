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
                    Powered by Zero-Trust Security
                </div>

                {/* Hero heading */}
                <h1 className="landing-title">
                    Your Files.<br />
                    <span className="landing-title-gradient">Your Rules. Always Encrypted.</span>
                </h1>

                {/* Description */}
                <p className="landing-description">
                    SecureShare lets you upload, manage, and share files with military-grade AES-256 encryption.
                    Built on zero-trust principles — every access is authenticated, every action is logged,
                    and your data never leaves your control. Privacy isn't a feature, it's the foundation.
                </p>

                {/* CTA Buttons */}
                <div className="landing-cta-group">
                    <Link to="/register" className="landing-btn landing-btn-primary">
                        <span>Create Free Account</span>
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
                        <h3>AES-256 Encryption</h3>
                        <p>Every file is encrypted client-side before it ever touches the server. Only you and your recipients hold the keys.</p>
                    </div>

                    <div className="landing-feature-card">
                        <div className="landing-feature-icon">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                            </svg>
                        </div>
                        <h3>Zero-Trust Security</h3>
                        <p>No implicit trust, ever. Every API call is authenticated with JWT tokens and role-based access control at every layer.</p>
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
                        <h3>Full Audit Trail</h3>
                        <p>Every upload, download, share, and login is recorded. Complete visibility into who accessed what and when.</p>
                    </div>
                </div>
            </div>

            {/* Footer */}
            <footer className="landing-footer">
                <div className="landing-footer-content">
                    <p className="landing-footer-copy">
                        © {new Date().getFullYear()} SecureShare. Built with 🔒 by Vinit Argulwar
                    </p>
                    <div className="landing-footer-links">
                        <a href="https://github.com/VinitArgulwar/SecureShare-ZeroTrust" target="_blank" rel="noopener noreferrer">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"/>
                            </svg>
                            <span>GitHub</span>
                        </a>
                        <a href="https://instagram.com/vinit_argulwar" target="_blank" rel="noopener noreferrer">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
                                <path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37z"/>
                                <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
                            </svg>
                            <span>Instagram</span>
                        </a>
                    </div>
                </div>
            </footer>
        </div>
    );
}

export default Landing;
