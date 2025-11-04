import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  imagePath: String,
  label: String,
  confidence: Number,
  lat: Number,
  lon: Number,
  notes: String
}, { timestamps: true });

export default mongoose.model('Report', reportSchema);
