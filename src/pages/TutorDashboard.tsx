import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Users, DollarSign, BookOpen, Star, Plus, Edit, Trash2, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { sessionsAPI, tutoringAdsAPI } from '../utils/api';
import CreateAdModal from '../components/CreateAdModal';

interface Session {
  id: string;
  date: string;
  time: string;
  studentName?: string;
  subject: string;
  status: string;
  duration?: number;
  price?: number;
}

interface TutorDashboardProps {
  user: any;
}

function TutorDashboard({ user }: TutorDashboardProps) {
  const [upcomingSessions, setUpcomingSessions] = useState<Session[]>([]);
  const [completedSessionsCount, setCompletedSessionsCount] = useState(0);
  const [totalStudents, setTotalStudents] = useState(0);
  const [totalEarnings, setTotalEarnings] = useState(0);
  const [averageRating, setAverageRating] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tutoringAds, setTutoringAds] = useState<any[]>([]);
  const [showCreateAdModal, setShowCreateAdModal] = useState(false);
  const [editingAd, setEditingAd] = useState<any>(null);

  useEffect(() => {
    fetchDashboardData();
    fetchTutoringAds();
  }, []);

  const fetchTutoringAds = async () => {
    try {
      const response = await tutoringAdsAPI.getMyAds();
      if (response.success) {
        setTutoringAds(response.ads);
      }
    } catch (err) {
      console.error('Error fetching ads:', err);
    }
  };

  const handleCreateAd = async (adData: any) => {
    try {
      if (editingAd) {
        await tutoringAdsAPI.updateAd(editingAd.id, adData);
      } else {
        await tutoringAdsAPI.createAd(adData);
      }
      setShowCreateAdModal(false);
      setEditingAd(null);
      await fetchTutoringAds();
    } catch (err) {
      throw err;
    }
  };

  const handleToggleAdStatus = async (adId: string, currentStatus: boolean) => {
    try {
      await tutoringAdsAPI.updateAd(adId, { isActive: !currentStatus });
      await fetchTutoringAds();
    } catch (err) {
      console.error('Error toggling ad status:', err);
      setError(err instanceof Error ? err.message : 'Failed to update ad status');
    }
  };

  const handleDeleteAd = async (adId: string) => {
    if (!confirm('Are you sure you want to delete this ad?')) return;
    
    try {
      await tutoringAdsAPI.deleteAd(adId);
      await fetchTutoringAds();
    } catch (err) {
      console.error('Error deleting ad:', err);
      setError(err instanceof Error ? err.message : 'Failed to delete ad');
    }
  };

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

        // Calculate unique students
        const uniqueStudents = new Set(
          sessions.map((s: Session) => s.studentName).filter(Boolean)
        );
        setTotalStudents(uniqueStudents.size);

        // Calculate total earnings
        const hourlyRate = user?.hourlyRate || 500;
        const earnings = completed.reduce((sum: number, session: Session) => {
          const duration = session.duration || 60;
          return sum + (hourlyRate * (duration / 60));
        }, 0);
        setTotalEarnings(earnings);

        // Calculate average rating from reviews
        const reviewedSessions = completed.filter((s: any) => s.review && s.review.rating);
        if (reviewedSessions.length > 0) {
          const avgRating = reviewedSessions.reduce((sum: number, s: any) => 
            sum + s.review.rating, 0) / reviewedSessions.length;
          setAverageRating(Number(avgRating.toFixed(1)));
        }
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
            Welcome back, {user?.name || 'Tutor'}!
          </h1>
          <p className="text-gray-600 text-lg">
            Ready to help students learn today?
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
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
                <p className="text-3xl font-bold text-gray-800">{totalStudents}</p>
                <p className="text-gray-600">Total Students</p>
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

          <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-center gap-3 mb-2">
              <DollarSign size={32} className="text-yellow-600" />
              <div>
                <p className="text-3xl font-bold text-gray-800">LKR {totalEarnings.toFixed(0)}</p>
                <p className="text-gray-600">Total Earnings</p>
              </div>
            </div>
          </div>
        </div>

        {/* Rating Card */}
        {averageRating > 0 && (
          <div className="bg-gradient-to-r from-yellow-50 to-orange-50 rounded-lg shadow-md p-6 mb-6 border border-yellow-200">
            <div className="flex items-center gap-4">
              <div className="bg-white rounded-full p-4">
                <Star size={40} className="text-yellow-500 fill-yellow-500" />
              </div>
              <div>
                <p className="text-3xl font-bold text-gray-800">{averageRating} / 5.0</p>
                <p className="text-gray-600 text-lg">Your Average Rating</p>
                <p className="text-sm text-gray-500">Keep up the great work!</p>
              </div>
            </div>
          </div>
        )}

        {/* Tutoring Ads Management */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">Your Tutoring Ads</h2>
              <p className="text-sm text-gray-600 mt-1">Create ads to be discovered by students</p>
            </div>
            <button
              onClick={() => {
                setEditingAd(null);
                setShowCreateAdModal(true);
              }}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-blue-700 transition-colors flex items-center gap-2"
            >
              <Plus size={20} />
              Create Ad
            </button>
          </div>

          {tutoringAds.length === 0 ? (
            <div className="text-center py-12 bg-blue-50 rounded-lg border-2 border-dashed border-blue-200">
              <AlertCircle size={48} className="mx-auto text-blue-400 mb-4" />
              <p className="text-gray-700 text-lg font-semibold mb-2">No Active Ads</p>
              <p className="text-gray-600 mb-4">
                Create your first tutoring ad to appear in the "Find Tutors" page
              </p>
              <button
                onClick={() => {
                  setEditingAd(null);
                  setShowCreateAdModal(true);
                }}
                className="bg-blue-600 text-white px-6 py-3 rounded-lg font-bold hover:bg-blue-700 transition-colors inline-flex items-center gap-2"
              >
                <Plus size={20} />
                Create Your First Ad
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {tutoringAds.map(ad => (
                <div
                  key={ad.id}
                  className={`border rounded-lg p-4 ${
                    ad.isActive ? 'border-green-200 bg-green-50' : 'border-gray-200 bg-gray-50'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-bold text-gray-800 text-lg">{ad.title}</h3>
                        {ad.isActive ? (
                          <span className="bg-green-600 text-white px-2 py-1 rounded-full text-xs font-semibold flex items-center gap-1">
                            <Eye size={12} />
                            Active
                          </span>
                        ) : (
                          <span className="bg-gray-500 text-white px-2 py-1 rounded-full text-xs font-semibold flex items-center gap-1">
                            <EyeOff size={12} />
                            Inactive
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 mb-2">{ad.description}</p>
                      <div className="flex flex-wrap gap-2 mb-2">
                        {ad.subjects?.map((subject: string) => (
                          <span
                            key={subject}
                            className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-medium"
                          >
                            {subject}
                          </span>
                        ))}
                      </div>
                      <p className="text-sm font-semibold text-gray-700">
                        LKR {ad.hourlyRate}/hour • {ad.views || 0} views
                      </p>
                    </div>
                    <div className="flex gap-2 ml-4">
                      <button
                        onClick={() => {
                          setEditingAd(ad);
                          setShowCreateAdModal(true);
                        }}
                        className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors"
                        title="Edit ad"
                      >
                        <Edit size={18} />
                      </button>
                      <button
                        onClick={() => handleToggleAdStatus(ad.id, ad.isActive)}
                        className={`p-2 rounded-lg transition-colors ${
                          ad.isActive
                            ? 'text-orange-600 hover:bg-orange-100'
                            : 'text-green-600 hover:bg-green-100'
                        }`}
                        title={ad.isActive ? 'Deactivate ad' : 'Activate ad'}
                      >
                        {ad.isActive ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                      <button
                        onClick={() => handleDeleteAd(ad.id)}
                        className="p-2 text-red-600 hover:bg-red-100 rounded-lg transition-colors"
                        title="Delete ad"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Sessions */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Upcoming Teaching Sessions</h2>

          {upcomingSessions.length > 0 ? (
            <div className="space-y-3">
              {upcomingSessions.slice(0, 5).map(session => (
                <div
                  key={session.id}
                  className="border border-green-200 rounded-lg p-4 bg-green-50 hover:bg-green-100 transition-colors"
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="font-bold text-gray-800 text-lg">{session.subject}</h3>
                      <p className="text-sm text-gray-600 mt-1">
                        <span className="font-medium">Student:</span> {session.studentName || 'TBD'}
                      </p>
                      <p className="text-sm text-gray-600">
                        <span className="font-medium">When:</span> {new Date(session.date).toLocaleDateString()} at {session.time}
                        {session.duration && ` (${session.duration} min)`}
                      </p>
                    </div>
                    <span className="bg-green-600 text-white px-4 py-2 rounded-full text-sm font-semibold">
                      Upcoming
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Calendar size={64} className="mx-auto text-gray-300 mb-4" />
              <p className="text-gray-500 text-lg mb-2">No upcoming sessions</p>
              <p className="text-gray-400 text-sm">Students will book sessions with you from the Find Tutors page</p>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4 flex-wrap">
          <Link
            to="/my-sessions"
            className="bg-blue-600 text-white px-6 py-3 rounded-lg font-bold hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <Calendar size={20} />
            View All Sessions
          </Link>

          <Link
            to="/profile"
            className="bg-white border-2 border-blue-600 text-blue-600 px-6 py-3 rounded-lg font-bold hover:bg-blue-50 transition-colors flex items-center gap-2"
          >
            <Users size={20} />
            Edit Profile
          </Link>
        </div>
      </div>

      {/* Create/Edit Ad Modal */}
      {showCreateAdModal && (
        <CreateAdModal
          onClose={() => {
            setShowCreateAdModal(false);
            setEditingAd(null);
          }}
          onSubmit={handleCreateAd}
          existingAd={editingAd}
        />
      )}
    </div>
  );
}

export default TutorDashboard;
