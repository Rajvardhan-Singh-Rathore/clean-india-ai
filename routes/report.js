import express from 'express';
const router = express.Router();
import Report from "../models/Report.js";
import { ensureAuth } from '../controllers/authController.js';
import { isAuthority } from '../controllers/authController.js';

import {
  showUploadForm, handleUpload, showDashboard, getRoute
} from '../controllers/reportController.js';

router.get('/upload', ensureAuth, showUploadForm);
router.post('/upload', ensureAuth, handleUpload);

router.get('/dashboard', ensureAuth, showDashboard);

// route planning (simple nearest neighbor)
router.get('/route', ensureAuth, getRoute);

router.post('/mark-clean/:id', async (req, res) => {
  try {
    await Report.findByIdAndUpdate(req.params.id, { label: 'clean' });
    req.flash('success', 'Marked as cleaned!');
    res.redirect('/reports/route');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Failed to update status');
    res.redirect('/reports/route');
  }
});
router.get('/route', isAuthority, async (req, res) => {
  const dirtyReports = await Report.find({ label: 'dirty' });
  res.render('route', { routePoints: dirtyReports });
});

export default router;
