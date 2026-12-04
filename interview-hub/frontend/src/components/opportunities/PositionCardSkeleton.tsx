import './PositionStates.css';

function PositionCardSkeleton() {

    return (
        <div
            className="position-skeleton"
            role="status"
            aria-label="Loading available opportunities"
        >
            <div className="position-skeleton-header">
                <div className="skeleton-block skeleton-icon" />

                <div className="position-skeleton-heading">
                    <div className="skeleton-block skeleton-title" />
                    <div className="skeleton-block skeleton-subtitle" />
                </div>

                <div className="skeleton-block skeleton-status" />
            </div>

            <div className="position-skeleton-description">
                <div className="skeleton-block skeleton-line" />
                <div className="skeleton-block skeleton-line-short" />
            </div>

            <div className="position-skeleton-skills">
                <div className="skeleton-block skeleton-skill" />
                <div className="skeleton-block skeleton-skill" />
                <div className="skeleton-block skeleton-skill" />
            </div>

            <div className="position-skeleton-footer">
                <div className="skeleton-block skeleton-count" />
                <div className="skeleton-block skeleton-button" />
            </div>
        </div>
    );
}

export default PositionCardSkeleton;