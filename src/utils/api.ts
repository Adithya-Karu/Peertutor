import { getAuthToken } from './auth';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Helper function to make authenticated API calls
const apiCall = async (endpoint: string, options: RequestInit = {}) => {
  const token = getAuthToken();
  
  const config: RequestInit = {
    headers: {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
      ...options.headers,
    },
    ...options,
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ message: 'An error occurred' }));
    throw new Error(errorData.message || 'API request failed');
  }
  
  return response.json();
};

// Sessions API
export const sessionsAPI = {
  // Get all user sessions
  getUserSessions: async () => {
    return apiCall('/sessions');
  },

  // Book a new session
  bookSession: async (sessionData: {
    tutorId: string;
    subject: string;
    date: string;
    time: string;
    duration: number;
    notes?: string;
  }) => {
    return apiCall('/sessions', {
      method: 'POST',
      body: JSON.stringify(sessionData),
    });
  },

  // Update session status
  updateSessionStatus: async (sessionId: string, status: 'upcoming' | 'completed' | 'cancelled' | 'pending' | 'rejected') => {
    return apiCall(`/sessions/${sessionId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
  },

  // Tutor accepts session request
  acceptSession: async (sessionId: string) => {
    return apiCall(`/sessions/${sessionId}/accept`, {
      method: 'PUT',
    });
  },

  // Tutor rejects session request
  rejectSession: async (sessionId: string) => {
    return apiCall(`/sessions/${sessionId}/reject`, {
      method: 'PUT',
    });
  },

  // Submit session review
  submitReview: async (sessionId: string, rating: number, review?: string) => {
    return apiCall(`/sessions/${sessionId}/review`, {
      method: 'POST',
      body: JSON.stringify({ rating, review }),
    });
  },

  // Get specific session
  getSession: async (sessionId: string) => {
    return apiCall(`/sessions/${sessionId}`);
  },
};

// Tutors API
export const tutorsAPI = {
  // Get all tutors with optional filters
  getTutors: async (filters?: {
    subject?: string;
    minRating?: number;
    maxRate?: number;
  }) => {
    const queryParams = new URLSearchParams();
    
    if (filters?.subject) queryParams.append('subject', filters.subject);
    if (filters?.minRating) queryParams.append('minRating', filters.minRating.toString());
    if (filters?.maxRate) queryParams.append('maxRate', filters.maxRate.toString());
    
    const queryString = queryParams.toString();
    return apiCall(`/tutors${queryString ? `?${queryString}` : ''}`);
  },

  // Get specific tutor profile
  getTutor: async (tutorId: string) => {
    return apiCall(`/tutors/${tutorId}`);
  },

  // Get tutor availability
  getTutorAvailability: async (tutorId: string, date?: string) => {
    const queryString = date ? `?date=${date}` : '';
    return apiCall(`/tutors/${tutorId}/availability${queryString}`);
  },

  // Update tutor profile
  updateProfile: async (tutorId: string, profileData: {
    bio?: string;
    specialties?: string[];
    hourlyRate?: number;
  }) => {
    return apiCall(`/tutors/${tutorId}/profile`, {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
  },

  // Search tutors
  searchTutors: async (query: string, subject?: string) => {
    const queryParams = new URLSearchParams({ q: query });
    if (subject) queryParams.append('subject', subject);
    
    return apiCall(`/tutors/search?${queryParams.toString()}`);
  },
};

// User Profile API (extends auth)
export const profileAPI = {
  // Get current user profile
  getProfile: async () => {
    return apiCall('/auth/me');
  },
  
  // Update user profile
  updateBasicInfo: async (profileData: {
    name?: string;
    bio?: string;
    specialties?: string[];
    hourlyRate?: number;
  }) => {
    
    const response = await fetch(`${API_BASE_URL}/auth/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${getAuthToken()}`,
      },
      body: JSON.stringify(profileData),
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ message: 'Profile update failed' }));
      throw new Error(errorData.message);
    }
    
    return response.json();
  },
};

// Tutoring Ads API
export const tutoringAdsAPI = {
  // Get all active tutoring ads
  getAllAds: async (filters?: {
    subject?: string;
    minRating?: number;
    maxRate?: number;
  }) => {
    const queryParams = new URLSearchParams();
    
    if (filters?.subject) queryParams.append('subject', filters.subject);
    if (filters?.minRating) queryParams.append('minRating', filters.minRating.toString());
    if (filters?.maxRate) queryParams.append('maxRate', filters.maxRate.toString());
    
    const queryString = queryParams.toString();
    return apiCall(`/tutoring-ads${queryString ? `?${queryString}` : ''}`);
  },

  // Get current user's ads
  getMyAds: async () => {
    return apiCall('/tutoring-ads/my-ads');
  },

  // Get specific ad
  getAd: async (adId: string) => {
    return apiCall(`/tutoring-ads/${adId}`);
  },

  // Create new ad
  createAd: async (adData: {
    title: string;
    description: string;
    subjects: string[];
    hourlyRate: number;
    availability?: any;
  }) => {
    return apiCall('/tutoring-ads', {
      method: 'POST',
      body: JSON.stringify(adData),
    });
  },

  // Update ad
  updateAd: async (adId: string, adData: {
    title?: string;
    description?: string;
    subjects?: string[];
    hourlyRate?: number;
    availability?: any;
    isActive?: boolean;
  }) => {
    return apiCall(`/tutoring-ads/${adId}`, {
      method: 'PUT',
      body: JSON.stringify(adData),
    });
  },

  // Delete ad
  deleteAd: async (adId: string) => {
    return apiCall(`/tutoring-ads/${adId}`, {
      method: 'DELETE',
    });
  },
};