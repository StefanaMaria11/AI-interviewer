import { Link } from 'react-router';

import type { ReactNode } from 'react';

import './AuthLayout.css';

interface AuthLayoutProps {
    eyebrow: string;
    title: string;
    description: string;
    children: ReactNode;
}

function AuthLayout({
    eyebrow,
    title,
    description,
    children,
}: AuthLayoutProps) {

    return (
        <main className="auth-layout">

            <Link
                to="/"
                className="auth-back-link"
                onClick={() => window.scrollTo({ top: 0 })}
            >
                <span aria-hidden="true">←</span>
                Back to the Lounge
            </Link>

            <div className="auth-container">

                <section
                    className="auth-card"
                    aria-labelledby="auth-heading"
                >
                    <div className="auth-header">

                        <div className="auth-logo">
                            <svg
                                width="28"
                                height="28"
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
                        </div>

                        <span className="auth-eyebrow">
                            {eyebrow}
                        </span>

                        <h1 id="auth-heading">
                            {title}
                        </h1>

                        <p>{description}</p>

                    </div>

                    {children}

                </section>

                <div className="auth-security">
                    <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <rect x="5" y="10" width="14" height="11" rx="2" />
                        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                        <path d="M12 14v3" />
                    </svg>

                    Secure authentication
                </div>

            </div>

        </main>
    );
}

export default AuthLayout;