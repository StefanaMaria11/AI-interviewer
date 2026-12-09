import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router';

function ScrollToTop() {
    const { pathname, hash } = useLocation();

    useLayoutEffect(() => {
        if (hash) {
            const target = document.getElementById(
                decodeURIComponent(hash.slice(1))
            );

            if (target) {
                target.scrollIntoView({
                    behavior: 'auto',
                    block: 'start',
                });
            }

            return;
        }

        window.scrollTo({
            top: 0,
            left: 0,
            behavior: 'instant',
        });
    }, [pathname, hash]);

    return null;
}

export default ScrollToTop;