
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { User } from '../models.js';

const r = Router();

// Async error handler for Express 4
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

// JWT token generator
const generateToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is missing in environment variables');
  }

  return jwt.sign(
    { id: user._id },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
};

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
    user: {
      id: user._id,
      name: user.name,
      email: user.email
    }
  });
}));

// LOGIN
r.post('/login', asyncHandler(async (req, res) => {
  const data = loginSchema.parse(req.body);

  const email = data.email.trim().toLowerCase();

  const user = await User.findOne({ email });

  if (!user) {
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
    user: {
      id: user._id,
      name: user.name,
      email: user.email
    }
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

  const decoded = jwt.verify(token, process.env.JWT_SECRET);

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
