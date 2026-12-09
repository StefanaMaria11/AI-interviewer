import { useState } from 'react';
import { Link, useNavigate } from 'react-router';

import { useCandidateAuth } from '../../context/CandidateAuthContext';

import './Navbar.css';

function Navbar() {
    const navigate = useNavigate();

    const { status, refreshSession, signOut } = useCandidateAuth();

    const [loggingOut, setLoggingOut] = useState(false);
    const [logoutError, setLogoutError] = useState('');

    async function handleLogout() {
        if (loggingOut) {
            return;
        }

        setLoggingOut(true);
        setLogoutError('');

        try {
            await signOut();
            navigate('/', { replace: true });
        } catch {
            setLogoutError(
                'We could not log you out. Please try again.'
            );
        } finally {
            setLoggingOut(false);
        }
    }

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



                    {status === 'authenticated' && (
                        <>
                            <Link to="/dashboard" className="navbar-login">
                                My account
                            </Link>

                            <button
                                type="button"
                                className="navbar-logout"
                                onClick={handleLogout}
                                disabled={loggingOut}
                            >
                                {loggingOut ? 'Logging out...' : 'Log out'}
                            </button>
                        </>
                    )}

                    {status === 'guest' && (
                        <Link to="/login" className="navbar-login">
                            Log in
                        </Link>
                    )}

                    {status === 'loading' && (
                        <span className="navbar-session-status">
                            Checking account...
                        </span>
                    )}

                    {status === 'error' && (
                        <button
                            type="button"
                            className="navbar-logout"
                            onClick={() => void refreshSession()}
                        >
                            Retry account check
                        </button>
                    )}

                    {logoutError && (
                        <span className="navbar-logout-error" role="alert">
                            {logoutError}
                        </span>
                    )}

                </nav>

            </div>
        </header>
    );
}

export default Navbar;