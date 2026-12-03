import { Link } from 'react-router';

import './Navbar.css';

function Navbar() {

    return (
        <header className="navbar">
            <div className="navbar-container">

                <Link
                    to="/"
                    className="navbar-brand"
                    onClick={() => window.scrollTo({ top: 0 })}
                >
                    <span className="navbar-logo">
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

                <nav
                    className="navbar-links"
                    aria-label="Main navigation"
                >
                    <a href="/#opportunities">
                        Opportunities
                    </a>

                    <a href="/#how-it-works">
                        How it works
                    </a>

                    <Link to="/login" className="navbar-login">
                        Log in
                    </Link>
                </nav>

            </div>
        </header>
    );
}

export default Navbar;