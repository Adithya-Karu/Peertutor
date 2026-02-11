import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, LogOut, UserCircle } from 'lucide-react';
import { logout } from '../utils/auth';

interface NavbarProps {
  user?: any;
  setUser?: (user: any) => void;
}

function Navbar({ user, setUser }: NavbarProps) {
  const navigate = useNavigate();
  const userName = user?.name || 'Guest';
  const userRole = user?.userType;

  const handleLogout = () => {
    logout();
    localStorage.removeItem('sessions');
    if (setUser) setUser(null);
    navigate('/');
  };

  return (
    <nav className="bg-blue-600 text-white shadow-lg">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 text-xl font-bold hover:text-blue-100">
            <BookOpen size={28} />
            <span>Peer Tutoring</span>
          </Link>

          <div className="flex items-center gap-6">
            {user ? (
              <>
                <Link to="/dashboard" className="hover:text-blue-100">
                  Dashboard
                </Link>
                <Link to="/my-sessions" className="hover:text-blue-100">
                  My Sessions
                </Link>
                {['student', 'both'].includes(userRole) && (
                  <Link to="/find-tutors" className="hover:text-blue-100">
                    Find Tutors
                  </Link>
                )}
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1 hover:text-blue-100"
                >
                  <LogOut size={18} />
                  Logout
                </button>
                <Link 
                  to="/profile" 
                  className="hover:text-blue-100 p-1 hover:bg-blue-700 rounded-full transition-colors"
                  title="Profile"
                >
                  <UserCircle size={28} />
                </Link>
              </>
            ) : (
              <>
                <Link to="/login" className="hover:text-blue-100">
                  Log In
                </Link>
                <Link
                  to="/signup"
                  className="bg-white text-blue-600 px-4 py-2 rounded-lg font-semibold hover:bg-blue-50"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
