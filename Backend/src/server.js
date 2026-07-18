import dotenv from 'dotenv';
dotenv.config();

import './config/env.js'; // Validate environment variables on startup
import express from 'express';
import mongoose from 'mongoose';
import cookies from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { v2 as cloudinary } from 'cloudinary';
import dustbinRoutes from './routes/dustbin.routes.js';
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.route.js';
import aiRoutes from './routes/ai.routes.js';
import hospitalRoute from './routes/hospital.routes.js';
import weatherRoutes from './routes/weather.routes.js';
import productRoutes from './routes/product.routes.js';
import routeRoutes from './routes/route.routes.js';
import { errorResponse } from './utils/response.js';

const app = express();

// Enable security headers with Helmet
app.use(helmet());

// Configure Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200, // Limit each IP to 200 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again after 15 minutes.'
  }
});
app.use('/api/', limiter);

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_NAME,
  api_key: process.env.CLOUDINARY_KEY,
  api_secret: process.env.CLOUDINARY_SECRET
});

// Configure CORS properly
const allowedOrigins = process.env.ALLOWED_ORIGINS 
  ? process.env.ALLOWED_ORIGINS.split(',') 
  : ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:5174', 'http://localhost:8080', 'http://localhost:5002', 'http://127.0.0.1:8080'];

if (process.env.CORS_ORIGIN && !allowedOrigins.includes(process.env.CORS_ORIGIN)) {
  allowedOrigins.push(process.env.CORS_ORIGIN);
}

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(cookies());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use((req, res, next) => {
  if (req.path.includes('/dustbins/add') || req.path.includes('/ai/segregate')) {
    const uploadTimeout = 300000;
    req.setTimeout(uploadTimeout);
    res.setTimeout(uploadTimeout);
    req.socket.setTimeout(uploadTimeout);
  } else {
    req.setTimeout(30000);
    res.setTimeout(30000);
  }
  next();
});

app.get('/', (req, res) => {
  res.send('Welcome to the Waste Management System API');
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'Server is running', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/dustbins', dustbinRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/hospital', hospitalRoute);
app.use('/api/weather', weatherRoutes);
app.use('/api/products', productRoutes);
app.use('/api/routes', routeRoutes);

app.use((req, res) => {
  res.status(404).json({ 
    success: false, 
    message: `Route ${req.method} ${req.path} not found` 
  });
});

// Global Error Handler returning consistent json structures
app.use((err, req, res, next) => {
  const statusCode = err.statusCode || err.status || 500;
  const message = err.message || 'Something went wrong.';
  
  if (process.env.NODE_ENV === 'development') {
    console.error('❌ Server Error Log:', err);
  }
  
  return res.status(statusCode).json({
    success: false,
    message: process.env.NODE_ENV === 'development' ? message : 'Something went wrong.'
  });
});

const PORT = process.env.PORT || 5000;

mongoose.connect(process.env.MONGO_URI, {
  connectTimeoutMS: 10000,
  socketTimeoutMS: 45000,
})
  .then(() => {
    console.log('Connected to MongoDB');
    const server = app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
      console.log(`Health check: http://localhost:${PORT}/api/health`);
    });
    
    server.setTimeout(300000);
    
    server.on('clientError', (err, socket) => {
      console.error('Client Error:', err.code);
      if (err.code === 'ECONNRESET' || !socket.writable) {
        return;
      }
      socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
    });
  })
  .catch(err => {
    console.error('MongoDB Connection Error:', err.message);
    process.exit(1);
  });