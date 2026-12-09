import { useCallback, useEffect, useRef, useState } from 'react';

import type { ReactNode } from 'react';
import type { CandidateProfile } from '../types/candidate';
import type { CandidateAuthStatus } from './CandidateAuthContext';

import { getCandidateProfile, logoutCandidate } from '../api/auth';
import { ApiError } from '../api/client';

import { CandidateAuthContext } from './CandidateAuthContext';

interface CandidateAuthProviderProps {
    children: ReactNode;
}

function CandidateAuthProvider({
    children,
}: CandidateAuthProviderProps) {
    const [status, setStatus] =
        useState<CandidateAuthStatus>('loading');

    const [candidate, setCandidate] =
        useState<CandidateProfile | null>(null);

    const requestVersion = useRef(0);

    const refreshSession = useCallback(async () => {
        const version = ++requestVersion.current;

        try {
            const profile = await getCandidateProfile();

            if (version !== requestVersion.current) {
                return;
            }

            setCandidate(profile);
            setStatus('authenticated');
        } catch (error) {
            if (version !== requestVersion.current) {
                return;
            }

            setCandidate(null);

            if (error instanceof ApiError && error.status === 401) {
                setStatus('guest');
            } else {
                setStatus('error');
            }
        }
    }, []);


    useEffect(() => {
        const controller = new AbortController();
        const version = ++requestVersion.current;

        getCandidateProfile(controller.signal)
            .then((profile) => {
                if (
                    controller.signal.aborted
                    || version !== requestVersion.current
                ) {
                    return;
                }

                setCandidate(profile);
                setStatus('authenticated');
            })
            .catch((error: unknown) => {
                if (
                    controller.signal.aborted
                    || version !== requestVersion.current
                ) {
                    return;
                }

                setCandidate(null);

                if (
                    error instanceof ApiError
                    && error.status === 401
                ) {
                    setStatus('guest');
                } else {
                    setStatus('error');
                }
            });

        return () => controller.abort();
    }, []);


    async function signOut() {
        await logoutCandidate();

        requestVersion.current += 1;
        setCandidate(null);
        setStatus('guest');
    }

    return (
        <CandidateAuthContext.Provider
            value={{
                status,
                candidate,
                refreshSession,
                signOut,
            }}
        >
            {children}
        </CandidateAuthContext.Provider>
    );
}

export default CandidateAuthProvider;