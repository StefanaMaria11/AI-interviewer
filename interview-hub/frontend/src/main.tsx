import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';

import App from './App';
import CandidateAuthProvider from './context/CandidateAuthProvider';

import './index.css';

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <BrowserRouter>
            <CandidateAuthProvider>
                <App />
            </CandidateAuthProvider>
        </BrowserRouter>
    </StrictMode>
);