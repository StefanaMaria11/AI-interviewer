import './AboutSection.css';

function AboutSection() {

    return (
        <section
            className="about-section"
            aria-labelledby="about-heading"
        >
            <div className="about-container">

                <div className="about-heading">
                    <span className="about-eyebrow">
                        Our approach
                    </span>

                    <h2 id="about-heading">
                        Technology with a human purpose.
                    </h2>

                    <p>
                        InterviewHub combines artificial intelligence
                        with a thoughtful interview experience, giving
                        you the space to demonstrate your knowledge,
                        curiosity and potential.
                    </p>
                </div>

                <div className="about-features">

                    <article className="about-feature">
                        <span className="about-feature-icon">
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

                        <h3>A conversation, not an exam</h3>

                        <p>
                            Express your ideas in your own words,
                            one question at a time.
                        </p>
                    </article>

                    <article className="about-feature">
                        <span className="about-feature-icon">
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
                                <circle cx="12" cy="12" r="9" />
                                <path d="M12 7v5l3 2" />
                            </svg>
                        </span>

                        <h3>Room to think</h3>

                        <p>
                            Five questions and up to one hour to reflect,
                            organize your thoughts and express your ideas.
                        </p>
                    </article>

                    <article className="about-feature">
                        <span className="about-feature-icon">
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
                                <circle cx="9" cy="7" r="3" />
                                <path d="M3 21v-3a6 6 0 0 1 12 0v3" />
                                <path d="M16 4a3 3 0 0 1 0 6" />
                                <path d="M17 14a5 5 0 0 1 4 5v2" />
                            </svg>
                        </span>

                        <h3>Human-led decisions</h3>

                        <p>
                            AI facilitates the interview.
                            People remain responsible for
                            reviewing your responses.
                        </p>
                    </article>

                </div>

            </div>
        </section>
    );
}

export default AboutSection;