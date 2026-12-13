const mongoose = require('mongoose');
const { APP_STATUS } = require('../utils/constants');

const historySchema = new mongoose.Schema(
  {
    status: { type: String, enum: APP_STATUS, required: true },
    note: { type: String, trim: true, maxlength: 300, default: '' },
    by: { type: String, enum: ['student', 'recruiter', 'admin', 'system'], default: 'system' },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const applicationSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    profile: { type: mongoose.Schema.Types.ObjectId, ref: 'StudentProfile', required: true },
    drive: { type: mongoose.Schema.Types.ObjectId, ref: 'Drive', required: true },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    status: { type: String, enum: APP_STATUS, default: 'applied' },
    interview: {
      date: { type: String, default: '' }, // YYYY-MM-DD
      time: { type: String, default: '' }, // HH:mm
      mode: { type: String, enum: ['Online', 'Offline', ''], default: '' },
      venue: { type: String, trim: true, maxlength: 200, default: '' }, // room or meeting link
    },
    offerCtc: { type: Number, default: null }, // LPA, set when a full-time application is selected
    history: { type: [historySchema], default: [] }, // every status change, oldest first
  },
  { timestamps: true }
);

// One application per student per drive (database-level guarantee)
applicationSchema.index({ student: 1, drive: 1 }, { unique: true });
applicationSchema.index({ drive: 1, status: 1 });

module.exports = mongoose.model('Application', applicationSchema);
