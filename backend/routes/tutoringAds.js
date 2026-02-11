import express from 'express';
import { body, validationResult } from 'express-validator';
import { protect } from '../middleware/auth.js';
import { db } from '../config/firebase.js';

const router = express.Router();
const adsCollection = db.collection('tutoring_ads');
const usersCollection = db.collection('users');

// @route   GET /api/tutoring-ads
// @desc    Get all active tutoring ads
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const { subject, minRating, maxRate } = req.query;
    
    // Get all active ads
    let query = adsCollection.where('isActive', '==', true);
    
    const adsSnapshot = await query.get();
    
    let ads = adsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    // Apply filters
    if (subject) {
      ads = ads.filter(ad => 
        ad.subjects && ad.subjects.some(s => s.toLowerCase().includes(subject.toLowerCase()))
      );
    }

    if (maxRate) {
      ads = ads.filter(ad => 
        ad.hourlyRate && ad.hourlyRate <= parseFloat(maxRate)
      );
    }

    if (minRating) {
      ads = ads.filter(ad => 
        ad.averageRating && ad.averageRating >= parseFloat(minRating)
      );
    }

    res.status(200).json({
      success: true,
      ads
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/tutoring-ads/my-ads
// @desc    Get current user's tutoring ads
// @access  Private
router.get('/my-ads', protect, async (req, res) => {
  try {
    const userId = req.user.id;
    
    const adsSnapshot = await adsCollection
      .where('tutorId', '==', userId)
      .get();
    
    const ads = adsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    res.status(200).json({
      success: true,
      ads
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/tutoring-ads
// @desc    Create a new tutoring ad
// @access  Private (Tutors only)
router.post('/', [
  protect,
  body('title', 'Title is required').notEmpty(),
  body('description', 'Description is required').notEmpty(),
  body('subjects', 'At least one subject is required').isArray({ min: 1 }),
  body('hourlyRate', 'Hourly rate must be a positive number').isFloat({ min: 0 }),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const errorMessages = errors.array().map(err => err.msg).join(', ');
      return res.status(400).json({ 
        success: false, 
        message: errorMessages,
        errors: errors.array() 
      });
    }

    const userId = req.user.id;
    
    // Check if user is a tutor
    const userDoc = await usersCollection.doc(userId).get();
    if (!userDoc.exists) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    const userData = userDoc.data();
    if (!['tutor', 'both'].includes(userData.userType)) {
      return res.status(403).json({ 
        success: false, 
        message: 'Only tutors can create tutoring ads' 
      });
    }

    const { title, description, subjects, hourlyRate, availability } = req.body;

    const newAd = {
      tutorId: userId,
      tutorName: userData.name,
      tutorEmail: userData.email,
      title,
      description,
      subjects: subjects.map(s => s.toLowerCase()),
      hourlyRate: Number(hourlyRate),
      availability: availability || {},
      isActive: true,
      views: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const adRef = await adsCollection.add(newAd);

    res.status(201).json({
      success: true,
      message: 'Tutoring ad created successfully',
      adId: adRef.id,
      ad: {
        id: adRef.id,
        ...newAd
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/tutoring-ads/:id
// @desc    Update a tutoring ad
// @access  Private (Owner only)
router.put('/:id', [
  protect,
  body('title', 'Title must be a string').optional().isString(),
  body('description', 'Description must be a string').optional().isString(),
  body('subjects', 'Subjects must be an array').optional().isArray(),
  body('hourlyRate', 'Hourly rate must be a positive number').optional().isFloat({ min: 0 }),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const errorMessages = errors.array().map(err => err.msg).join(', ');
      return res.status(400).json({ 
        success: false, 
        message: errorMessages,
        errors: errors.array() 
      });
    }

    const { id } = req.params;
    const userId = req.user.id;

    // Check if ad exists and belongs to user
    const adDoc = await adsCollection.doc(id).get();
    if (!adDoc.exists) {
      return res.status(404).json({ success: false, message: 'Ad not found' });
    }

    const adData = adDoc.data();
    if (adData.tutorId !== userId) {
      return res.status(403).json({ 
        success: false, 
        message: 'Not authorized to update this ad' 
      });
    }

    const { title, description, subjects, hourlyRate, availability, isActive } = req.body;

    const updateData = {
      updatedAt: new Date().toISOString()
    };

    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (subjects !== undefined) updateData.subjects = subjects.map(s => s.toLowerCase());
    if (hourlyRate !== undefined) updateData.hourlyRate = Number(hourlyRate);
    if (availability !== undefined) updateData.availability = availability;
    if (isActive !== undefined) updateData.isActive = isActive;

    await adsCollection.doc(id).update(updateData);

    res.status(200).json({
      success: true,
      message: 'Ad updated successfully'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   DELETE /api/tutoring-ads/:id
// @desc    Delete a tutoring ad (soft delete - set inactive)
// @access  Private (Owner only)
router.delete('/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Check if ad exists and belongs to user
    const adDoc = await adsCollection.doc(id).get();
    if (!adDoc.exists) {
      return res.status(404).json({ success: false, message: 'Ad not found' });
    }

    const adData = adDoc.data();
    if (adData.tutorId !== userId) {
      return res.status(403).json({ 
        success: false, 
        message: 'Not authorized to delete this ad' 
      });
    }

    // Soft delete - set as inactive
    await adsCollection.doc(id).update({
      isActive: false,
      updatedAt: new Date().toISOString()
    });

    res.status(200).json({
      success: true,
      message: 'Ad deleted successfully'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/tutoring-ads/:id
// @desc    Get a specific tutoring ad
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;

    const adDoc = await adsCollection.doc(id).get();
    if (!adDoc.exists) {
      return res.status(404).json({ success: false, message: 'Ad not found' });
    }

    const ad = {
      id: adDoc.id,
      ...adDoc.data()
    };

    // Increment view count
    await adsCollection.doc(id).update({
      views: (ad.views || 0) + 1
    });

    res.status(200).json({
      success: true,
      ad
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
