import jwt from 'jsonwebtoken';
import { db } from '../config/firebase.js';

const usersCollection = db.collection('users');

export const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized to access this route' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Get user data from database
    const userDoc = await usersCollection.doc(decoded.id).get();
    
    if (!userDoc.exists) {
      return res.status(401).json({ success: false, message: 'User not found' });
    }

    const userData = userDoc.data();
    
    req.user = {
      id: decoded.id,
      name: userData.name,
      email: userData.email,
      userType: userData.userType
    };
    
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Not authorized to access this route' });
  }
};
