// routes/auth.js — fixed: Bearer token always takes priority over cookie

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const OTP = require('../models/OTP');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { generateOTP, sendEmailOTP, sendPasswordResetEmail } = require('../utils/emailService');

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret';
const COOKIE_NAME = 'token';

function sendToken(res, user) {
  const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: '30d' });
  // res.cookie(COOKIE_NAME, token, {
  //   httpOnly: true,
  //   secure: process.env.NODE_ENV === 'production',
  //   sameSite: 'lax',
  //   maxAge: 30 * 24 * 60 * 60 * 1000,
  // });
  return token;
}

// Send OTP for signup
router.post('/send-otp', async (req, res) => {
  console.log('========================================');
  console.log('📧 [SEND OTP] Request received');
  console.log('Request body:', JSON.stringify(req.body, null, 2));
  console.log('Timestamp:', new Date().toISOString());
  
  try {
    const { email } = req.body || {};
    console.log('📧 [SEND OTP] Email received:', email);
    
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      console.log('❌ [SEND OTP] Invalid email format:', email);
      return res.status(400).json({ ok: false, message: 'Valid email address is required' });
    }

    const existingUser = await User.findOne({ email: String(email).toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ ok: false, message: 'Email address already registered' });
    }

    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await OTP.deleteMany({ email, purpose: 'signup', verified: false });
    const otpRecord = await OTP.create({ email, otp, purpose: 'signup', expiresAt });

    const emailResult = await sendEmailOTP(email, otp);
    if (!emailResult.ok) {
      return res.status(500).json({ ok: false, message: 'Failed to send OTP' });
    }

    console.log('✅ [SEND OTP] OTP sent successfully!');
    console.log('========================================\n');
    return res.json({ ok: true, message: 'OTP sent successfully' });
  } catch (e) {
    console.error('❌ [SEND OTP] Error occurred:', e);
    return res.status(500).json({ ok: false, message: 'Server error' });
  }
});

// Verify OTP
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body || {};
    if (!email || !otp) {
      return res.status(400).json({ ok: false, message: 'Email and OTP are required' });
    }

    const otpRecord = await OTP.findOne({
      email, otp, purpose: 'signup', verified: false,
      expiresAt: { $gt: new Date() },
    });

    if (!otpRecord) {
      return res.status(400).json({ ok: false, message: 'Invalid or expired OTP' });
    }

    otpRecord.verified = true;
    await otpRecord.save();

    return res.json({ ok: true, message: 'OTP verified successfully' });
  } catch (e) {
    console.error('Verify OTP error:', e);
    return res.status(500).json({ ok: false, message: 'Server error' });
  }
});

// Sign up
router.post('/signup', async (req, res) => {
  const { name, email, password, otp } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ ok: false, message: 'Missing required fields' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ ok: false, message: 'Valid email address is required' });
  }
  if (!otp) {
    return res.status(400).json({ ok: false, message: 'OTP is required' });
  }

  try {
    const otpRecord = await OTP.findOne({
      email, otp, purpose: 'signup', verified: true,
      expiresAt: { $gt: new Date() },
    });

    if (!otpRecord) {
      return res.status(400).json({ ok: false, message: 'Invalid or expired OTP. Please request a new OTP.' });
    }

    const existingEmail = await User.findOne({ email: String(email).toLowerCase() });
    if (existingEmail) {
      return res.status(400).json({ ok: false, message: 'Email already in use' });
    }

    const hash = await bcrypt.hash(password, 10);
    const adminEmail = (process.env.ADMIN_EMAIL || '').toLowerCase();
    const role = String(email).toLowerCase() === adminEmail && adminEmail ? 'admin' : 'user';
    const user = await User.create({ name, email: String(email).toLowerCase(), phone: '', passwordHash: hash, role });

    await OTP.deleteOne({ _id: otpRecord._id });

    const token = sendToken(res, user);
    return res.json({ ok: true, user: { id: user._id, name: user.name, email: user.email, role: user.role }, token });
  } catch (e) {
    console.error('Signup error:', e);
    return res.status(500).json({ ok: false, message: 'Server error' });
  }
});

// Login
router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ ok: false, message: 'Missing fields' });
  
  // Clear all existing cookies to prevent token contamination
  res.clearCookie(COOKIE_NAME, { path: '/' });
  res.clearCookie('admin_token', { path: '/' });
  res.clearCookie('user_role', { path: '/' });
  
  try {
    const user = await User.findOne({ email: String(email).toLowerCase() });
    console.log('🔍 [LOGIN] Looking for user with email:', email);
    console.log('🔍 [LOGIN] Found user:', user ? { id: user._id, email: user.email, role: user.role } : 'NOT FOUND');
    
    if (!user) return res.status(400).json({ ok: false, message: 'Invalid credentials' });
    const ok = await user.verifyPassword(password);
    if (!ok) return res.status(400).json({ ok: false, message: 'Invalid credentials' });
    
    const token = sendToken(res, user);
    console.log('🔍 [LOGIN] Generated token for user:', { id: user._id, email: user.email, role: user.role });
    console.log('🔍 [LOGIN] Token (first 20 chars):', token.substring(0, 20) + '...');
    
    return res.json({ ok: true, user: { id: user._id, name: user.name, email: user.email, role: user.role }, token });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ ok: false, message: 'Server error' });
  }
});

// ✅ FIXED: Current user — Bearer token takes priority over cookie
router.get('/me', async (req, res) => {
  console.log('[AUTH /me] Request received');
  const authHeader = req.headers && req.headers.authorization;
  console.log('[AUTH /me] Authorization Header:', authHeader ? authHeader.substring(0, 50) + '...' : 'None');

  // ✅ Bearer token wins — checked FIRST, cookie is only fallback
  const token =
    (authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null) ||
    (req.cookies && req.cookies[COOKIE_NAME]) ||
    req.query.token ||
    null;

  console.log('[AUTH /me] Using token:', token ? token.substring(0, 20) + '...' : 'None');
    
  if (!token) return res.json({ ok: false, message: 'Not authenticated' });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    console.log('[AUTH /me] Token decoded:', { id: decoded.id, role: decoded.role });
    
    const user = await User.findById(decoded.id).select('-passwordHash');
    console.log('[AUTH /me] User found in DB by ID:', decoded.id, 'User data:', user ? { id: user._id, email: user.email, role: user.role } : 'null');
    
    if (!user) return res.json({ ok: false, message: 'Not authenticated' });
    
    const responseData = { ok: true, user: { id: user._id, name: user.name, email: user.email, role: user.role } };
    console.log('[AUTH /me] Response data:', responseData);
    return res.json(responseData);
  } catch (e) {
    console.log('[AUTH /me] JWT verification failed:', e.message);
    return res.json({ ok: false, message: 'Not authenticated' });
  }
});

// Update profile
router.put('/me', requireAuth, async (req, res) => {
 
  try {
    const updates = {};
    const { name, phone, address1, address2, city, state, pincode } = req.body || {};
    if (name) updates.name = name;
    if (phone) updates.phone = phone;
    if (address1 !== undefined) updates.address1 = address1;
    if (address2 !== undefined) updates.address2 = address2;
    if (city !== undefined) updates.city = city;
    if (state !== undefined) updates.state = state;
    if (pincode !== undefined) updates.pincode = pincode;
    const doc = await User.findByIdAndUpdate(req.user._id, updates, { new: true }).select('-passwordHash');
    return res.json({ ok: true, user: doc });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ ok: false, message: 'Server error' });
  }
});

// Update profile (alias)
router.patch('/profile', requireAuth, async (req, res) => {
  try {
    const updates = {};
    const { name, phone, address1, address2, city, state, pincode } = req.body || {};
    if (name) updates.name = name;
    if (phone) updates.phone = phone;
    if (address1 !== undefined) updates.address1 = address1;
    if (address2 !== undefined) updates.address2 = address2;
    if (city !== undefined) updates.city = city;
    if (state !== undefined) updates.state = state;
    if (pincode !== undefined) updates.pincode = pincode;
    const doc = await User.findByIdAndUpdate(req.user._id, updates, { new: true }).select('-passwordHash');
    return res.json({ ok: true, user: doc });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ ok: false, message: 'Server error' });
  }
});

// Change password
router.post('/change-password', requireAuth, async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body || {};
    if (!oldPassword || !newPassword) return res.status(400).json({ ok: false, message: 'Missing fields' });
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ ok: false, message: 'User not found' });
    const ok = await user.verifyPassword(oldPassword);
    if (!ok) return res.status(400).json({ ok: false, message: 'Invalid password' });
    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await user.save();
    return res.json({ ok: true });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ ok: false, message: 'Server error' });
  }
});

// Admin: list users
router.get('/users', requireAuth, requireAdmin, async (req, res) => {
  try {
    const docs = await User.find().select('-passwordHash').lean();
    return res.json({ ok: true, data: docs });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ ok: false, message: 'Server error' });
  }
});

// Admin: delete user
router.delete('/users/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    return res.json({ ok: true });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ ok: false, message: 'Server error' });
  }
});

// Admin: update user role
router.put('/users/:id/role', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { role } = req.body || {};
    if (!['user', 'admin'].includes(role)) return res.status(400).json({ ok: false, message: 'Invalid role' });
    const doc = await User.findByIdAndUpdate(req.params.id, { role }, { new: true }).select('-passwordHash');
    if (!doc) return res.status(404).json({ ok: false, message: 'Not found' });
    return res.json({ ok: true, data: doc });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ ok: false, message: 'Server error' });
  }
});

// Forgot password
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body || {};
    if (!email) return res.status(400).json({ ok: false, message: 'Email is required' });

    const user = await User.findOne({ email: String(email).toLowerCase() });
    if (!user) return res.json({ ok: true, message: 'If email exists, a reset link has been sent' });

    const resetToken = jwt.sign({ id: user._id, type: 'reset' }, JWT_SECRET, { expiresIn: '1h' });
    user.resetToken = resetToken;
    user.resetTokenExpiry = new Date(Date.now() + 3600000);
    await user.save();

    console.log(`Password reset token for ${email}:`, resetToken);

    // Send email with reset link
    const emailResult = await sendPasswordResetEmail(email, resetToken);
    if (!emailResult.ok) {
      console.error('Failed to send password reset email:', emailResult.error);
      // Still return success to prevent email enumeration
    }

    return res.json({ ok: true, message: 'If email exists, a reset link has been sent' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ ok: false, message: 'Server error' });
  }
});

// Reset password
router.post('/reset-password', async (req, res) => {
  console.log('========================================');
  console.log('🔑 [RESET PASSWORD] Request received');
  console.log('Request body:', JSON.stringify(req.body, null, 2));
  console.log('Timestamp:', new Date().toISOString());

  try {
    const { token, newPassword } = req.body || {};
    console.log('🔑 [RESET PASSWORD] Token present:', !!token);
    console.log('🔑 [RESET PASSWORD] Token length:', token?.length);
    console.log('🔑 [RESET PASSWORD] Token start:', token?.substring(0, 20) + '...');
    console.log('🔑 [RESET PASSWORD] New password present:', !!newPassword);
    console.log('🔑 [RESET PASSWORD] New password length:', newPassword?.length);

    if (!token || !newPassword) {
      console.log('❌ [RESET PASSWORD] Missing fields - token:', !!token, 'newPassword:', !!newPassword);
      return res.status(400).json({ ok: false, message: 'Missing fields' });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
      console.log('✅ [RESET PASSWORD] Token decoded successfully:', { id: decoded.id, type: decoded.type });
    } catch (e) {
      console.log('❌ [RESET PASSWORD] Token verification failed:', e.message);
      return res.status(400).json({ ok: false, message: 'Invalid or expired reset link' });
    }

    if (decoded.type !== 'reset') {
      console.log('❌ [RESET PASSWORD] Invalid token type:', decoded.type);
      return res.status(400).json({ ok: false, message: 'Invalid token' });
    }

    const user = await User.findById(decoded.id);
    console.log('🔑 [RESET PASSWORD] User found:', !!user);
    if (!user) {
      console.log('❌ [RESET PASSWORD] User not found with ID:', decoded.id);
      return res.status(404).json({ ok: false, message: 'User not found' });
    }

    console.log('🔑 [RESET PASSWORD] User reset token expiry:', user.resetTokenExpiry);
    console.log('🔑 [RESET PASSWORD] Current time:', new Date());
    if (user.resetTokenExpiry && new Date() > user.resetTokenExpiry) {
      console.log('❌ [RESET PASSWORD] Reset link has expired');
      return res.status(400).json({ ok: false, message: 'Reset link has expired' });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    user.resetToken = null;
    user.resetTokenExpiry = null;
    await user.save();

    console.log('✅ [RESET PASSWORD] Password reset successfully for user:', user.email);
    console.log('========================================\n');
    return res.json({ ok: true, message: 'Password reset successfully' });
  } catch (e) {
    console.error('❌ [RESET PASSWORD] Error occurred:', e);
    return res.status(500).json({ ok: false, message: 'Server error' });
  }
});

// Addresses
router.get('/addresses', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('addresses');
    return res.json({ ok: true, data: user?.addresses || [] });
  } catch (e) {
    return res.status(500).json({ ok: false, message: 'Server error' });
  }
});

router.post('/addresses', requireAuth, async (req, res) => {
  try {
    const { name, phone, houseNumber, area, city, state, pincode, landmark, isDefault } = req.body || {};
    if (!name || !phone || !houseNumber || !area || !city || !state || !pincode) {
      return res.status(400).json({ ok: false, message: 'Missing required fields' });
    }
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ ok: false, message: 'User not found' });
    if (isDefault) user.addresses.forEach(a => { a.isDefault = false; });
    user.addresses.push({ name, phone, houseNumber, area, city, state, pincode, landmark: landmark || '', isDefault: !!isDefault });
    await user.save();
    return res.json({ ok: true, data: user.addresses });
  } catch (e) {
    return res.status(500).json({ ok: false, message: 'Server error' });
  }
});

router.put('/addresses/:addressId', requireAuth, async (req, res) => {
  try {
    const { addressId } = req.params;
    const { name, phone, houseNumber, area, city, state, pincode, landmark, isDefault } = req.body || {};
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ ok: false, message: 'User not found' });
    const address = user.addresses.id(addressId);
    if (!address) return res.status(404).json({ ok: false, message: 'Address not found' });
    if (name) address.name = name;
    if (phone) address.phone = phone;
    if (houseNumber) address.houseNumber = houseNumber;
    if (area) address.area = area;
    if (city) address.city = city;
    if (state) address.state = state;
    if (pincode) address.pincode = pincode;
    if (landmark !== undefined) address.landmark = landmark;
    if (isDefault) { user.addresses.forEach(a => { a.isDefault = false; }); address.isDefault = true; }
    else if (isDefault === false) address.isDefault = false;
    await user.save();
    return res.json({ ok: true, data: user.addresses });
  } catch (e) {
    return res.status(500).json({ ok: false, message: 'Server error' });
  }
});

router.delete('/addresses/:addressId', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ ok: false, message: 'User not found' });
    user.addresses.id(req.params.addressId).deleteOne();
    await user.save();
    return res.json({ ok: true, data: user.addresses });
  } catch (e) {
    return res.status(500).json({ ok: false, message: 'Server error' });
  }
});

// Bank details
router.get('/bank-details', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('bankDetails');
    return res.json({ ok: true, data: user?.bankDetails || [] });
  } catch (e) {
    return res.status(500).json({ ok: false, message: 'Server error' });
  }
});

router.post('/bank-details', requireAuth, async (req, res) => {
  try {
    const { accountHolderName, bankName, accountNumber, ifscCode, branch, isDefault } = req.body || {};
    if (!accountHolderName || !bankName || !accountNumber || !ifscCode) {
      return res.status(400).json({ ok: false, message: 'Missing required fields' });
    }
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ ok: false, message: 'User not found' });
    if (isDefault) user.bankDetails.forEach(b => { b.isDefault = false; });
    user.bankDetails.push({ accountHolderName, bankName, accountNumber, ifscCode, branch: branch || '', isDefault: !!isDefault });
    await user.save();
    return res.json({ ok: true, data: user.bankDetails });
  } catch (e) {
    return res.status(500).json({ ok: false, message: 'Server error' });
  }
});

router.put('/bank-details/:bankId', requireAuth, async (req, res) => {
  try {
    const { accountHolderName, bankName, accountNumber, ifscCode, branch, isDefault } = req.body || {};
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ ok: false, message: 'User not found' });
    const bankDetails = user.bankDetails.id(req.params.bankId);
    if (!bankDetails) return res.status(404).json({ ok: false, message: 'Bank details not found' });
    if (accountHolderName) bankDetails.accountHolderName = accountHolderName;
    if (bankName) bankDetails.bankName = bankName;
    if (accountNumber) bankDetails.accountNumber = accountNumber;
    if (ifscCode) bankDetails.ifscCode = ifscCode;
    if (branch !== undefined) bankDetails.branch = branch;
    if (isDefault) { user.bankDetails.forEach(b => { b.isDefault = false; }); bankDetails.isDefault = true; }
    else if (isDefault === false) bankDetails.isDefault = false;
    await user.save();
    return res.json({ ok: true, data: user.bankDetails });
  } catch (e) {
    return res.status(500).json({ ok: false, message: 'Server error' });
  }
});

router.delete('/bank-details/:bankId', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ ok: false, message: 'User not found' });
    user.bankDetails.id(req.params.bankId).deleteOne();
    await user.save();
    return res.json({ ok: true, data: user.bankDetails });
  } catch (e) {
    return res.status(500).json({ ok: false, message: 'Server error' });
  }
});

// ✅ Logout — clears cookie so it stops interfering with Bearer token auth
router.post('/logout', (req, res) => {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });
  return res.json({ ok: true });
});

module.exports = router;