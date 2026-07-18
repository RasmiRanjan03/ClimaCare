import jwt from 'jsonwebtoken';
import User from '../models/user.model.js';

export const checkAuth = async (req, res) => {
  try {
    let token;
    
    // Extract token from Authorization header or cookie
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    } else {
      token = req.cookies.token;
    }

    if (!token || token === 'null' || token === 'undefined' || token === 'true') {
      return res.status(401).json({ 
        success: false, 
        message: 'Authentication required.' 
      });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Check if user still exists
    const currentUser = await User.findById(decoded.id).select('-password');
    if (!currentUser) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'User is authenticated',
      data: { user: currentUser }
    });
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.error('Authentication error:', error.message || error);
    }
    return res.status(401).json({
      success: false,
      message: 'Authentication required.'
    });
  }
};