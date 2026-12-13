const mongoose = require('mongoose');
const { ANNOUNCEMENT_AUDIENCE } = require('../utils/constants');

const announcementSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Title is required'], trim: true, maxlength: 120 },
    body: { type: String, required: [true, 'Message is required'], trim: true, maxlength: 2000 },
    audience: { type: String, enum: ANNOUNCEMENT_AUDIENCE, default: 'all' },
    pinned: { type: Boolean, default: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Announcement', announcementSchema);
