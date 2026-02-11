import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Signup from './pages/Signup';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import FindTutors from './pages/FindTutors';
import MySessions from './pages/MySessions';
import Profile from './pages/Profile';
import Chat from './pages/Chat';
import VideoCall from './pages/VideoCall';
import { NotificationProvider } from './components/NotificationSystem';
import { getCurrentUser } from './utils/auth';

function App() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = () => {
      const currentUser = getCurrentUser();
      setUser(currentUser);
      setLoading(false);
    };

    checkAuth();

    // Listen for storage changes (user login/logout in another tab)
    const handleStorageChange = () => {
      checkAuth();
    };

    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <NotificationProvider>
      <Router>
        <div className="min-h-screen bg-gray-50">
          <Navbar user={user} setUser={setUser} />
          <Routes>
            <Route 
              path="/" 
              element={user ? <Navigate to="/dashboard" /> : <Home />} 
            />
            <Route 
              path="/signup" 
              element={user ? <Navigate to="/dashboard" /> : <Signup setUser={setUser} />} 
            />
            <Route 
              path="/login" 
              element={user ? <Navigate to="/dashboard" /> : <Login setUser={setUser} />} 
            />
            <Route 
              path="/dashboard" 
              element={user ? <Dashboard user={user} /> : <Navigate to="/login" />} 
            />
            <Route 
              path="/find-tutors" 
              element={user ? <FindTutors user={user} /> : <Navigate to="/login" />} 
            />
            <Route 
              path="/my-sessions" 
              element={user ? <MySessions user={user} /> : <Navigate to="/login" />} 
            />
            <Route 
              path="/profile" 
              element={user ? <Profile user={user} /> : <Navigate to="/login" />} 
            />
            <Route 
              path="/chat/:sessionId" 
              element={user ? <Chat /> : <Navigate to="/login" />} 
            />
            <Route 
              path="/video/:sessionId" 
              element={user ? <VideoCall /> : <Navigate to="/login" />} 
            />
            <Route path="*" element={user ? <Navigate to="/dashboard" /> : <Navigate to="/" />} />
          </Routes>
        </div>
      </Router>
    </NotificationProvider>
  );
}

export default App;
