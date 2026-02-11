import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { isLoggedIn, getUser } from '../utils/auth';
import StudentDashboard from './StudentDashboard';
import TutorDashboard from './TutorDashboard';

interface DashboardProps {
  user?: any;
}

function Dashboard({ user }: DashboardProps) {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(user);

  useEffect(() => {
    if (!isLoggedIn()) {
      navigate('/login');
      return;
    }

    // Get user from props or localStorage
    const userData = user || getUser();
    setCurrentUser(userData);
  }, [navigate, user]);

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Route to appropriate dashboard based on user type
  const userType = currentUser.userType;

  if (userType === 'tutor') {
    return <TutorDashboard user={currentUser} />;
  } else if (userType === 'student') {
    return <StudentDashboard user={currentUser} />;
  } else if (userType === 'both') {
    // Users who are both student and tutor, default to tutor dashboard
    
    return <TutorDashboard user={currentUser} />;
  }

  // Fallback to student dashboard
  return <StudentDashboard user={currentUser} />;
}

export default Dashboard;
