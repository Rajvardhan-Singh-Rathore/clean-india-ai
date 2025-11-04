import express from 'express';
const router = express.Router();
import { showRegister, registerUser, showLogin, loginUser, logoutUser, registerAuthority, isAuthority } from '../controllers/authController.js';

router.get('/register', showRegister);
router.post('/register', registerUser);

router.get('/login', showLogin);
router.post('/login', loginUser);

router.get('/logout', logoutUser);

// ✅ Authority registration form (GET)
router.get('/register-authority',(req, res) => {
  res.render('registerAuthority', { title: 'Register Authority' });
});

// ✅ Handle authority registration (POST)
router.post('/register-authority', registerAuthority);


export default router;
