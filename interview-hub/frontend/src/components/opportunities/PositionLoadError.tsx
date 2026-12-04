import './PositionStates.css';

interface PositionLoadErrorProps {
    onRetry: () => void;
}

function PositionLoadError({
    onRetry,
}: PositionLoadErrorProps) {

    return (
        <div className="position-load-error">

            <div className="position-error-icon">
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
                    <path d="m3 3 18 18" />
                    <path d="M2 8a16 16 0 0 1 4-2.5" />
                    <path d="M9 4.5A16 16 0 0 1 22 8" />
                    <path d="M5 12a11 11 0 0 1 4-2" />
                    <path d="M13 10a11 11 0 0 1 6 2" />
                    <path d="M9 16a5 5 0 0 1 6 0" />
                    <circle cx="12" cy="20" r="0.5" />
                </svg>
            </div>

            <div role="status">
                <h3>Unable to load opportunities</h3>

                <p>
                    We couldn't retrieve the available position.
                    Please try again.
                </p>
            </div>

            <button
                type="button"
                className="position-retry-button"
                onClick={onRetry}
            >
                <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                >
                    <path d="M20 7v5h-5" />
                    <path d="M4 17v-5h5" />
                    <path d="M6 7a7 7 0 0 1 12-1l2 6" />
                    <path d="M18 17a7 7 0 0 1-12 1l-2-6" />
                </svg>

                Try again
            </button>

        </div>
    );
}

export default PositionLoadError;