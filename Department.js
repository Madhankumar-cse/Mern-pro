import mongoose from 'mongoose';

const departmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Department name is required'],
      trim: true,
      maxlength: [80, 'Department name cannot exceed 80 characters'],
    },
    code: {
      type: String,
      required: [true, 'Department code is required'],
      trim: true,
      uppercase: true,
      unique: true,
      maxlength: [16, 'Department code cannot exceed 16 characters'],
    },
    categoryName: {
      type: String,
      required: [true, 'Complaint category name is required'],
      trim: true,
      unique: true,
      maxlength: [50, 'Category name cannot exceed 50 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [300, 'Description cannot exceed 300 characters'],
    },
    headName: {
      type: String,
      trim: true,
      default: 'Unassigned',
      maxlength: [80, 'Head name cannot exceed 80 characters'],
    },
    contactEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    slaHours: {
      type: Number,
      default: 48,
      min: [1, 'SLA must be at least 1 hour'],
      max: [720, 'SLA cannot exceed 720 hours'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

export const Department = mongoose.models.Department || mongoose.model('Department', departmentSchema);
