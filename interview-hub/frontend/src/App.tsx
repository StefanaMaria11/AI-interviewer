import { Routes, Route } from 'react-router';

import PublicLayout from './layouts/PublicLayout';
import LoungePage from './pages/public/LoungePage';
import RegisterPage from './pages/candidate/RegisterPage';
import VerifyEmailPage from './pages/candidate/VerifyEmailPage';

import ScrollToTop from './components/navigation/ScrollToTop';

import './App.css';

function App() {

    return (
        <>
            <ScrollToTop />

            <Routes>
                <Route element={<PublicLayout />}>
                    <Route path="/" element={<LoungePage />} />
                    <Route path="/register" element={<RegisterPage />} />
                    <Route path="/verify-email" element={<VerifyEmailPage />} />
                </Route>
            </Routes>
        </>
    );
}

export default App;