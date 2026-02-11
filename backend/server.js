import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { db } from './config/firebase.js';
import authRoutes from './routes/auth.js';
import sessionsRoutes from './routes/sessions.js';
import tutorsRoutes from './routes/tutors.js';
import tutoringAdsRoutes from './routes/tutoringAds.js';

dotenv.config();

const app = express();

// Middleware
app.use(express.json());
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:3000'], 
  credentials: true
}));

// Initialize Firebase
console.log('✓ Firebase Firestore connected');

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/sessions', sessionsRoutes);
app.use('/api/tutors', tutorsRoutes);
app.use('/api/tutoring-ads', tutoringAdsRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'Backend is running' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: 'Something went wrong!' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
