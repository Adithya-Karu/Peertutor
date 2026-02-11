import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Edit3, Save, X, BookOpen, DollarSign, Award } from 'lucide-react';
import { isLoggedIn, getUser } from '../utils/auth';
import { tutorsAPI } from '../utils/api';

interface UserData {
  id: string;
  name: string;
  email: string;
  userType: string;
  bio?: string;
  specialties?: string[];
  hourlyRate?: number;
  averageRating?: number;
  sessionCount?: number;
  reviewCount?: number;
}

function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState<UserData | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    bio: '',
    specialties: [] as string[],
    hourlyRate: 500
  });

  const [newSpecialty, setNewSpecialty] = useState('');

  const availableSubjects = [
    'Mathematics', 'Physics', 'Chemistry', 'Biology', 'English', 
    'Computer Science', 'History', 'Geography', 'Economics', 
    'Psychology', 'Sociology', 'Statistics'
  ];

  useEffect(() => {
    if (!isLoggedIn()) {
      navigate('/login');
      return;
    }

    fetchUserProfile();
  }, [navigate]);

  const fetchUserProfile = async () => {
    try {
      setLoading(true);
      setError('');
      
      const currentUser = getUser();
      if (!currentUser) {
        navigate('/login');
        return;
      }

      // For tutors, get detailed profile with stats
      if (['tutor', 'both'].includes(currentUser.userType)) {
        try {
          const tutorResponse = await tutorsAPI.getTutor(currentUser.id);
          if (tutorResponse.success) {
            setUser(tutorResponse.tutor);
            setFormData({
              name: tutorResponse.tutor.name || currentUser.name,
              bio: tutorResponse.tutor.bio || '',
              specialties: tutorResponse.tutor.specialties || [],
              hourlyRate: tutorResponse.tutor.hourlyRate || 500
            });
          }
        } catch (err) {
          // If tutor API fails, use basic user data
          console.error('Failed to fetch tutor profile:', err);
          setUser({
            ...currentUser,
            bio: '',
            specialties: [],
            hourlyRate: 500
          });
          setFormData({
            name: currentUser.name,
            bio: '',
            specialties: [],
            hourlyRate: 500
          });
        }
      } else {
        // For students, use basic info
        setUser({
          ...currentUser,
          bio: '',
          specialties: [],
          hourlyRate: 0
        });
        setFormData({
          name: currentUser.name,
          bio: '',
          specialties: [],
          hourlyRate: 0
        });
      }
    } catch (err) {
      console.error('Error fetching user profile:', err);
      setError('Failed to load profile data');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: name === 'hourlyRate' ? Number(value) : value
    });
    setError('');
  };

  const handleAddSpecialty = () => {
    if (newSpecialty.trim() && !formData.specialties.includes(newSpecialty.trim().toLowerCase())) {
      setFormData({
        ...formData,
        specialties: [...formData.specialties, newSpecialty.trim().toLowerCase()]
      });
      setNewSpecialty('');
    }
  };

  const handleRemoveSpecialty = (specialty: string) => {
    setFormData({
      ...formData,
      specialties: formData.specialties.filter(s => s !== specialty)
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) return;
    
    if (!formData.name.trim()) {
      setError('Name is required');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const response = await tutorsAPI.updateProfile(user.id, formData);
      
      if (response.success) {
        setSuccess('Profile updated successfully!');
        setIsEditing(false);
        // Update local user data
        setUser({
          id: user.id,
          email: user.email,
          userType: user.userType,
          ...formData,
          averageRating: user.averageRating,
          sessionCount: user.sessionCount,
          reviewCount: user.reviewCount
        });
        
        // Update localStorage with new name
        const currentUser = getUser();
        if (currentUser) {
          localStorage.setItem('user', JSON.stringify({
            ...currentUser,
            name: formData.name
          }));
        }
        
        // Clear success message after 3 seconds
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError('Failed to update profile');
      }
    } catch (err) {
      console.error('Error updating profile:', err);
      setError(err instanceof Error ? err.message : 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (user) {
      setFormData({
        name: user.name || '',
        bio: user.bio || '',
        specialties: user.specialties || [],
        hourlyRate: user.hourlyRate || 500
      });
    }
    setIsEditing(false);
    setError('');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-lg p-8 text-center">
          <p className="text-gray-600 mb-4">Unable to load profile</p>
          <button
            onClick={() => navigate('/dashboard')}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const isTutor = ['tutor', 'both'].includes(user.userType);

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center">
                  <User size={32} className="text-white" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-gray-800">{user.name}</h1>
                  <p className="text-gray-600">{user.email}</p>
                  <div className="inline-block bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-semibold mt-1 capitalize">
                    {user.userType}
                  </div>
                </div>
              </div>
              
              <button
                onClick={() => setIsEditing(!isEditing)}
                className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Edit3 size={18} />
                {isEditing ? 'Cancel Edit' : 'Edit Profile'}
              </button>
            </div>
          </div>

          {/* Success/Error Messages */}
          {success && (
            <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-6">
              {success}
            </div>
          )}

          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Profile Details */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4">Profile Details</h2>
              
              {isEditing ? (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Name */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Your full name"
                      required
                    />
                  </div>

                  {/* Bio */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Bio
                    </label>
                    <textarea
                      name="bio"
                      value={formData.bio}
                      onChange={handleChange}
                      rows={4}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder={isTutor ? "Tell students about yourself, your experience, and teaching style..." : "Tell us a bit about yourself..."}
                    />
                  </div>

                  {/* Hourly Rate - Only for Tutors */}
                  {isTutor && (
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Hourly Rate (LKR)
                      </label>
                      <input
                        type="number"
                        name="hourlyRate"
                        value={formData.hourlyRate}
                        onChange={handleChange}
                        min="100"
                        max="10000"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  )}

                  {/* Specialties - Only for Tutors */}
                  {isTutor && (
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Subjects You Teach
                      </label>
                      
                      {/* Add new specialty */}
                      <div className="flex gap-2 mb-3">
                        <select
                          value={newSpecialty}
                          onChange={(e) => setNewSpecialty(e.target.value)}
                          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="">Select a subject</option>
                          {availableSubjects
                            .filter(subject => !formData.specialties.includes(subject.toLowerCase()))
                            .map(subject => (
                              <option key={subject} value={subject}>
                                {subject}
                              </option>
                            ))}
                        </select>
                        <button
                          type="button"
                          onClick={handleAddSpecialty}
                          disabled={!newSpecialty}
                          className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:bg-gray-300"
                        >
                          Add
                        </button>
                      </div>

                      {/* Current specialties */}
                      <div className="flex flex-wrap gap-2">
                        {formData.specialties.map(specialty => (
                          <div
                            key={specialty}
                            className="inline-flex items-center gap-2 bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm"
                          >
                            <span className="capitalize">{specialty}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveSpecialty(specialty)}
                              className="text-blue-600 hover:text-blue-800"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex gap-3 pt-4">
                    <button
                      type="button"
                      onClick={handleCancel}
                      disabled={saving}
                      className="flex-1 bg-gray-200 text-gray-700 py-2 rounded-lg font-bold hover:bg-gray-300 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="flex-1 bg-blue-600 text-white py-2 rounded-lg font-bold hover:bg-blue-700 transition-colors disabled:bg-blue-300 flex items-center justify-center gap-2"
                    >
                      {saving ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save size={18} />
                          Save Changes
                        </>
                      )}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-700 mb-1">Name</h3>
                    <p className="text-gray-800 font-medium">{user.name}</p>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-gray-700 mb-1">Bio</h3>
                    <p className="text-gray-800">
                      {user.bio || 'No bio added yet.'}
                    </p>
                  </div>

                  {isTutor && (
                    <>
                      <div>
                        <h3 className="text-sm font-semibold text-gray-700 mb-2">Subjects</h3>
                        <div className="flex flex-wrap gap-2">
                          {user.specialties && user.specialties.length > 0 ? (
                            user.specialties.map(specialty => (
                              <span
                                key={specialty}
                                className="inline-block bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm capitalize"
                              >
                                {specialty}
                              </span>
                            ))
                          ) : (
                            <span className="text-gray-500 text-sm">No subjects added yet.</span>
                          )}
                        </div>
                      </div>

                      <div>
                        <h3 className="text-sm font-semibold text-gray-700 mb-1">Hourly Rate</h3>
                        <p className="text-lg font-bold text-green-600">LKR {user.hourlyRate || 500}/hour</p>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Stats (Only for tutors) */}
            {isTutor && (
              <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-xl font-bold text-gray-800 mb-4">Teaching Statistics</h2>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <div className="flex items-center justify-center mb-2">
                      <BookOpen size={24} className="text-blue-600" />
                    </div>
                    <p className="text-2xl font-bold text-blue-600">{user.sessionCount || 0}</p>
                    <p className="text-sm text-gray-600">Sessions Completed</p>
                  </div>

                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <div className="flex items-center justify-center mb-2">
                      <Award size={24} className="text-green-600" />
                    </div>
                    <p className="text-2xl font-bold text-green-600">
                      {user.averageRating ? user.averageRating.toFixed(1) : '0.0'}
                    </p>
                    <p className="text-sm text-gray-600">Average Rating</p>
                  </div>

                  <div className="text-center p-4 bg-purple-50 rounded-lg">
                    <div className="flex items-center justify-center mb-2">
                      <DollarSign size={24} className="text-purple-600" />
                    </div>
                    <p className="text-2xl font-bold text-purple-600">
                      LKR {((user.sessionCount || 0) * (user.hourlyRate || 500)).toLocaleString()}
                    </p>
                    <p className="text-sm text-gray-600">Total Earned (Est.)</p>
                  </div>

                  <div className="text-center p-4 bg-orange-50 rounded-lg">
                    <div className="flex items-center justify-center mb-2">
                      <User size={24} className="text-orange-600" />
                    </div>
                    <p className="text-2xl font-bold text-orange-600">{user.reviewCount || 0}</p>
                    <p className="text-sm text-gray-600">Reviews Received</p>
                  </div>
                </div>
              {/* Stats (Only for tutors) */}
                <div className="mt-6 p-4 bg-yellow-50 rounded-lg">
                  <h4 className="font-semibold text-gray-800 mb-2">💡 Tips to Improve</h4>
                  <ul className="text-sm text-gray-600 space-y-1">
                    <li>• Complete more sessions to build reputation</li>
                    <li>• Ask students to rate and review after sessions</li>
                    <li>• Keep your profile bio updated and detailed</li>
                    <li>• Add more subjects to reach more students</li>
                  </ul>
                </div>
              </div>
            )}

            {/* Student Info */}
            {user.userType === 'student' && (
              <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-xl font-bold text-gray-800 mb-4">Student Information</h2>
                
                <div className="space-y-4">
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <h4 className="font-semibold text-blue-800 mb-2">Welcome to PeerTutor!</h4>
                    <p className="text-sm text-blue-700">
                      As a student, you can browse tutors, book sessions, and track your learning progress.
                      Start by finding a tutor for your subject!
                    </p>
                  </div>

                  <div className="p-4 bg-green-50 rounded-lg">
                    <h4 className="font-semibold text-green-800 mb-2">💡 Quick Tips</h4>
                    <ul className="text-sm text-green-700 space-y-1">
                      <li>• Use filters to find tutors for specific subjects</li>
                      <li>• Check tutor ratings and reviews before booking</li>
                      <li>• Add session notes to help tutors prepare</li>
                      <li>• Rate and review after sessions</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Profile;