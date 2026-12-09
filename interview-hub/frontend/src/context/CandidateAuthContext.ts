import { createContext, useContext } from 'react';

import type { CandidateProfile } from '../types/candidate';

export type CandidateAuthStatus =
    | 'loading'
    | 'authenticated'
    | 'guest'
    | 'error';

export interface CandidateAuthContextValue {
    status: CandidateAuthStatus;
    candidate: CandidateProfile | null;
    refreshSession: () => Promise<void>;
    signOut: () => Promise<void>;
}

export const CandidateAuthContext =
    createContext<CandidateAuthContextValue | null>(null);

export function useCandidateAuth(): CandidateAuthContextValue {
    const context = useContext(CandidateAuthContext);

    if (context === null) {
        throw new Error(
            'useCandidateAuth must be used inside CandidateAuthProvider'
        );
    }

    return context;
}