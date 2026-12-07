import { useState } from 'react';
import { Link } from 'react-router';

import type { FormEvent } from 'react';
import type { CandidateCreate } from '../../types/candidate';

import AuthLayout from '../../layouts/AuthLayout';

import { registerCandidate } from '../../api/candidates';
import { ApiError } from '../../api/client';

import '../../components/auth/AuthForm.css';

function RegisterPage() {
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [registeredEmail, setRegisteredEmail] = useState('');

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (submitting) {
            return;
        }

        setError('');

        const formData = new FormData(event.currentTarget);

        const data: CandidateCreate = {
            first_name: String(formData.get('first_name') ?? '').trim(),
            last_name: String(formData.get('last_name') ?? '').trim(),
            email: String(formData.get('email') ?? '').trim().toLowerCase(),
            age: Number(formData.get('age')),
            profession: String(formData.get('profession') ?? '').trim(),
            location: String(formData.get('location') ?? '').trim(),
        };

        if (data.first_name.length < 2) {
            setError('First name must contain at least 2 characters.');
            return;
        }

        if (data.last_name.length < 3) {
            setError('Last name must contain at least 3 characters.');
            return;
        }

        if (`${data.first_name} ${data.last_name}`.length > 120) {
            setError('Full name cannot exceed 120 characters.');
            return;
        }

        if (
            data.profession.length < 2
            || data.location.length < 2
        ) {
            setError('Please complete all fields with valid information.');
            return;
        }

        if (
            !Number.isInteger(data.age)
            || data.age < 18
            || data.age > 120
        ) {
            setError('Please enter a valid age between 18 and 120.');
            return;
        }

        setSubmitting(true);

        try {
            await registerCandidate(data);

            setRegisteredEmail(data.email);
        } catch (error) {
            if (error instanceof ApiError && error.status === 409) {
                setError(
                    'Unable to create a new profile with this email. '
                    + 'If you already have an account, please log in.'
                );
            } else if (error instanceof ApiError && error.status === 422) {
                setError(
                    'Please check the information you entered and try again.'
                );
            } else {
                setError(
                    "We couldn't create your profile at the moment. "
                    + 'Please try again.'
                );
            }
        } finally {
            setSubmitting(false);
        }
    }

    if (registeredEmail) {
        return (
            <AuthLayout
                eyebrow="One more step"
                title="Check your email."
                description="Your profile has been created successfully."
            >
                <div
                    className="auth-message auth-message-success"
                    role="status"
                >
                    <p>
                        A verification email has been requested for
                        {' '}<strong>{registeredEmail}</strong>.
                    </p>
                </div>

                <div className="auth-form-footer">
                    Follow the instructions in your email to verify
                    your account before accessing your candidate dashboard.

                    <p>
                        Can't find the email? Check your spam
                        or junk folder.
                    </p>

                    <Link to="/">
                        Return to the Lounge
                    </Link>
                </div>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout
            eyebrow="Your next step"
            title="Create your profile."
            description="Tell us a little about yourself to begin your InterviewHub journey."
        >
            <form
                className="auth-form"
                onSubmit={handleSubmit}
                aria-busy={submitting}
            >
                <div className="auth-field-row">
                    <div className="auth-field">
                        <label htmlFor="first_name">
                            First name
                        </label>

                        <input
                            id="first_name"
                            name="first_name"
                            type="text"
                            className="auth-input"
                            placeholder="First name"
                            autoComplete="given-name"
                            minLength={2}
                            maxLength={120}
                            disabled={submitting}
                            required
                        />
                    </div>

                    <div className="auth-field">
                        <label htmlFor="last_name">
                            Last name
                        </label>

                        <input
                            id="last_name"
                            name="last_name"
                            type="text"
                            className="auth-input"
                            placeholder="Last name"
                            autoComplete="family-name"
                            minLength={3}
                            maxLength={120}
                            disabled={submitting}
                            required
                        />
                    </div>
                </div>

                <div className="auth-field">
                    <label htmlFor="email">
                        Email address
                    </label>

                    <input
                        id="email"
                        name="email"
                        type="email"
                        className="auth-input"
                        placeholder="you@example.com"
                        autoComplete="email"
                        aria-describedby="email-hint"
                        disabled={submitting}
                        required
                    />

                    <p
                        id="email-hint"
                        className="auth-field-hint"
                    >
                        We'll send you a link to verify your
                        email address.
                    </p>
                </div>

                <div className="auth-field">
                    <label htmlFor="age">
                        Age
                    </label>

                    <input
                        id="age"
                        name="age"
                        type="number"
                        className="auth-input"
                        placeholder="Enter your age"
                        min={18}
                        max={120}
                        step={1}
                        aria-describedby="age-hint"
                        disabled={submitting}
                        required
                    />

                    <p
                        id="age-hint"
                        className="auth-field-hint"
                    >
                        You must be at least 18 years old.
                    </p>
                </div>

                <div className="auth-field">
                    <label htmlFor="profession">
                        Profession
                    </label>

                    <input
                        id="profession"
                        name="profession"
                        type="text"
                        className="auth-input"
                        placeholder="e.g. Software Engineer, Student"
                        autoComplete="organization-title"
                        minLength={2}
                        maxLength={150}
                        disabled={submitting}
                        required
                    />
                </div>

                <div className="auth-field">
                    <label htmlFor="location">
                        Location
                    </label>

                    <input
                        id="location"
                        name="location"
                        type="text"
                        className="auth-input"
                        placeholder="e.g. Cluj-Napoca, Romania"
                        minLength={2}
                        maxLength={120}
                        disabled={submitting}
                        required
                    />
                </div>

                <div className="auth-message">
                    <p>
                        Creating your profile does not start your
                        interview. You can prepare before beginning
                        your interview session.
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
                    {submitting ? (
                        'Creating your profile...'
                    ) : (
                        <>
                            Create profile
                            <span aria-hidden="true">→</span>
                        </>
                    )}
                </button>
            </form>

            <div className="auth-form-footer">
                Already have an account?
                {' '}<Link to="/login">Log in</Link>
            </div>
        </AuthLayout>
    );
}

export default RegisterPage;