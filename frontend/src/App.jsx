import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Login from './components/Login';
import Register from './components/Register';
import Account from './components/Account';
import SifremiUnuttum from './components/SifremiUnuttum';
import SifreSifirla from './components/SifreSifirla';
import Home from './components/Home';
import Search from './components/Search';
import ContentDetail from './components/ContentDetail';
import ListDetail from './components/ListDetail';
import Library from './components/Library';

import './App.css';

const ProtectedRoute = ({ children }) => {
    const token = localStorage.getItem('token');
    return token ? children : <Navigate to="/login" replace />;
};

function App() {
    return (
        <Router>
            <Toaster
                position="top-center"
                reverseOrder={false}
                toastOptions={{
                    duration: 3000,
                    style: {
                        borderRadius: '10px',
                        background: '#333',
                        color: '#fff',
                    },
                }}
            />
            <Routes>
                <Route
                    path="/"
                    element={<Navigate to="/login" replace />}
                />

                <Route
                    path="/home"
                    element={
                        <ProtectedRoute>
                            <Home />
                        </ProtectedRoute>
                    }
                />

                <Route path="/login" element={<div className="auth-page"><Login /></div>} />
                <Route path="/register" element={<div className="auth-page"><Register /></div>} />
                <Route path="/sifremiunuttum" element={<div className="auth-page"><SifremiUnuttum /></div>} />
                <Route path="/reset-password/:token" element={<div className="auth-page"><SifreSifirla /></div>} />

                <Route
                    path="/search"
                    element={
                        <ProtectedRoute>
                            <Search />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/content/:id"
                    element={
                        <ProtectedRoute>
                            <ContentDetail />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/lists/:id"
                    element={
                        <ProtectedRoute>
                            <ListDetail />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/profile/:userId"
                    element={
                        <ProtectedRoute>
                            <Account />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/account"
                    element={
                        <ProtectedRoute>
                            <Account />
                        </ProtectedRoute>
                    }
                />

                <Route path="/library" element={<ProtectedRoute><Library /></ProtectedRoute>} />

            </Routes>
        </Router>
    );
}

export default App;