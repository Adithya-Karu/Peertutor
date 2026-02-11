import express from 'express';
import { body, validationResult } from 'express-validator';
import { protect } from '../middleware/auth.js';
import { db } from '../config/firebase.js';

const router = express.Router();
const sessionsCollection = db.collection('sessions');
const usersCollection = db.collection('users');

// @route   GET /api/sessions
// @desc    Get user's sessions
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get sessions where user is either student or tutor
    // Removed orderBy to avoid needing composite index
    const studentSessionsQuery = await sessionsCollection
      .where('studentId', '==', userId)
      .get();
    
    const tutorSessionsQuery = await sessionsCollection
      .where('tutorId', '==', userId)
      .get();

    const studentSessions = studentSessionsQuery.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    const tutorSessions = tutorSessionsQuery.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    // Combine and remove duplicates
    const allSessions = [...studentSessions, ...tutorSessions];
    const uniqueSessions = allSessions.filter((session, index, self) =>
      index === self.findIndex(s => s.id === session.id)
    );

    // Sort in memory by createdAt descending
    uniqueSessions.sort((a, b) => {
      const dateA = a.createdAt?.toDate?.() || new Date(a.createdAt || 0);
      const dateB = b.createdAt?.toDate?.() || new Date(b.createdAt || 0);
      return dateB - dateA;
    });

    res.status(200).json({
      success: true,
      sessions: uniqueSessions
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/sessions
// @desc    Book a new session
// @access  Private
router.post('/', [
  protect,
  body('tutorId', 'Tutor ID is required').notEmpty(),
  body('subject', 'Subject is required').notEmpty(),
  body('date', 'Date is required').isISO8601(),
  body('time', 'Time is required').notEmpty(),
  body('duration', 'Duration is required').isInt({ min: 30, max: 180 }),
  body('notes', 'Notes cannot be empty').optional()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { tutorId, subject, date, time, duration, notes } = req.body;
    const studentId = req.user.id;

    // Prevent booking with yourself
    if (studentId === tutorId) {
      return res.status(400).json({ 
        success: false, 
        message: 'You cannot book a session with yourself' 
      });
    }

    // Verify tutor exists
    const tutorDoc = await usersCollection.doc(tutorId).get();
    if (!tutorDoc.exists) {
      return res.status(404).json({ success: false, message: 'Tutor not found' });
    }

    const tutor = { id: tutorDoc.id, ...tutorDoc.data() };

    // Verify tutor is actually a tutor or both
    if (!['tutor', 'both'].includes(tutor.userType)) {
      return res.status(400).json({ 
        success: false, 
        message: 'This user is not registered as a tutor' 
      });
    }

    // Create session with pending status
    const newSession = {
      studentId,
      tutorId,
      subject,
      date,
      time,
      duration,
      notes: notes || '',
      status: 'pending',
      studentName: req.user.name || 'Student',
      tutorName: tutor.name,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const sessionRef = await sessionsCollection.add(newSession);
    
    res.status(201).json({
      success: true,
      session: {
        id: sessionRef.id,
        ...newSession
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/sessions/:id/accept
// @desc    Tutor accepts a session request
// @access  Private (Tutor only)
router.put('/:id/accept', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const sessionDoc = await sessionsCollection.doc(id).get();
    
    if (!sessionDoc.exists) {
      return res.status(404).json({ success: false, message: 'Session not found' });
    }

    const session = sessionDoc.data();

    // Only the tutor can accept
    if (session.tutorId !== userId) {
      return res.status(403).json({ success: false, message: 'Only the tutor can accept this session' });
    }

    // Can only accept pending sessions
    if (session.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Only pending sessions can be accepted' });
    }

    await sessionsCollection.doc(id).update({
      status: 'upcoming',
      updatedAt: new Date().toISOString()
    });

    res.status(200).json({
      success: true,
      message: 'Session accepted successfully'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/sessions/:id/reject
// @desc    Tutor rejects a session request
// @access  Private (Tutor only)
router.put('/:id/reject', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const sessionDoc = await sessionsCollection.doc(id).get();
    
    if (!sessionDoc.exists) {
      return res.status(404).json({ success: false, message: 'Session not found' });
    }

    const session = sessionDoc.data();

    // Only the tutor can reject
    if (session.tutorId !== userId) {
      return res.status(403).json({ success: false, message: 'Only the tutor can reject this session' });
    }

    // Can only reject pending sessions
    if (session.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Only pending sessions can be rejected' });
    }

    await sessionsCollection.doc(id).update({
      status: 'rejected',
      updatedAt: new Date().toISOString()
    });

    res.status(200).json({
      success: true,
      message: 'Session rejected'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/sessions/:id/status
// @desc    Update session status
// @access  Private
router.put('/:id/status', [
  protect,
  body('status', 'Status is required').isIn(['upcoming', 'completed', 'cancelled', 'pending', 'rejected'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { id } = req.params;
    const { status } = req.body;
    const userId = req.user.id;

    const sessionDoc = await sessionsCollection.doc(id).get();
    
    if (!sessionDoc.exists) {
      return res.status(404).json({ success: false, message: 'Session not found' });
    }

    const session = sessionDoc.data();

    // Check if user is part of this session
    if (session.studentId !== userId && session.tutorId !== userId) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this session' });
    }

    await sessionsCollection.doc(id).update({
      status,
      updatedAt: new Date().toISOString()
    });

    res.status(200).json({
      success: true,
      message: 'Session status updated successfully'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/sessions/:id/review
// @desc    Add review for completed session
// @access  Private
router.post('/:id/review', [
  protect,
  body('rating', 'Rating is required and must be between 1-5').isInt({ min: 1, max: 5 }),
  body('review', 'Review text is optional').optional()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { id } = req.params;
    const { rating, review } = req.body;
    const userId = req.user.id;

    const sessionDoc = await sessionsCollection.doc(id).get();
    
    if (!sessionDoc.exists) {
      return res.status(404).json({ success: false, message: 'Session not found' });
    }

    const session = sessionDoc.data();

    // Student can review and session must be completed
    if (session.studentId !== userId) {
      return res.status(403).json({ success: false, message: 'Only students can review sessions' });
    }

    if (session.status !== 'completed') {
      return res.status(400).json({ success: false, message: 'Can only review completed sessions' });
    }

    // Update session with review
    await sessionsCollection.doc(id).update({
      review: {
        rating,
        comment: review || '',
        createdAt: new Date().toISOString()
      },
      updatedAt: new Date().toISOString()
    });

    res.status(200).json({
      success: true,
      message: 'Review submitted successfully'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/sessions/:id
// @desc    Get specific session details
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const sessionDoc = await sessionsCollection.doc(id).get();
    
    if (!sessionDoc.exists) {
      return res.status(404).json({ success: false, message: 'Session not found' });
    }

    const session = { id: sessionDoc.id, ...sessionDoc.data() };

    // Check if user is part of this session
    if (session.studentId !== userId && session.tutorId !== userId) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this session' });
    }

    res.status(200).json({
      success: true,
      session
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;