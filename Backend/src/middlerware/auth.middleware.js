import jwt from 'jsonwebtoken';
import User from '../models/user.model.js';

// ✅ Protect Routes - JWT Verification Middleware
export const protect = async (req, res, next) => {
  try {
    let token;

    // Extract token from Authorization header or cookie
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    } else {
      token = req.cookies.token;
    }

    // Check if token exists or is a boolean placeholder
    if (!token || token === 'null' || token === 'undefined' || token === 'true') {
      return res.status(401).json({ 
        success: false, 
        message: 'Authentication required.' 
      });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Check if user still exists
    const currentUser = await User.findById(decoded.id);
    if (!currentUser) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    // Attach user to request and proceed
    req.user = currentUser;
    next();

  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.error('Auth Middleware Error:', error.message || error);
    }
    return res.status(401).json({ 
      success: false, 
      message: 'Authentication required.' 
    });
  }
};