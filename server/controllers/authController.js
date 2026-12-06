import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const passwordIsValid = (password) =>
  typeof password === 'string' &&
  password.length >= 8 &&
  Buffer.byteLength(password, 'utf8') <= 72;

const serializeUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
});

const createToken = (user) =>
  jwt.sign({}, process.env.JWT_SECRET, {
    subject: user._id.toString(),
    expiresIn: '7d',
    issuer: 'life-os-api',
    audience: 'life-os-client',
  });

const sendSession = (res, user, status = 200) =>
  res.status(status).json({ token: createToken(user), user: serializeUser(user) });

export const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};
    const normalizedName = typeof name === 'string' ? name.trim() : '';
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (!normalizedName || normalizedName.length > 80) {
      return res.status(400).json({ message: 'Enter a name up to 80 characters.' });
    }
    if (!emailPattern.test(normalizedEmail) || normalizedEmail.length > 254) {
      return res.status(400).json({ message: 'Enter a valid email address.' });
    }
    if (!passwordIsValid(password)) {
      return res.status(400).json({
        message: 'Password must be at least 8 characters and no more than 72 bytes.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name: normalizedName, email: normalizedEmail, passwordHash });
    sendSession(res, user, 201);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!normalizedEmail || typeof password !== 'string') {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
    const matches = user && (await bcrypt.compare(password, user.passwordHash));
    if (!matches) {
      return res.status(401).json({ message: 'Email or password is incorrect.' });
    }

    sendSession(res, user);
  } catch (error) {
    next(error);
  }
};

export const getProfile = (req, res) => {
  res.json({ user: serializeUser(req.user) });
};

export const updateProfile = async (req, res, next) => {
  try {
    const { name, email, currentPassword, newPassword } = req.body || {};
    const user = await User.findById(req.user._id).select('+passwordHash');
    if (!user) return res.status(401).json({ message: 'Authentication required.' });

    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim() || name.trim().length > 80) {
        return res.status(400).json({ message: 'Enter a name up to 80 characters.' });
      }
      user.name = name.trim();
    }

    if (email !== undefined) {
      const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
      if (!emailPattern.test(normalizedEmail) || normalizedEmail.length > 254) {
        return res.status(400).json({ message: 'Enter a valid email address.' });
      }
      user.email = normalizedEmail;
    }

    if (newPassword !== undefined && newPassword !== '') {
      if (typeof currentPassword !== 'string' || !currentPassword) {
        return res.status(400).json({ message: 'Enter your current password to change it.' });
      }
      if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
        return res.status(400).json({ message: 'Current password is incorrect.' });
      }
      if (!passwordIsValid(newPassword)) {
        return res.status(400).json({
          message: 'New password must be at least 8 characters and no more than 72 bytes.',
        });
      }
      user.passwordHash = await bcrypt.hash(newPassword, 12);
    }

    await user.save();
    res.json({ user: serializeUser(user) });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }
    next(error);
  }
};
