const mongoose = require('mongoose');
const { BRANCH_CODES } = require('../utils/constants');

// Academic fields: changing any of them after verification sends the profile back for re-verification
const ACADEMIC_FIELDS = ['rollNo', 'branch', 'graduationYear', 'cgpa', 'backlogs', 'tenthPercent', 'twelfthPercent'];

const studentProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    rollNo: { type: String, required: [true, 'Roll number is required'], unique: true, uppercase: true, trim: true, maxlength: 20 },
    branch: { type: String, required: [true, 'Branch is required'], enum: { values: BRANCH_CODES, message: 'Invalid branch' } },
    graduationYear: { type: Number, required: [true, 'Graduation year is required'], min: 2020, max: 2035 },
    cgpa: { type: Number, required: [true, 'CGPA is required'], min: [0, 'CGPA must be 0-10'], max: [10, 'CGPA must be 0-10'] },
    backlogs: { type: Number, default: 0, min: 0, max: 50 },
    tenthPercent: { type: Number, min: 0, max: 100, default: null },
    twelfthPercent: { type: Number, min: 0, max: 100, default: null },
    skills: {
      type: [String],
      default: [],
      validate: { validator: (v) => v.length <= 20, message: 'At most 20 skills' },
    },
    resumeUrl: { type: String, trim: true, default: '' },
    linkedin: { type: String, trim: true, default: '' },
    github: { type: String, trim: true, default: '' },
    about: { type: String, trim: true, maxlength: 600, default: '' },
    isVerified: { type: Boolean, default: false }, // set by the TPO
    verifiedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

studentProfileSchema.statics.ACADEMIC_FIELDS = ACADEMIC_FIELDS;

module.exports = mongoose.model('StudentProfile', studentProfileSchema);
