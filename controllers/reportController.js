import fs from 'fs';
import path from 'path';
import fetch from 'node-fetch';
import Report from '../models/Report.js';
import { planRouteGreedy } from '../utils/routePlanner.js';

const UPLOAD_DIR = path.join('public', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

export const showUploadForm = (req, res) => {
  res.render('upload');
};

export const handleUpload = async (req, res) => {
  try {
    if (!req.files || !req.files.image) {
      req.flash('error', 'Please upload an image');
      return res.redirect('/reports/upload');
    }

    const image = req.files.image;
    const filename = `${Date.now()}-${image.name.replace(/\s+/g, '_')}`;
    const savePath = path.join(UPLOAD_DIR, filename);
    await image.mv(savePath);

    // optional lat/lon from form
    const lat = req.body.lat ? parseFloat(req.body.lat) : null;
    const lon = req.body.lon ? parseFloat(req.body.lon) : null;
    const notes = req.body.notes || '';

    // call Hugging Face inference
    const HF_TOKEN = process.env.HF_API_KEY;
    if (!HF_TOKEN) {
      req.flash('error', 'HF API key missing in .env');
      return res.redirect('/reports/upload');
    }

    const model = process.env.MODEL_ID;
    const imgBuffer = fs.readFileSync(savePath);
    const response = await fetch(`https://router.huggingface.co/hf-inference/models/${model}`, {
      method: 'POST',
      headers: { 
        Authorization: `Bearer ${HF_TOKEN}`,
        'Content-Type': 'application/octet-stream'
      },
      body: imgBuffer
    });

    if (!response.ok) {
      const text = await response.text();
      console.error('Hugging Face error:', text);
      throw new Error(`HF API failed: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    // expected array: [{ label: 'dirty', score: 0.9 }, ...]
    let label = 'unknown', confidence = 0;
    if (Array.isArray(data) && data.length) {
      const best = data.sort((a, b) => b.score - a.score)[0];
      let rawLabel = (best.label || '').toLowerCase();
      confidence = best.score || 0;

      const cleanHints = ['road', 'street', 'sky', 'tree', 'building', 'grass', 'river', 'park'];
      const dirtyHints = ['garbage', 'mud', 'waste', 'trash', 'pollution', 'dump', 'mess'];

      if (dirtyHints.some(k => rawLabel.includes(k))) {
        label = 'dirty';
      } else if (cleanHints.some(k => rawLabel.includes(k))) {
        label = 'clean';
      } else {
        label = confidence < 0.3 ? 'clean' : 'dirty';
      }
    }

    // ✅ Save report in DB
    const report = await Report.create({
      user: req.session.user.id,
      imagePath: `/uploads/${filename}`,
      label,
      confidence,
      lat,
      lon,
      notes
    });

    // ✅ Fetch all reports again (newest first)
    const reports = await Report.find({}).sort({ createdAt: -1 }).lean();

    // ✅ Flash success message
    req.flash('success', `Prediction: ${label.toUpperCase()} (conf ${confidence.toFixed(3)})`);

    // ✅ Redirect to dashboard and focus on the newly uploaded report
    res.redirect(`/reports/dashboard?focus=${report._id}`);

  } catch (err) {
    console.error(err);
    req.flash('error', 'Upload or prediction failed');
    res.redirect('/reports/upload');
  }
};

export const showDashboard = async (req, res) => {
  const reports = await Report.find({}).sort({ createdAt: -1 }).lean();
  res.render('dashboard', { reports });
};

export const getRoute = async (req, res) => {
  try {
    // 1️⃣ Fetch only reports with GPS and DIRTY label
    const reports = await Report.find({
      lat: { $ne: null },
      lon: { $ne: null },
      label: 'dirty'
    }).lean();

    if (!reports.length) {
      req.flash('error', 'No dirty locations found');
      return res.redirect('/reports/dashboard');
    }

    // 2️⃣ Prepare data
    const points = reports.map(r => ({
      id: r._id.toString(),
      lat: r.lat,
      lon: r.lon,
      imagePath: r.imagePath,
      label: r.label,
      notes: r.notes
    }));

    // 3️⃣ Compute optimized route
    const route = planRouteGreedy(points);
    const routePoints = route.map(id => points.find(p => p.id === id));

    // 4️⃣ Render route.ejs
    res.render('route', { routePoints });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Failed to generate route plan');
    res.redirect('/reports/dashboard');
  }
};
