import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Search, Users, BookOpen } from 'lucide-react';
import { sessionsAPI, tutorsAPI } from '../utils/api';

interface Session {
  id: string;
  date: string;
  time: string;
  tutorName?: string;
  subject: string;
  status: string;
  duration?: number;
}

interface StudentDashboardProps {
  user: any;
}

function StudentDashboard({ user }: StudentDashboardProps) {
  const [upcomingSessions, setUpcomingSessions] = useState<Session[]>([]);
  const [completedSessionsCount, setCompletedSessionsCount] = useState(0);
  const [availableTutorsCount, setAvailableTutorsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError('');

      // Fetch user's sessions
      const sessionsResponse = await sessionsAPI.getUserSessions();
      
      if (sessionsResponse.success) {
        const sessions = sessionsResponse.sessions;
        const upcoming = sessions.filter((s: Session) => s.status === 'upcoming');
        const completed = sessions.filter((s: Session) => s.status === 'completed');
        
        setUpcomingSessions(upcoming);
        setCompletedSessionsCount(completed.length);
      }

      // Fetch available tutors count
      try {
        const tutorsResponse = await tutorsAPI.getTutors();
        if (tutorsResponse.success) {
          setAvailableTutorsCount(tutorsResponse.tutors.length);
        }
      } catch (tutorErr) {
        console.error('Failed to fetch tutors count:', tutorErr);
        setAvailableTutorsCount(0);
      }

    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      setError(err instanceof Error ? err.message : 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">
            Welcome back, {user?.name || 'Student'}!
          </h1>
          <p className="text-gray-600 text-lg">
            Ready to learn something new today?
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
            {error}
            <button
              onClick={fetchDashboardData}
              className="ml-4 text-red-800 underline hover:text-red-900"
            >
              Retry
            </button>
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-center gap-3 mb-2">
              <Calendar size={32} className="text-blue-600" />
              <div>
                <p className="text-3xl font-bold text-gray-800">{upcomingSessions.length}</p>
                <p className="text-gray-600">Upcoming Sessions</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-center gap-3 mb-2">
              <Users size={32} className="text-green-600" />
              <div>
                <p className="text-3xl font-bold text-gray-800">{availableTutorsCount}</p>
                <p className="text-gray-600">Available Tutors</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-center gap-3 mb-2">
              <BookOpen size={32} className="text-purple-600" />
              <div>
                <p className="text-3xl font-bold text-gray-800">{completedSessionsCount}</p>
                <p className="text-gray-600">Completed Sessions</p>
              </div>
            </div>
          </div>
        </div>

        {/* Upcoming Sessions */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Upcoming Sessions</h2>

          {upcomingSessions.length > 0 ? (
            <div className="space-y-3">
              {upcomingSessions.slice(0, 5).map(session => (
                <div
                  key={session.id}
                  className="border border-blue-200 rounded-lg p-4 bg-blue-50 hover:bg-blue-100 transition-colors"
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="font-bold text-gray-800 text-lg">{session.subject}</h3>
                      <p className="text-sm text-gray-600 mt-1">
                        <span className="font-medium">Tutor:</span> {session.tutorName || 'TBD'}
                      </p>
                      <p className="text-sm text-gray-600">
                        <span className="font-medium">When:</span> {new Date(session.date).toLocaleDateString()} at {session.time}
                        {session.duration && ` (${session.duration} min)`}
                      </p>
                    </div>
                    <span className="bg-blue-600 text-white px-4 py-2 rounded-full text-sm font-semibold">
                      Upcoming
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <BookOpen size={64} className="mx-auto text-gray-300 mb-4" />
              <p className="text-gray-500 text-lg mb-4">No upcoming sessions</p>
              <Link
                to="/find-tutors"
                className="inline-block bg-blue-600 text-white px-8 py-3 rounded-lg hover:bg-blue-700 transition-colors font-semibold"
              >
                Book Your First Session
              </Link>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4 flex-wrap">
          <Link
            to="/find-tutors"
            className="bg-blue-600 text-white px-6 py-3 rounded-lg font-bold hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <Search size={20} />
            Find Tutors
          </Link>

          <Link
            to="/my-sessions"
            className="bg-white border-2 border-blue-600 text-blue-600 px-6 py-3 rounded-lg font-bold hover:bg-blue-50 transition-colors flex items-center gap-2"
          >
            <Calendar size={20} />
            View All Sessions
          </Link>
        </div>
      </div>
    </div>
  );
}

export default StudentDashboard;
