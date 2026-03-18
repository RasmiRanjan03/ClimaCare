import express from 'express';
import { signup, login } from '../controller/auth.controller.js';
import {checkAuth} from '../middlerware/checkauth.js';

const router = express.Router();

// ✅ Public Routes (no authentication required)
router.post('/signup', signup);
router.post('/login', login);
router.get('/checkAuth',checkAuth);

export default router;