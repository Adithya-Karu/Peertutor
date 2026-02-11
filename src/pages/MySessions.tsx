import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SessionCard from '../components/SessionCard';
import { Star } from 'lucide-react';
import { isLoggedIn, getUser } from '../utils/auth';
import { sessionsAPI } from '../utils/api';

interface Session {
  id: string;
  date: string;
  time: string;
  with?: string;
  studentName?: string;
  tutorName?: string;
  subject: string;
  status: string;
  duration?: number;
  notes?: string;
  review?: {
    rating: number;
    comment: string;
    createdAt: string;
  };
}

function MySessions() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [userRole, setUserRole] = useState<'student' | 'tutor' | 'both'>('student');
  const [autoCompleteMessage, setAutoCompleteMessage] = useState('');

  useEffect(() => {
    if (!isLoggedIn()) {
      navigate('/login');
      return;
    }

    // Get user role
    const user = getUser();
    if (user) {
      setUserRole(user.userType as 'student' | 'tutor' | 'both');
    }

    fetchSessions();
  }, [navigate]);

  // Auto-completion check every 5 minutes
  useEffect(() => {
    const autoCompleteInterval = setInterval(async () => {
      try {
        console.log('Running periodic session auto-completion check...');
        const response = await sessionsAPI.getUserSessions();
        
        if (response.success) {
          const now = new Date();
        const sessionsToComplete = response.sessions.filter((session: Session) => {
            
            const sessionDateTime = new Date(`${session.date}T${session.time}`);
            const sessionDuration = session.duration || 60;
            const sessionEndTime = new Date(sessionDateTime.getTime() + (sessionDuration * 60000));
            
            // Auto-complete 15 minutes after session ends
            const autoCompleteDelay = 15 * 60 * 1000;
            return now.getTime() > (sessionEndTime.getTime() + autoCompleteDelay);
          });

          if (sessionsToComplete.length > 0) {
            console.log(`Auto-completing ${sessionsToComplete.length} sessions`);
            setAutoCompleteMessage(`Auto-completed ${sessionsToComplete.length} finished session${sessionsToComplete.length > 1 ? 's' : ''}`);
            
            for (const session of sessionsToComplete) {
              await sessionsAPI.updateSessionStatus(session.id, 'completed');
            }
            
            // Hide message after 5 seconds
            setTimeout(() => setAutoCompleteMessage(''), 5000);
            
            // Refresh the page data
            fetchSessions();
          }
        }
      } catch (err) {
        console.error('Auto-completion check failed:', err);
      }
    }, 5 * 60 * 1000); // Check every 5 minutes

    return () => clearInterval(autoCompleteInterval);
  }, []);

  const fetchSessions = async () => {
    try {
      setLoading(true);
      setError('');
      
      const response = await sessionsAPI.getUserSessions();
      
      if (response.success) {
        let sessions = response.sessions;
        
        // Auto-complete sessions that are past their end time
        const now = new Date();
        const sessionsToComplete = sessions.filter((session: Session) => {
          if (session.status !== 'upcoming') return false;
          
          // Calculate session end time
          const sessionDateTime = new Date(`${session.date}T${session.time}`);
          const sessionDuration = session.duration || 60; // Default 60 minutes
          const sessionEndTime = new Date(sessionDateTime.getTime() + (sessionDuration * 60000));
          
          // Auto-complete if session ended more than 15 minutes ago
          const autoCompleteDelay = 15 * 60 * 1000; // 15 minutes in milliseconds
          return now.getTime() > (sessionEndTime.getTime() + autoCompleteDelay);
        });

        // Auto-complete eligible sessions
        if (sessionsToComplete.length > 0) {
          console.log(`Auto-completing ${sessionsToComplete.length} sessions`);
          setAutoCompleteMessage(`Auto-completed ${sessionsToComplete.length} finished session${sessionsToComplete.length > 1 ? 's' : ''}`);
          
          for (const session of sessionsToComplete) {
            try {
              await sessionsAPI.updateSessionStatus(session.id, 'completed');
              console.log(`Auto-completed session ${session.id}`);
            } catch (err) {
              console.error(`Failed to auto-complete session ${session.id}:`, err);
            }
          }
          
          // Hide message after 5 seconds
          setTimeout(() => setAutoCompleteMessage(''), 5000);
          
          // Refetch sessions to get updated statuses
          const updatedResponse = await sessionsAPI.getUserSessions();
          if (updatedResponse.success) {
            sessions = updatedResponse.sessions;
          }
        }

        setSessions(sessions);
      } else {
        setError('Failed to load sessions');
      }
    } catch (err) {
      console.error('Error fetching sessions:', err);
      setError(err instanceof Error ? err.message : 'Failed to load sessions');
      // Fallback to empty sessions 
      setSessions([]);
    } finally {
      setLoading(false);
    }
  };

  const handleRate = (sessionId: string) => {
    setSelectedSessionId(sessionId);
    setShowRatingModal(true);
    setRating(0);
    setReview('');
  };

  const handleSubmitRating = async () => {
    if (rating === 0) {
      alert('Please select a rating');
      return;
    }

    if (!selectedSessionId) return;

    setSubmitting(true);

    try {
      const response = await sessionsAPI.submitReview(selectedSessionId, rating, review);
      
      if (response.success) {
        setShowRatingModal(false);
        alert('Thank you for your feedback!');
        setRating(0);
        setReview('');
        setSelectedSessionId(null);
        
        // Refresh sessions to show updated review
        fetchSessions();
      } else {
        alert('Failed to submit review. Please try again.');
      }
    } catch (err) {
      console.error('Error submitting review:', err);
      alert('Error submitting review. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAcceptSession = async (sessionId: number | string) => {
    try {
      const response = await sessionsAPI.acceptSession(String(sessionId));
      
      if (response.success) {
        alert('Session accepted successfully!');
        fetchSessions(); // Refresh sessions list
      } else {
        alert('Failed to accept session. Please try again.');
      }
    } catch (err) {
      console.error('Error accepting session:', err);
      alert('Error accepting session. Please try again.');
    }
  };

  const handleRejectSession = async (sessionId: number | string) => {
    try {
      const response = await sessionsAPI.rejectSession(String(sessionId));
      
      if (response.success) {
        alert('Session rejected.');
        fetchSessions(); // Refresh sessions list
      } else {
        alert('Failed to reject session. Please try again.');
      }
    } catch (err) {
      console.error('Error rejecting session:', err);
      alert('Error rejecting session. Please try again.');
    }
  };

  const handleCompleteSession = async (sessionId: number | string) => {
    try {
      const response = await sessionsAPI.updateSessionStatus(String(sessionId), 'completed');
      
      if (response.success) {
        alert('Session marked as complete!');
        fetchSessions(); // Refresh sessions list
      } else {
        alert('Failed to complete session. Please try again.');
      }
    } catch (err) {
      console.error('Error completing session:', err);
      alert('Error completing session. Please try again.');
    }
  };

  // Transform sessions for display
  const transformedSessions = sessions.map(session => ({
    id: session.id,
    date: session.date,
    time: session.time,
    with: session.tutorName || session.studentName || 'Unknown',
    subject: session.subject,
    status: session.status,
    duration: session.duration,
    notes: session.notes,
    review: session.review
  }));

  const upcomingSessions = transformedSessions.filter(s => s.status === 'upcoming' || s.status === 'pending');
  const completedSessions = transformedSessions.filter(s => s.status === 'completed');

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Loading sessions...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-4xl font-bold text-gray-800 mb-8">My Sessions</h1>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
            {error}
            <button
              onClick={fetchSessions}
              className="ml-4 text-red-800 underline hover:text-red-900"
            >
              Try Again
            </button>
          </div>
        )}

        {autoCompleteMessage && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-6 flex items-center gap-2">
            <span className="text-green-600">✓</span>
            {autoCompleteMessage}
          </div>
        )}

        <div className="mb-12">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Upcoming Sessions</h2>
          {upcomingSessions.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {upcomingSessions.map(session => (
                <SessionCard 
                  key={session.id} 
                  session={session}
                  userRole={userRole === 'both' ? 'tutor' : userRole}
                  onAccept={handleAcceptSession}
                  onReject={handleRejectSession}
                  onComplete={handleCompleteSession}
                />
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow-md p-8 text-center">
              <p className="text-gray-500">No upcoming sessions</p>
              <button
                onClick={() => navigate('/find-tutors')}
                className="mt-4 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Book a Session
              </button>
            </div>
          )}
        </div>

        <div>
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Completed Sessions</h2>
          {completedSessions.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {completedSessions.map(session => (
                <SessionCard
                  key={session.id}
                  session={session}
                  userRole={userRole === 'both' ? 'student' : userRole}
                  onRate={session.review || userRole !== 'student' ? undefined : () => handleRate(session.id)}
                />
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow-md p-8 text-center">
              <p className="text-gray-500">No completed sessions yet</p>
            </div>
          )}
        </div>
      </div>

      {showRatingModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full">
            <h3 className="text-2xl font-bold text-gray-800 mb-4">Rate Your Session</h3>

            <div className="mb-4">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Your Rating
              </label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map(star => (
                  <button
                    key={star}
                    onClick={() => setRating(star)}
                    className="focus:outline-none"
                  >
                    <Star
                      size={32}
                      className={star <= rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-4">
              <label htmlFor="review" className="block text-sm font-semibold text-gray-700 mb-2">
                Your Review (Optional)
              </label>
              <textarea
                id="review"
                value={review}
                onChange={(e) => setReview(e.target.value)}
                rows={4}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Share your experience..."
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleSubmitRating}
                disabled={submitting}
                className="flex-1 bg-blue-600 text-white py-2 rounded-lg font-bold hover:bg-blue-700 transition-colors disabled:bg-blue-300"
              >
                {submitting ? 'Submitting...' : 'Submit Review'}
              </button>
              <button
                onClick={() => setShowRatingModal(false)}
                disabled={submitting}
                className="flex-1 bg-gray-200 text-gray-700 py-2 rounded-lg font-bold hover:bg-gray-300 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default MySessions;
