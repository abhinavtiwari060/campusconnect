import mongoose from 'mongoose';

const campusInfoSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [140, 'Title cannot exceed 140 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      maxlength: [80, 'Category cannot exceed 80 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      maxlength: [160, 'Location cannot exceed 160 characters'],
    },
    timings: {
      type: String,
      required: [true, 'Timings are required'],
      trim: true,
      maxlength: [160, 'Timings cannot exceed 160 characters'],
    },
    contactInformation: {
      type: String,
      required: [true, 'Contact information is required'],
      trim: true,
      maxlength: [200, 'Contact information cannot exceed 200 characters'],
    },
    isSample: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

campusInfoSchema.index({ category: 1, title: 1 });

export const CampusInfo = mongoose.model('CampusInfo', campusInfoSchema);
