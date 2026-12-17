import { User } from '../models/User.js';
import { Notification } from '../models/Notification.js';
import { signToken } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import {
  cleanString,
  createHttpError,
  isValidEmail,
  validatePassword,
} from '../utils/validators.js';

export const register = asyncHandler(async (req, res) => {
  const name = cleanString(req.body.name, 80);
  const email = cleanString(req.body.email, 120).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const studentId = cleanString(req.body.studentId, 32);
  const departmentName = cleanString(req.body.departmentName, 80);
  const hostelBlock = cleanString(req.body.hostelBlock, 60);
  const roomNumber = cleanString(req.body.roomNumber, 24);
  const phone = cleanString(req.body.phone, 24);

  if (!name || name.length < 2) {
    throw createHttpError(400, 'Please enter your full name (at least 2 characters).');
  }
  if (!isValidEmail(email)) {
    throw createHttpError(400, 'Please enter a valid email address.');
  }
  const passwordError = validatePassword(password);
  if (passwordError) {
    throw createHttpError(400, passwordError);
  }

  const existing = await User.findOne({ email });
  if (existing) {
    throw createHttpError(409, 'An account with this email address already exists.');
  }

  // Public self-registration strictly creates student accounts
  const user = await User.create({
    name,
    email,
    password,
    role: 'student',
    studentId: studentId || `STU-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
    departmentName: departmentName || 'General Studies',
    hostelBlock,
    roomNumber,
    phone,
    lastLoginAt: new Date(),
  });

  await Notification.create({
    recipient: user._id,
    title: 'Welcome to CampusCare',
    message: 'Your student account is active. You can submit and track campus complaints anytime.',
    type: 'system',
  });

  const token = signToken(user);
  res.status(201).json({
    token,
    user: user.toSafeObject(),
  });
});

export const login = asyncHandler(async (req, res) => {
  const email = cleanString(req.body.email, 120).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!isValidEmail(email) || !password) {
    throw createHttpError(400, 'Please enter both email address and password.');
  }

  const user = await User.findOne({ email })
    .select('+password')
    .populate('department', 'name code categoryName');

  if (!user) {
    throw createHttpError(401, 'Invalid email address or password.');
  }

  if (!user.isActive) {
    throw createHttpError(403, 'Your account is currently deactivated. Contact campus administration.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw createHttpError(401, 'Invalid email address or password.');
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  const token = signToken(user);
  res.json({
    token,
    user: user.toSafeObject(),
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({ user: req.user.toSafeObject() });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate('department', 'name code categoryName');
  if (!user) {
    throw createHttpError(404, 'User account not found.');
  }

  const name = cleanString(req.body.name, 80);
  if (name) {
    if (name.length < 2) {
      throw createHttpError(400, 'Name must be at least 2 characters.');
    }
    user.name = name;
  }

  if (typeof req.body.phone === 'string') user.phone = cleanString(req.body.phone, 24);
  if (typeof req.body.bio === 'string') user.bio = cleanString(req.body.bio, 240);

  if (user.role === 'student') {
    if (typeof req.body.studentId === 'string') user.studentId = cleanString(req.body.studentId, 32);
    if (typeof req.body.departmentName === 'string')
      user.departmentName = cleanString(req.body.departmentName, 80);
    if (typeof req.body.hostelBlock === 'string')
      user.hostelBlock = cleanString(req.body.hostelBlock, 60);
    if (typeof req.body.roomNumber === 'string')
      user.roomNumber = cleanString(req.body.roomNumber, 24);
  }

  await user.save();
  res.json({
    message: 'Profile updated successfully.',
    user: user.toSafeObject(),
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const currentPassword = typeof req.body.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';

  if (!currentPassword || !newPassword) {
    throw createHttpError(400, 'Both current password and new password are required.');
  }

  const passwordError = validatePassword(newPassword);
  if (passwordError) {
    throw createHttpError(400, passwordError);
  }

  const user = await User.findById(req.user._id).select('+password');
  if (!user) {
    throw createHttpError(404, 'User not found.');
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw createHttpError(401, 'Current password is incorrect.');
  }

  user.password = newPassword;
  await user.save();

  res.json({ message: 'Password updated successfully.' });
});
