import { Routes, Route } from 'react-router';

import PublicLayout from './layouts/PublicLayout';
import LoungePage from './pages/public/LoungePage';
import RegisterPage from './pages/candidate/RegisterPage';
import VerifyEmailPage from './pages/candidate/VerifyEmailPage';
import LoginPage from './pages/candidate/LoginPage';
import DashboardPage from './pages/candidate/DashboardPage';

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
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/dashboard" element={<DashboardPage />} />
                </Route>
            </Routes>
        </>
    );
}

export default App;