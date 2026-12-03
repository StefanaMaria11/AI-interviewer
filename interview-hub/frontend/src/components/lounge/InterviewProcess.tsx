import './InterviewProcess.css';

const interviewSteps = [
    {
        title: 'Create your profile',
        description: 'Apply for the available position and tell us a little about yourself.',
        icon: (
            <>
                <circle cx="10" cy="7" r="3" />
                <path d="M4 21v-3a6 6 0 0 1 12 0v3" />
                <path d="M19 8v6M16 11h6" />
            </>
        ),
    },
    {
        title: 'Verify your email',
        description: 'Confirm your email address to securely access your candidate dashboard.',
        icon: (
            <>
                <rect x="3" y="4" width="18" height="14" rx="2" />
                <path d="m3 6 9 6 9-6" />
                <path d="m15 19 2 2 5-5" />
            </>
        ),
    },
    {
        title: 'Start your interview',
        description: 'Answer five questions covering your background, motivation, experience, technical knowledge and problem-solving skills.',
        icon: (
            <>
                <path d="M3 4h13v10H8l-5 4V4Z" />
                <path d="M19 8h2v13l-5-4h-5" />
            </>
        ),
    },
    {
        title: 'Complete your interview',
        description: 'Your submitted responses become available to authorized human reviewers.',
        icon: (
            <>
                <circle cx="12" cy="12" r="9" />
                <path d="m8 12 3 3 5-6" />
            </>
        ),
    },
];

const interviewInformation = [
    {
        title: '60 minutes',
        description: 'Maximum interview duration',
        icon: (
            <>
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
            </>
        ),
    },
    {
        title: '5 questions',
        description: 'One question at a time',
        icon: (
            <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l2-5a8.5 8.5 0 1 1 15-3.5Z" />
        ),
    },
    {
        title: 'One attempt',
        description: 'Per registered candidate',
        icon: (
            <>
                <path d="M5 3h10l4 4v14H5Z" />
                <path d="M14 3v5h5" />
                <path d="m8 14 2 2 5-5" />
            </>
        ),
    },
    {
        title: 'Emergency recovery',
        description: 'Reconnect only in case of technical difficulties.',
        icon: (
            <>
                <path d="M20 7v5h-5" />
                <path d="M4 17v-5h5" />
                <path d="M6 7a7 7 0 0 1 12-1l2 6" />
                <path d="M18 17a7 7 0 0 1-12 1l-2-6" />
            </>
        ),
    },
];

function InterviewProcess() {

    return (
        <section
            id="how-it-works"
            className="interview-process"
            aria-labelledby="process-heading"
        >
            <div className="process-container">

                <div className="process-heading">
                    <span className="process-eyebrow">
                        Your interview journey
                    </span>

                    <h2 id="process-heading">
                        Know what to expect.
                    </h2>

                    <p>
                        From your first application to your completed
                        interview, we'll guide you through each step.
                    </p>
                </div>

                <ol className="process-steps">
                    {interviewSteps.map((step, index) => (
                        <li
                            className="process-step"
                            key={step.title}
                        >
                            <span className="process-step-icon">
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
                                    {step.icon}
                                </svg>
                            </span>

                            <div className="process-step-content">
                                <h3>{step.title}</h3>
                                <p>{step.description}</p>
                            </div>

                            <span
                                className="process-step-number"
                                aria-hidden="true"
                            >
                                {String(index + 1).padStart(2, '0')}
                            </span>
                        </li>
                    ))}
                </ol>

                <div className="process-information">
                    <h3>Before you begin</h3>

                    <div className="process-information-grid">
                        {interviewInformation.map((item) => (
                            <div
                                className="process-information-item"
                                key={item.title}
                            >
                                <svg
                                    width="20"
                                    height="20"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.7"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                >
                                    {item.icon}
                                </svg>

                                <div>
                                    <h4>{item.title}</h4>
                                    <p>{item.description}</p>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="process-notice">
                        <svg
                            width="22"
                            height="22"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <circle cx="12" cy="12" r="9" />
                            <path d="M12 11v5" />
                            <path d="M12 7h.01" />
                        </svg>

                        <div>
                            <h4>Prepare for an uninterrupted interview</h4>

                            <p>
                                Please make sure you have a stable internet
                                connection and enough uninterrupted time
                                before starting your interview.
                            </p>

                            <p>
                                The interview must be completed in a single
                                session. Intentionally leaving or pausing
                                the interview is not permitted.
                            </p>

                            <p>
                                If unexpected technical difficulties occur,
                                you can reconnect without losing your
                                submitted answers. However, the one-hour
                                time limit will continue to run and will
                                not reset.
                            </p>
                        </div>
                    </div>
                </div>

            </div>
        </section>
    );
}

export default InterviewProcess;