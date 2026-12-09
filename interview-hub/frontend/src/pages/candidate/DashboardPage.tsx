import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';

import type { CandidateProfile } from '../../types/candidate';
import type { InterviewStatus } from '../../types/interview';
import type { PositionResponse } from '../../types/position';

import { getCurrentInterview } from '../../api/interviews';
import { getCurrentPosition } from '../../api/positions';

import { getCandidateProfile } from '../../api/auth';
import { ApiError } from '../../api/client';

import './DashboardPage.css';

function DashboardPage() {
    const navigate = useNavigate();

    const [candidate, setCandidate] = useState<CandidateProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [position, setPosition] = useState<PositionResponse | null>(null);
    const [positionError, setPositionError] = useState(false);

    const [interviewStatus, setInterviewStatus] =
        useState<InterviewStatus | 'not_started' | 'unavailable'>(
            'unavailable'
        );

    useEffect(() => {
        const controller = new AbortController();

        async function loadProfile() {
            try {
                const profile = await getCandidateProfile(
                    controller.signal
                );

                if (!controller.signal.aborted) {
                    setCandidate(profile);
                }
            } catch (error) {
                if (controller.signal.aborted) {
                    return;
                }

                if (
                    error instanceof ApiError
                    && error.status === 401
                ) {
                    navigate('/login', { replace: true });
                    return;
                }

                setError(
                    'We could not load your profile. Please try again.'
                );
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        void loadProfile();

        return () => controller.abort();
    }, [navigate]);

    useEffect(() => {
        const controller = new AbortController();

        async function loadApplication() {
            const [positionResult, interviewResult] =
                await Promise.allSettled([
                    getCurrentPosition(controller.signal),
                    getCurrentInterview(controller.signal),
                ]);

            if (controller.signal.aborted) {
                return;
            }

            if (positionResult.status === 'fulfilled') {
                setPosition(positionResult.value);
            } else {
                setPositionError(true);
            }

            if (interviewResult.status === 'fulfilled') {
                setInterviewStatus(interviewResult.value.status);
            } else if (
                interviewResult.reason instanceof ApiError
                && interviewResult.reason.status === 404
            ) {
                setInterviewStatus('not_started');
            } else {
                setInterviewStatus('unavailable');
            }
        }

        void loadApplication();

        return () => controller.abort();
    }, []);

    if (loading) {
        return (
            <main className="candidate-dashboard-state">
                <p role="status">Preparing your space...</p>
            </main>
        );
    }

    if (error || !candidate) {
        return (
            <main className="candidate-dashboard-state">
                <h1>We couldn't open your space.</h1>
                <p role="alert">
                    {error || 'Please try again.'}
                </p>
                <button
                    className="candidate-dashboard-button"
                    onClick={() => window.location.reload()}
                >
                    Try again
                </button>
            </main>
        );
    }

    const firstName = candidate.full_name.trim().split(/\s+/)[0] || 'there';

    const interviewStatusLabels = {
        not_started: 'Not started',
        pending: 'Not started',
        in_progress: 'In progress',
        completed: 'Completed',
        unavailable: 'Status unavailable',
    };

    const interviewLabel = interviewStatusLabels[interviewStatus];


    return (
        <main className="candidate-dashboard" id="overview">
            <div className="candidate-dashboard-container">

                <nav
                    className="candidate-dashboard-navigation"
                    aria-label="Candidate dashboard"
                >
                    <a href="#overview">Overview</a>
                    <a href="#applications">My applications</a>
                    <a href="#profile">My profile</a>
                </nav>

                <section
                    className="candidate-welcome"
                    aria-labelledby="candidate-welcome-title"
                >
                    <span className="candidate-welcome-eyebrow">
                        YOUR SPACE
                    </span>

                    <h1 id="candidate-welcome-title">
                        It's lovely to see you again, {firstName}.
                    </h1>

                    <p>
                        Your journey is yours to shape. Explore your
                        opportunities and take the next step whenever
                        you feel ready.
                    </p>
                </section>

                <div className="candidate-dashboard-grid">
                    <section
                        id="applications"
                        className="candidate-applications"
                        aria-labelledby="candidate-applications-title"
                    >
                        <div className="candidate-section-heading">
                            <div>
                                <span className="candidate-section-eyebrow">
                                    YOUR JOURNEY
                                </span>

                                <h2 id="candidate-applications-title">
                                    Your applications
                                </h2>
                            </div>
                        </div>


                        {position ? (
                            <article className="candidate-application-card">
                                <div className="candidate-application-title">
                                    <div>
                                        <h3>{position.title}</h3>
                                        <p>
                                            {position.department} · {position.level}
                                        </p>
                                    </div>

                                    <span className="candidate-application-tag">
                                        Submitted
                                    </span>
                                </div>

                                <div className="candidate-application-meta">
                                    <div>
                                        <span>Application status</span>
                                        <strong>Submitted</strong>
                                    </div>

                                    <div>
                                        <span>Interview status</span>
                                        <strong>{interviewLabel}</strong>
                                    </div>
                                </div>

                                <Link
                                    className="candidate-dashboard-button"
                                    to="/#opportunities"
                                >
                                    View opportunity
                                    <span aria-hidden="true">→</span>
                                </Link>
                            </article>
                        ) : (
                            <div className="candidate-application-card">
                                <p role={positionError ? 'alert' : 'status'}>
                                    {positionError
                                        ? 'We could not load your application details.'
                                        : 'Loading your application...'}
                                </p>
                            </div>
                        )}

                    </section>

                    <aside className="candidate-reminder">
                        <div
                            className="candidate-reminder-icon"
                            aria-hidden="true"
                        >
                            ✦
                        </div>

                        <h2>A little reminder</h2>

                        <p>
                            You don't need to rush.
                            There's time to explore, prepare,
                            and find an opportunity that feels right.
                        </p>

                        <p>
                            We're glad you're here.
                        </p>
                    </aside>
                </div>

                <section
                    id="profile"
                    className="candidate-profile"
                    aria-labelledby="candidate-profile-title"
                >
                    <div className="candidate-section-heading">
                        <div>
                            <span className="candidate-section-eyebrow">
                                ABOUT YOU
                            </span>

                            <h2 id="candidate-profile-title">
                                Your profile
                            </h2>
                        </div>

                        <span className="candidate-profile-status">
                            {candidate.email_verified
                                ? 'Email verified'
                                : 'Verification pending'}
                        </span>
                    </div>

                    <div className="candidate-profile-grid">
                        <div>
                            <span>Full name</span>
                            <strong>{candidate.full_name}</strong>
                        </div>

                        <div>
                            <span>Email address</span>
                            <strong>{candidate.email}</strong>
                        </div>

                        <div>
                            <span>Profession</span>
                            <strong>{candidate.profession}</strong>
                        </div>

                        <div>
                            <span>Location</span>
                            <strong>{candidate.location}</strong>
                        </div>
                    </div>
                </section>

            </div>
        </main>
    );
}

export default DashboardPage;