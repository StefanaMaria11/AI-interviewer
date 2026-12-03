import loungeHero from '../../assets/images/lounge-hero.webp';

import './LoungePage.css';
import PositionCard from '../../components/opportunities/PositionCard';
import AboutSection from '../../components/lounge/AboutSection';
import InterviewProcess from '../../components/lounge/InterviewProcess';

function LoungePage() {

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

                <PositionCard
                    title="Junior Software Engineer"
                    department="Engineering"
                    level="Entry level"
                    description="We're looking for curious minds who enjoy solving problems, learning new technologies and building meaningful software."
                    skills={[
                        'Python',
                        'Software development',
                        'Problem solving',
                    ]}
                    questionCount={5}
                />

                <p className="lounge-demo-note">
                    This position is part of the InterviewHub demonstration.
                </p>
            </section>
            <AboutSection />
            <InterviewProcess />
        </main>
    );
}

export default LoungePage;