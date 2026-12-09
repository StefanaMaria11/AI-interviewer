import { useState } from 'react';
import { Link } from 'react-router';

import type { FormEvent } from 'react';

import AuthLayout from '../../layouts/AuthLayout';

import { verifyEmail } from '../../api/auth';
import { ApiError } from '../../api/client';

import '../../components/auth/AuthForm.css';
import { useCandidateAuth } from '../../context/CandidateAuthContext';

function VerifyEmailPage() {
    const [token, setToken] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [verified, setVerified] = useState(false);
    const [error, setError] = useState('');
    const { refreshSession } = useCandidateAuth();

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (submitting) {
            return;
        }

        const verificationToken = token.trim();

        if (!verificationToken) {
            setError('Please enter your verification token.');
            return;
        }

        setError('');
        setSubmitting(true);

        try {
            await verifyEmail({
                token: verificationToken,
            });

            await refreshSession();

            setVerified(true);
        } catch (error) {
            if (error instanceof ApiError && error.status === 400) {
                setError(
                    'This verification token is invalid or has expired.'
                );
            } else {
                setError(
                    'We could not verify your email right now. '
                    + 'Please try again.'
                );
            }
        } finally {
            setSubmitting(false);
        }
    }

    if (verified) {
        return (
            <AuthLayout
                eyebrow="Verification complete"
                title="Your email is verified."
                description="Your InterviewHub account is ready."
            >
                <div
                    className="auth-message auth-message-success"
                    role="status"
                >
                    <p>
                        Your email has been verified successfully.
                        You are now signed in to InterviewHub.
                    </p>
                </div>

                <div className="auth-form-footer">
                    <p>
                        <Link to="/login">
                            Log in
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
            eyebrow="Account verification"
            title="Verify your email."
            description="Enter the verification token we sent to your email address."
        >
            <form
                className="auth-form"
                onSubmit={handleSubmit}
                aria-busy={submitting}
            >
                <div className="auth-field">
                    <label htmlFor="verification_token">
                        Verification token
                    </label>

                    <input
                        id="verification_token"
                        name="verification_token"
                        type="text"
                        className="auth-input"
                        placeholder="Paste your verification token"
                        value={token}
                        onChange={(event) =>
                            setToken(event.target.value)
                        }
                        autoComplete="off"
                        spellCheck={false}
                        maxLength={256}
                        disabled={submitting}
                        required
                    />

                    <p className="auth-field-hint">
                        Your token expires after 30 minutes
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
                    {submitting
                        ? 'Verifying your email...'
                        : 'Verify email'}
                </button>
            </form>

            <div className="auth-form-footer">
                Already verified your account?
                {' '}<Link to="/login">Log in</Link>
            </div>
        </AuthLayout>
    );
}

export default VerifyEmailPage;