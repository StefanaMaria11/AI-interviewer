import { Routes, Route } from 'react-router';

import PublicLayout from './layouts/PublicLayout';
import LoungePage from './pages/public/LoungePage';

import './App.css';

function App() {

    return (
        <Routes>
            <Route element={<PublicLayout />}>
                <Route path="/" element={<LoungePage />} />
            </Route>
        </Routes>
    );
}

export default App;