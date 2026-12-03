import { Outlet } from 'react-router';

import Navbar from '../components/navigation/Navbar';
import Footer from '../components/navigation/Footer';

function PublicLayout() {

    return (
        <div className="public-layout">
            <Navbar />
            <Outlet />
            <Footer />
        </div>
    );
}

export default PublicLayout;