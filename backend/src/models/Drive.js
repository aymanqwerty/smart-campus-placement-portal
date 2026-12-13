const mongoose = require('mongoose');
const { BRANCH_CODES, DRIVE_TYPES, DRIVE_STATUS } = require('../utils/constants');
const { isValidDate } = require('../utils/time');

const nonEmpty = (v) => Array.isArray(v) && v.length > 0;

const driveSchema = new mongoose.Schema(
  {
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    title: { type: String, required: [true, 'Job title is required'], trim: true, maxlength: 100 },
    type: { type: String, enum: { values: DRIVE_TYPES, message: 'Type must be Full-time or Internship' }, default: 'Full-time' },
    description: { type: String, trim: true, maxlength: 3000, default: '' },
    location: { type: String, trim: true, maxlength: 80, default: '' },
    ctc: { type: Number, min: 0, max: 200, default: 0 }, // lakh per annum, for full-time roles
    stipend: { type: Number, min: 0, max: 500000, default: 0 }, // rupees per month, for internships
    openings: { type: Number, min: 1, max: 1000, default: 1 },
    eligibility: {
      minCgpa: { type: Number, min: 0, max: 10, default: 0 },
      maxBacklogs: { type: Number, min: 0, max: 50, default: 0 },
      branches: {
        type: [String],
        validate: [
          { validator: nonEmpty, message: 'Select at least one eligible branch' },
          { validator: (v) => v.every((b) => BRANCH_CODES.includes(b)), message: 'Invalid branch in eligibility' },
        ],
      },
      graduationYears: { type: [Number], validate: { validator: nonEmpty, message: 'Select at least one batch' } },
    },
    skills: { type: [String], default: [] },
    rounds: { type: [String], default: ['Aptitude test', 'Technical interview', 'HR interview'] },
    deadline: { type: String, required: [true, 'Deadline is required'], validate: [isValidDate, 'Deadline must be YYYY-MM-DD'] },
    driveDate: { type: String, default: '', validate: [(v) => !v || isValidDate(v), 'Drive date must be YYYY-MM-DD'] },
    status: { type: String, enum: DRIVE_STATUS, default: 'pending' },
  },
  { timestamps: true }
);

driveSchema.pre('validate', function checkPay() {
  if (this.type === 'Full-time' && !(this.ctc > 0)) this.invalidate('ctc', 'CTC (LPA) is required for full-time roles');
  if (this.type === 'Internship' && !(this.stipend > 0)) this.invalidate('stipend', 'Monthly stipend is required for internships');
});

driveSchema.index({ status: 1, deadline: 1 });

module.exports = mongoose.model('Drive', driveSchema);
