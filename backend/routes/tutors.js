import express from 'express';
import { body, validationResult } from 'express-validator';
import { protect } from '../middleware/auth.js';
import { db } from '../config/firebase.js';

const router = express.Router();
const usersCollection = db.collection('users');
const sessionsCollection = db.collection('sessions');
const adsCollection = db.collection('tutoring_ads');

// @route   GET /api/tutors
// @desc    Get all tutors with active ads (with optional filters)
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const { subject, minRating, maxRate } = req.query;
    
    // Get all active tutoring ads
    let adsQuery = adsCollection.where('isActive', '==', true);
    const adsSnapshot = await adsQuery.get();
    
    if (adsSnapshot.empty) {
      return res.status(200).json({
        success: true,
        tutors: []
      });
    }

    // Get tutor IDs from ads
    const tutorAds = new Map();
    adsSnapshot.docs.forEach(doc => {
      const adData = doc.data();
      if (!tutorAds.has(adData.tutorId)) {
        tutorAds.set(adData.tutorId, {
          adId: doc.id,
          ...adData
        });
      }
    });

    // Get tutor user data
    const tutorIds = Array.from(tutorAds.keys());
    const tutorsData = await Promise.all(
      tutorIds.map(async (tutorId) => {
        const tutorDoc = await usersCollection.doc(tutorId).get();
        if (tutorDoc.exists) {
          const tutorData = tutorDoc.data();
          delete tutorData.password;
          const adData = tutorAds.get(tutorId);
          return {
            id: tutorDoc.id,
            ...tutorData,
            adId: adData.adId,
            subject: adData.subjects?.[0] || 'General',
            specialties: adData.subjects || [],
            bio: adData.description || tutorData.bio || '',
            hourlyRate: adData.hourlyRate || 500
          };
        }
        return null;
      })
    );

    let tutors = tutorsData.filter(t => t !== null);

    // Apply filters
    if (subject) {
      tutors = tutors.filter(tutor => 
        tutor.specialties && tutor.specialties.some(s => 
          s.toLowerCase().includes(subject.toLowerCase())
        )
      );
    }

    if (maxRate) {
      tutors = tutors.filter(tutor => 
        tutor.hourlyRate && tutor.hourlyRate <= parseFloat(maxRate)
      );
    }

    // Get session count and reviews
    const tutorsWithStats = await Promise.all(tutors.map(async (tutor) => {
      const sessionsQuery = await sessionsCollection
        .where('tutorId', '==', tutor.id)
        .get();
      
      const completedSessions = sessionsQuery.docs
        .map(doc => doc.data())
        .filter(session => session.status === 'completed');
      
      const sessionCount = completedSessions.length;

      const reviewedSessions = completedSessions
        .filter(session => session.review && session.review.rating);

      const averageRating = reviewedSessions.length > 0
        ? reviewedSessions.reduce((sum, session) => sum + session.review.rating, 0) / reviewedSessions.length
        : 0;

      return {
        ...tutor,
        sessionCount,
        averageRating: Number(averageRating.toFixed(1)),
        reviewCount: reviewedSessions.length
      };
    }));

    // Apply rating filter after calculating ratings
    let filteredTutors = tutorsWithStats;
    if (minRating) {
      filteredTutors = filteredTutors.filter(tutor => 
        tutor.averageRating >= parseFloat(minRating)
      );
    }

    res.status(200).json({
      success: true,
      tutors: filteredTutors
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/tutors/:id
// @desc    Get specific tutor profile
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;

    const tutorDoc = await usersCollection.doc(id).get();
    
    if (!tutorDoc.exists) {
      return res.status(404).json({ success: false, message: 'Tutor not found' });
    }

    const tutorData = tutorDoc.data();
    
    // Check if user is a tutor
    if (!['tutor', 'both'].includes(tutorData.userType)) {
      return res.status(400).json({ success: false, message: 'User is not a tutor' });
    }

    delete tutorData.password; // Don't send password

    // Get tutor's sessions and reviews
    const sessionsQuery = await sessionsCollection
      .where('tutorId', '==', id)
      .where('status', '==', 'completed')
      .get();

    const sessions = sessionsQuery.docs.map(doc => doc.data());
    const reviewedSessions = sessions.filter(session => session.review && session.review.rating);
    
    const averageRating = reviewedSessions.length > 0
      ? reviewedSessions.reduce((sum, session) => sum + session.review.rating, 0) / reviewedSessions.length
      : 0;

    const tutor = {
      id: tutorDoc.id,
      ...tutorData,
      sessionCount: sessions.length,
      averageRating: Number(averageRating.toFixed(1)),
      reviewCount: reviewedSessions.length,
      recentReviews: reviewedSessions
        .slice(-5) // Last 5 reviews
        .map(session => ({
          rating: session.review.rating,
          comment: session.review.comment,
          date: session.review.createdAt,
          subject: session.subject
        }))
    };

    res.status(200).json({
      success: true,
      tutor
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/tutors/:id/availability
// @desc    Get tutor's availability
// @access  Private
router.get('/:id/availability', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const { date } = req.query; // Optional specific date

    const tutorDoc = await usersCollection.doc(id).get();
    
    if (!tutorDoc.exists) {
      return res.status(404).json({ success: false, message: 'Tutor not found' });
    }

    // Get existing sessions for availability checking
    let sessionsQuery = sessionsCollection.where('tutorId', '==', id);
    
    if (date) {
      sessionsQuery = sessionsQuery.where('date', '==', date);
    }
    
    const sessionsSnapshot = await sessionsQuery.get();
    const bookedSlots = sessionsSnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        date: data.date,
        time: data.time,
        duration: data.duration
      };
    });

    // For now, return a simple availability structure
    // In a real app, tutors would set their available hours
    const defaultAvailability = {
      monday: ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00'],
      tuesday: ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00'],
      wednesday: ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00'],
      thursday: ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00'],
      friday: ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00'],
      saturday: ['10:00', '11:00', '14:00', '15:00'],
      sunday: ['14:00', '15:00']
    };

    res.status(200).json({
      success: true,
      availability: defaultAvailability,
      bookedSlots
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/tutors/:id/profile
// @desc    Update tutor profile
// @access  Private
router.put('/:id/profile', [
  protect,
  body('bio', 'Bio must be a string').optional().isString(),
  body('specialties', 'Specialties must be an array').optional().isArray(),
  body('hourlyRate', 'Hourly rate must be a number').optional().isNumeric()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { id } = req.params;
    const userId = req.user.id;
    
    // Users can only update their own profile
    if (id !== userId) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this profile' });
    }

    const { bio, specialties, hourlyRate } = req.body;
    
    const updateData = {
      updatedAt: new Date().toISOString()
    };

    if (bio !== undefined) updateData.bio = bio;
    if (specialties !== undefined) updateData.specialties = specialties;
    if (hourlyRate !== undefined) updateData.hourlyRate = Number(hourlyRate);

    await usersCollection.doc(id).update(updateData);

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/tutors/search
// @desc    Search tutors by name or subject
// @access  Private
router.get('/search', protect, async (req, res) => {
  try {
    const { q, subject } = req.query;
    
    if (!q && !subject) {
      return res.status(400).json({ 
        success: false, 
        message: 'Search query or subject is required' 
      });
    }

    // Get all tutors first (Firestore doesn't support complex text search)
    const tutorsSnapshot = await usersCollection
      .where('userType', 'in', ['tutor', 'both'])
      .get();
    
    let tutors = tutorsSnapshot.docs.map(doc => {
      const data = doc.data();
      delete data.password;
      return {
        id: doc.id,
        ...data
      };
    });

    // Filter by search query (name or bio)
    if (q) {
      const searchTerm = q.toLowerCase();
      tutors = tutors.filter(tutor => 
        tutor.name.toLowerCase().includes(searchTerm) ||
        (tutor.bio && tutor.bio.toLowerCase().includes(searchTerm)) ||
        (tutor.specialties && tutor.specialties.some(spec => 
          spec.toLowerCase().includes(searchTerm)
        ))
      );
    }

    // Filter by subject
    if (subject) {
      tutors = tutors.filter(tutor => 
        tutor.specialties && tutor.specialties.includes(subject.toLowerCase())
      );
    }

    res.status(200).json({
      success: true,
      tutors: tutors.slice(0, 20) // Limit to 20 results
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;