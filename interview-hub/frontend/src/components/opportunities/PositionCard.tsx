import { Link } from 'react-router';

import './PositionCard.css';
import { useCandidateAuth } from '../../context/CandidateAuthContext';

interface PositionCardProps {
    title: string;
    department: string;
    level: string;
    description: string;
    skills: string[];
    questionCount: number;
}

function PositionCard({
    title,
    department,
    level,
    description,
    skills,
    questionCount,
}: PositionCardProps) {
    const { status, refreshSession } = useCandidateAuth();

    return (
        <article className="position-card">

            <div className="position-card-header">
                <div className="position-card-icon">
                    <svg
                        width="26"
                        height="26"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <path d="m8 6-6 6 6 6" />
                        <path d="m16 6 6 6-6 6" />
                        <path d="m14 4-4 16" />
                    </svg>
                </div>

                <div className="position-card-heading">
                    <h3>{title}</h3>
                    <p>{department} · {level}</p>
                </div>

                <span className="position-card-status">
                    Open
                </span>
            </div>

            <p className="position-card-description">
                {description}
            </p>

            <div className="position-card-skills">
                {skills.map((skill) => (
                    <span
                        className="position-card-skill"
                        key={skill}
                    >
                        {skill}
                    </span>
                ))}
            </div>

            <div className="position-card-footer">
                <span className="position-card-question-count">
                    {questionCount} interview questions
                </span>


                {status === 'loading' && (
                    <button
                        type="button"
                        className="position-card-apply"
                        disabled
                    >
                        Checking account...
                    </button>
                )}

                {status === 'error' && (
                    <button
                        type="button"
                        className="position-card-apply"
                        onClick={() => void refreshSession()}
                    >
                        Retry account check
                    </button>
                )}

                {status === 'guest' && (
                    <Link
                        to="/register"
                        className="position-card-apply"
                    >
                        Apply now
                        <span aria-hidden="true">→</span>
                    </Link>
                )}

                {status === 'authenticated' && (
                    <Link
                        to="/dashboard#applications"
                        className="position-card-apply"
                    >
                        View your application
                        <span aria-hidden="true">→</span>
                    </Link>
                )}

            </div>

        </article>
    );
}

export default PositionCard;