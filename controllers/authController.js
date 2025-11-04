import bcrypt from 'bcrypt';
import User from '../models/User.js';

export const showRegister = (req, res) => res.render('register');
export const showLogin = (req, res) => res.render('login');

export const registerUser = async (req, res) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
      req.flash('error', 'All fields required'); return res.redirect('/auth/register');
    }
    const existing = await User.findOne({ email });
    if (existing) { req.flash('error', 'Email exists'); return res.redirect('/auth/register'); }
    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ username, email, password: hashed });
    req.flash('success', 'Registered — please login');
    res.redirect('/reports/upload');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Registration failed'); res.redirect('/auth/register');
  }
};

export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) { req.flash('error', 'Invalid credentials'); return res.redirect('/auth/login'); }
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) { req.flash('error', 'Invalid credentials'); return res.redirect('/auth/login'); }
    req.session.user = { id: user._id, username: user.username, email: user.email, role: user.role};
    req.flash('success', 'Logged in');
    res.redirect('/reports/upload');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Login failed'); res.redirect('/auth/login');
  }
};

export const logoutUser = (req, res) => {
  req.session.destroy(()=>res.redirect('/'));
};

// middleware for routes
export const ensureAuth = (req, res, next) => {
  if (!req.session.user) {
    req.flash('error', 'Please login'); return res.redirect('/auth/login');
  }
  next();
};
export const isAuthority = (req, res, next) => {
  if (req.session.user && req.user.role === 'authority') {
    return next();
  }
  req.flash('error', 'Access denied: only authorities can view this page.');
  res.redirect('/');
}

export const registerAuthority = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      req.flash('error', 'Email already exists');
      return res.redirect('/auth/register-authority');
    }

    const hashed = await bcrypt.hash(password, 10);
    const user = new User({
      username,
      email,
      password: hashed,
      role: 'authority'
    });

    await user.save();

    req.flash('success', 'Authority account created successfully!');
    res.redirect('/auth/login');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Failed to create authority account');
    res.redirect('/auth/register-authority');
  }
};

