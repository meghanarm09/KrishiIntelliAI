import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const generateToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured');
  }
  return jwt.sign({ id: user._id.toString(), role: user.role }, process.env.JWT_SECRET, {
    expiresIn: '30d',
  });
};

export const register = async (req, res, next) => {
  try {
    const { name, email, password, role, phone, location, farmSizeAcres, businessType, operatingDistricts } = req.body;

    if (!name?.trim() || !email?.trim() || !password || !role || !phone?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, password, phone, and role',
      });
    }

    if (!['farmer', 'buyer', 'transporter'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Role must be farmer, buyer, or transporter',
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(400).json({
        success: false,
        message: 'A user with this email already exists',
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role,
      phone: phone.trim(),
      location: {
        village: location?.village || '',
        district: location?.district || 'Pune',
        state: location?.state || 'Maharashtra',
      },
      farmSizeAcres: farmSizeAcres || 0,
      businessType: businessType || 'Wholesaler / Mandi Trader',
      operatingDistricts: operatingDistricts || ['Pune', 'Nashik', 'Mumbai'],
    });

    const token = generateToken(user);

    res.status(201).json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        location: user.location,
        rating: user.rating,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password',
      });
    }

    const user = await User.findOne({ email: String(email).trim().toLowerCase() }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. User not found.',
      });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. Incorrect password.',
      });
    }

    const token = generateToken(user);

    res.status(200).json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        location: user.location,
        rating: user.rating,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    const { name, phone, location, farmSizeAcres, businessType, operatingDistricts } = req.body;
    
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (name) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (location) user.location = { ...user.location, ...location };
    if (farmSizeAcres !== undefined) user.farmSizeAcres = farmSizeAcres;
    if (businessType) user.businessType = businessType;
    if (operatingDistricts) user.operatingDistricts = operatingDistricts;

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user,
    });
  } catch (error) {
    next(error);
  }
};
