import { Link } from 'react-router';

import './Footer.css';

function Footer() {

    return (
        <footer className="footer">
            <div className="footer-container">

                <div className="footer-content">

                    <div className="footer-brand">
                        <Link
                            to="/"
                            className="footer-logo"
                            onClick={() => window.scrollTo({ top: 0 })}
                        >
                            <span className="footer-logo-icon">
                                <svg
                                    width="24"
                                    height="24"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.7"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                >
                                    <path d="M3 4h13v10H8l-5 4V4Z" />
                                    <path d="M19 8h2v13l-5-4h-5" />
                                </svg>
                            </span>

                            <span>InterviewHub</span>
                        </Link>

                        <p className="footer-tagline">
                            Powered by AI. Centred around people.
                        </p>

                        <p className="footer-description">
                            A thoughtful approach to technical interviews.
                        </p>
                    </div>

                    <nav
                        className="footer-navigation"
                        aria-label="Footer navigation"
                    >
                        <h2>Explore</h2>

                        <Link
                            to="/"
                            onClick={() => window.scrollTo({ top: 0 })}
                        >
                            The Lounge
                        </Link>
                        <a href="/#opportunities">Opportunities</a>
                        <a href="/#how-it-works">How it works</a>
                        <Link to="/login">Log in</Link>
                    </nav>

                </div>

                <div className="footer-bottom">
                    <span>
                        © {new Date().getFullYear()} InterviewHub
                    </span>

                    <span>
                        AI-assisted recruitment prototype
                    </span>
                </div>

            </div>
        </footer>
    );
}

export default Footer;