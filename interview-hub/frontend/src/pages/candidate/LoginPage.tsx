import { useState } from 'react';
import { Link } from 'react-router';

import type { FormEvent } from 'react';

import AuthLayout from '../../layouts/AuthLayout';

import { completeLogin, requestLogin } from '../../api/auth';
import { ApiError } from '../../api/client';

import '../../components/auth/AuthForm.css';
import { useCandidateAuth } from '../../context/CandidateAuthContext';

function LoginPage() {
    const [email, setEmail] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [requestCompleted, setRequestCompleted] = useState(false);
    const [error, setError] = useState('');
    const [loginToken, setLoginToken] = useState('');
    const [loggedIn, setLoggedIn] = useState(false);
    const { refreshSession } = useCandidateAuth();

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (submitting) {
            return;
        }

        const normalizedEmail = email.trim().toLowerCase();

        if (!normalizedEmail) {
            setError('Please enter your email address.');
            return;
        }

        setError('');
        setSubmitting(true);

        try {
            await requestLogin({
                email: normalizedEmail,
            });

            setEmail(normalizedEmail);
            setRequestCompleted(true);
        } catch {
            setError(
                'We could not process your login request right now. '
                + 'Please try again.'
            );
        } finally {
            setSubmitting(false);
        }
    }

    async function handleTokenSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (submitting) {
            return;
        }

        const token = loginToken.trim();

        if (!token) {
            setError('Please enter your login token.');
            return;
        }

        setError('');
        setSubmitting(true);

        try {
            await completeLogin({ token });
            await refreshSession();

            setLoggedIn(true);
        } catch (error) {
            if (error instanceof ApiError && error.status === 400) {
                setError(
                    'Your login token is invalid or has expired.'
                );
            } else {
                setError(
                    'We could not complete your login. '
                    + 'Please try again.'
                );
            }
        } finally {
            setSubmitting(false);
        }
    }

    if (loggedIn) {
        return (
            <AuthLayout
                eyebrow="Welcome back"
                title="You're signed in."
                description="Your InterviewHub session is active."
            >
                <div
                    className="auth-message auth-message-success"
                    role="status"
                >
                    <p>
                        You've successfully logged in to InterviewHub.
                    </p>
                </div>

                <div className="auth-form-footer">
                    <Link to="/">
                        Return to the Lounge
                    </Link>
                </div>
            </AuthLayout>
        );
    }

    if (requestCompleted) {
        return (
            <AuthLayout
                eyebrow="Check your inbox"
                title="Check your email."
                description="Your login request has been processed."
            >
                <div
                    className="auth-message auth-message-success"
                    role="status"
                >
                    <p>
                        If <strong>{email}</strong> belongs to a verified
                        account, you will receive a login token.
                    </p>
                </div>

                <form
                    className="auth-form"
                    onSubmit={handleTokenSubmit}
                    aria-busy={submitting}
                >
                    <div className="auth-field">
                        <label htmlFor="login_token">
                            Login token
                        </label>

                        <input
                            id="login_token"
                            name="login_token"
                            type="text"
                            className="auth-input"
                            placeholder="Paste your login token"
                            value={loginToken}
                            onChange={(event) =>
                                setLoginToken(event.target.value)
                            }
                            autoComplete="off"
                            spellCheck={false}
                            maxLength={256}
                            disabled={submitting}
                            required
                        />

                        <p className="auth-field-hint">
                            Your token expires in 15 minutes
                            and can only be used once.
                        </p>
                    </div>

                    {error && (
                        <div
                            className="auth-message auth-message-error"
                            role="alert"
                        >
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        className="auth-submit-button"
                        disabled={submitting}
                    >
                        {submitting ? 'Signing in...' : 'Log in'}
                    </button>
                </form>

                <div className="auth-form-footer">
                    <p>
                        The token expires after 15 minutes
                        and can only be used once.
                    </p>

                    <p>
                        Can't find the email? Check your spam
                        or junk folder.
                    </p>

                    <p>
                        <Link
                            to="/login"
                            onClick={() => {
                                setRequestCompleted(false);
                                setLoginToken('');
                                setError('');
                            }}
                        >
                            Try again
                        </Link>
                    </p>

                    <p>
                        <Link to="/">
                            Return to the Lounge
                        </Link>
                    </p>
                </div>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout
            eyebrow="Welcome back"
            title="Log in to InterviewHub."
            description="Enter your email address to access your candidate account."
        >
            <form
                className="auth-form"
                onSubmit={handleSubmit}
                aria-busy={submitting}
            >
                <div className="auth-field">
                    <label htmlFor="login_email">
                        Email address
                    </label>

                    <input
                        id="login_email"
                        name="email"
                        type="email"
                        className="auth-input"
                        placeholder="you@example.com"
                        autoComplete="email"
                        value={email}
                        onChange={(event) =>
                            setEmail(event.target.value)
                        }
                        disabled={submitting}
                        required
                    />

                    <p className="auth-field-hint">
                        We'll email you a single-use login token.
                        No password required.
                    </p>
                </div>

                {error && (
                    <div
                        className="auth-message auth-message-error"
                        role="alert"
                    >
                        {error}
                    </div>
                )}

                <button
                    type="submit"
                    className="auth-submit-button"
                    disabled={submitting}
                >
                    {submitting
                        ? 'Sending login request...'
                        : 'Continue with email'}
                </button>
            </form>

            <div className="auth-form-footer">
                Don't have an account?
                {' '}<Link to="/register">Create a profile</Link>
            </div>
        </AuthLayout>
    );
}

export default LoginPage;