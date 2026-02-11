import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import TutorCard from '../components/TutorCard';
import BookingModal from '../components/BookingModal';
import { isLoggedIn, getUser } from '../utils/auth';
import { tutorsAPI, sessionsAPI } from '../utils/api';

interface Tutor {
  id: string;
  name: string;
  subject?: string;
  specialties?: string[];
  bio?: string;
  hourlyRate?: number;
  averageRating?: number;
  sessionCount?: number;
  reviewCount?: number;
}

function FindTutors() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [tutors, setTutors] = useState<Tutor[]>([]);
  const [fetchingTutors, setFetchingTutors] = useState(true);
  const [error, setError] = useState('');
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [selectedTutor, setSelectedTutor] = useState<Tutor | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string>('');
  const [filters, setFilters] = useState({
    subject: '',
    maxRate: '',
    minRating: ''
  });

  useEffect(() => {
    if (!isLoggedIn()) {
      navigate('/login');
      return;
    }
    
    const user = getUser();
    if (user) {
      setCurrentUserId(user.id);
    }
    
    fetchTutors();
  }, [navigate]);

  const fetchTutors = async () => {
    try {
      setFetchingTutors(true);
      setError('');
      
      const filterParams: any = {};
      if (filters.subject) filterParams.subject = filters.subject;
      if (filters.maxRate) filterParams.maxRate = Number(filters.maxRate);
      if (filters.minRating) filterParams.minRating = Number(filters.minRating);
      
      const response = await tutorsAPI.getTutors(filterParams);
      
      if (response.success) {
        setTutors(response.tutors);
      } else {
        setError('Failed to load tutors');
      }
    } catch (err) {
      console.error('Error fetching tutors:', err);
      setError(err instanceof Error ? err.message : 'Failed to load tutors');
    } finally {
      setFetchingTutors(false);
    }
  };

  const handleBookSession = (tutor: Tutor) => {
    // Prevent booking yourself
    if (tutor.id === currentUserId) {
      alert('You cannot book a session with yourself');
      return;
    }
    
    setSelectedTutor(tutor);
    setShowBookingModal(true);
  };

  const handleConfirmBooking = async (bookingData: {
    tutorId: string;
    subject: string;
    date: string;
    time: string;
    duration: number;
    notes: string;
  }) => {
    setLoading(true);
    setError('');

    try {
      const response = await sessionsAPI.bookSession(bookingData);
      
      if (response.success) {
        setShowBookingModal(false);
        setSelectedTutor(null);
        alert('Session request sent! Waiting for tutor approval.');
        navigate('/my-sessions');
      } else {
        setError('Failed to book session');
      }
    } catch (err) {
      console.error('Error booking session:', err);
      setError(err instanceof Error ? err.message : 'Failed to book session');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFilters({
      ...filters,
      [e.target.name]: e.target.value
    });
  };

  const applyFilters = () => {
    fetchTutors();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Booking session...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">Find Your Tutor</h1>
          <p className="text-gray-600 text-lg">
            Browse through our verified student tutors and book a session
          </p>
        </div>

        {/* Filters Section */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Filter Tutors</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Subject
              </label>
              <select
                name="subject"
                value={filters.subject}
                onChange={handleFilterChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Subjects</option>
                <option value="mathematics">Mathematics</option>
                <option value="physics">Physics</option>
                <option value="chemistry">Chemistry</option>
                <option value="biology">Biology</option>
                <option value="english">English</option>
                <option value="computer science">Computer Science</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Max Rate (Rs./hr)
              </label>
              <input
                type="number"
                name="maxRate"
                value={filters.maxRate}
                onChange={handleFilterChange}
                placeholder="1000"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Min Rating
              </label>
              <select
                name="minRating"
                value={filters.minRating}
                onChange={handleFilterChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Any Rating</option>
                <option value="4">4+ Stars</option>
                <option value="4.5">4.5+ Stars</option>
              </select>
            </div>
            
            <div className="flex items-end">
              <button
                onClick={applyFilters}
                disabled={fetchingTutors}
                className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:bg-blue-300"
              >
                {fetchingTutors ? 'Loading...' : 'Apply Filters'}
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
            {error}
          </div>
        )}

        {fetchingTutors ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading tutors...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tutors.length > 0 ? (
              tutors.map(tutor => (
                <TutorCard
                  key={tutor.id}
                  tutor={{
                    id: Number(tutor.id), // TutorCard expects number
                    name: tutor.name,
                    subject: tutor.specialties?.[0] || 'General',
                    rating: tutor.averageRating || 0,
                    bio: tutor.bio || 'Experienced tutor ready to help you learn!',
                    hourlyRate: `Rs. ${tutor.hourlyRate || 500}/hr`
                  }}
                  onBook={() => handleBookSession(tutor)}
                />
              ))
            ) : (
              <div className="col-span-full text-center py-12 bg-gray-50 rounded-lg">
                <p className="text-gray-600 text-lg mb-2">No tutors found matching your criteria.</p>
                <p className="text-gray-500 text-sm mb-4">
                  Tutors need to create active ads to appear here. Try adjusting your filters.
                </p>
                <button
                  onClick={() => {
                    setFilters({ subject: '', maxRate: '', minRating: '' });
                    fetchTutors();
                  }}
                  className="mt-4 text-blue-600 hover:text-blue-800 font-semibold"
                >
                  Clear filters and try again
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Booking Modal */}
      {selectedTutor && (
        <BookingModal
          tutor={selectedTutor}
          isOpen={showBookingModal}
          onClose={() => {
            setShowBookingModal(false);
            setSelectedTutor(null);
          }}
          onBook={handleConfirmBooking}
          loading={loading}
        />
      )}
    </div>
  );
}

export default FindTutors;
