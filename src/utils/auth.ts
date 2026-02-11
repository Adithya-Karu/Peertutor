const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const signup = async (name: string, email: string, password: string, userType: string) => {
  const response = await fetch(`${API_BASE_URL}/auth/signup`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ name, email, password, userType })
  });

  const data = await response.json();
  
  if (!response.ok) {
    // Handle validation errors
    if (data.errors && Array.isArray(data.errors)) {
      const errorMessage = data.errors.map((err: any) => err.msg).join(', ');
      throw new Error(errorMessage);
    }
    throw new Error(data.message || 'Signup failed');
  }

  // Store token in localStorage
  if (data.token) {
    localStorage.setItem('authToken', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
  }

  return data;
};

export const login = async (email: string, password: string) => {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ email, password })
  });

  const data = await response.json();
  
  if (!response.ok) {
    // Handle validation errors
    if (data.errors && Array.isArray(data.errors)) {
      const errorMessage = data.errors.map((err: any) => err.msg).join(', ');
      throw new Error(errorMessage);
    }
    throw new Error(data.message || 'Login failed');
  }

  // Store token in localStorage
  if (data.token) {
    localStorage.setItem('authToken', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
  }

  return data;
};

export const logout = () => {
  localStorage.removeItem('authToken');
  localStorage.removeItem('user');
};

export const getAuthToken = () => {
  return localStorage.getItem('authToken');
};

export const getUser = () => {
  const user = localStorage.getItem('user');
  return user ? JSON.parse(user) : null;
};

// Alias for getUser to maintain compatibility
export const getCurrentUser = () => {
  return getUser();
};

export const isLoggedIn = () => {
  return !!localStorage.getItem('authToken');
};
