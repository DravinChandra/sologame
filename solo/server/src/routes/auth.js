
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { User } from '../models.js';
import { firebaseAuth } from '../../firebaseAdmin.js';

const r = Router();

// Express 4 async error handler
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// Validation schemas
const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(100),
  name: z.string().max(30).optional()
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(100)
});

const googleSchema = z.object({
  idToken: z.string().min(1)
});

// Generate SOLO JWT
const generateToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is missing');
  }

  return jwt.sign(
    { id: user._id },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
};

// User response
const userResponse = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email
});

// REGISTER
r.post('/register', asyncHandler(async (req, res) => {
  const data = registerSchema.parse(req.body);

  const email = data.email.trim().toLowerCase();

  const existingUser = await User.exists({ email });

  if (existingUser) {
    return res.status(409).json({
      success: false,
      error: 'Email already registered'
    });
  }

  const passwordHash = await bcrypt.hash(data.password, 12);

  const user = await User.create({
    email,
    name: data.name?.trim() || 'Hunter',
    passwordHash
  });

  const token = generateToken(user);

  return res.status(201).json({
    success: true,
    message: 'Registration successful',
    token,
    user: userResponse(user)
  });
}));

// EMAIL / PASSWORD LOGIN
r.post('/login', asyncHandler(async (req, res) => {
  const data = loginSchema.parse(req.body);

  const email = data.email.trim().toLowerCase();

  const user = await User.findOne({ email });

  if (!user || !user.passwordHash) {
    return res.status(401).json({
      success: false,
      error: 'Invalid email or password'
    });
  }

  const isPasswordValid = await bcrypt.compare(
    data.password,
    user.passwordHash
  );

  if (!isPasswordValid) {
    return res.status(401).json({
      success: false,
      error: 'Invalid email or password'
    });
  }

  const token = generateToken(user);

  return res.status(200).json({
    success: true,
    message: 'Login successful',
    token,
    user: userResponse(user)
  });
}));

// GOOGLE LOGIN
r.post('/google', asyncHandler(async (req, res) => {
  const data = googleSchema.parse(req.body);

  // Verify Firebase ID token
  const decodedToken = await firebaseAuth.verifyIdToken(
    data.idToken,
    true
  );

  // Only accept verified Google email
  if (!decodedToken.email || !decodedToken.email_verified) {
    return res.status(401).json({
      success: false,
      error: 'Google email is not verified'
    });
  }

  const email = decodedToken.email.trim().toLowerCase();

  // Find existing SOLO account
  let user = await User.findOne({ email });

  let isNewUser = false;

  // Create account if it does not exist
  if (!user) {
    try {
      user = await User.create({
        email,
        name: decodedToken.name?.trim().slice(0, 30) || 'Hunter'
      });

      isNewUser = true;

    } catch (error) {
      // Handle simultaneous account creation
      if (error.code === 11000) {
        user = await User.findOne({ email });
      } else {
        throw error;
      }
    }
  }

  if (!user) {
    return res.status(500).json({
      success: false,
      error: 'Unable to create or find user'
    });
  }

  // Generate existing SOLO JWT
  const token = generateToken(user);

  return res.status(isNewUser ? 201 : 200).json({
    success: true,
    message: isNewUser
      ? 'Google registration successful'
      : 'Google login successful',
    token,
    user: userResponse(user)
  });
}));

// PROTECT MIDDLEWARE
export const protect = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: 'Authentication token missing'
    });
  }

  const token = authHeader.split(' ')[1];

  const decoded = jwt.verify(
    token,
    process.env.JWT_SECRET
  );

  const user = await User.findById(decoded.id);

  if (!user) {
    return res.status(401).json({
      success: false,
      error: 'User not found'
    });
  }

  req.user = user;

  next();
});

export default r;
