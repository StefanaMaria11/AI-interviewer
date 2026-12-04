import { useEffect, useState } from 'react';

import loungeHero from '../../assets/images/lounge-hero.webp';

import PositionCard from '../../components/opportunities/PositionCard';
import PositionCardSkeleton from '../../components/opportunities/PositionCardSkeleton';
import PositionLoadError from '../../components/opportunities/PositionLoadError';
import AboutSection from '../../components/lounge/AboutSection';
import InterviewProcess from '../../components/lounge/InterviewProcess';

import { getCurrentPosition } from '../../api/positions';

import type { PositionResponse } from '../../types/position';

import './LoungePage.css';

function LoungePage() {
    const [position, setPosition] = useState<PositionResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [requestVersion, setRequestVersion] = useState(0);

    function retryLoadPosition() {
        setPosition(null);
        setError(false);
        setLoading(true);
        setRequestVersion((version) => version + 1);
    }

    useEffect(() => {
        const controller = new AbortController();

        async function loadPosition() {
            try {
                const data = await getCurrentPosition(
                    controller.signal
                );

                if (!controller.signal.aborted) {
                    setPosition(data);
                }
            } catch {
                if (!controller.signal.aborted) {
                    setError(true);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        void loadPosition();

        return () => controller.abort();
    }, [requestVersion]);

    return (
        <main className="lounge">

            <section className="lounge-hero">

                <img
                    className="lounge-hero-image"
                    src={loungeHero}
                    alt=""
                />

                <div className="lounge-hero-content">
                    <span className="lounge-eyebrow">
                        Welcome to InterviewHub
                    </span>

                    <h1>
                        Your potential is more than a resume.
                    </h1>

                    <p>
                        A new approach to technical interviews.
                        Share your experience, show how you think
                        and take the next step in your career.
                    </p>

                    <a
                        href="#opportunities"
                        className="lounge-primary-button"
                    >
                        Explore opportunities
                        <span aria-hidden="true">→</span>
                    </a>
                </div>

            </section>

            <section
                id="opportunities"
                className="lounge-opportunities"
            >
                <h2>Find your next opportunity.</h2>

                <p>
                    Explore our current opening and take
                    the next step in your career.
                </p>

                {loading && (
                    <PositionCardSkeleton />
                )}

                {error && (
                    <PositionLoadError onRetry={retryLoadPosition} />
                )}

                {position && (
                    <>
                        <PositionCard
                            title={position.title}
                            department={position.department}
                            level={position.level}
                            description={position.description}
                            skills={position.skills}
                            questionCount={position.question_count}
                        />

                        {position.is_demo && (
                            <p className="lounge-demo-note">
                                This position is part of the
                                InterviewHub demonstration.
                            </p>
                        )}
                    </>
                )}
            </section>

            <AboutSection />
            <InterviewProcess />

        </main>
    );
}

export default LoungePage;