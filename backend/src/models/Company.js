const mongoose = require('mongoose');

// One company per recruiter account. A recruiter can post drives only after the TPO approves the company.
const companySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    name: { type: String, required: [true, 'Company name is required'], trim: true, maxlength: 80 },
    website: { type: String, trim: true, default: '' },
    industry: { type: String, trim: true, maxlength: 60, default: '' },
    location: { type: String, trim: true, maxlength: 80, default: '' },
    about: { type: String, trim: true, maxlength: 800, default: '' },
    isApproved: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Company', companySchema);
