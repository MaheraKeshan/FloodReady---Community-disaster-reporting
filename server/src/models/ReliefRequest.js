import mongoose from 'mongoose';
const reliefSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 4, maxlength: 100 },
    description: { type: String, required: true, trim: true, minlength: 10, maxlength: 700 },
    needType: {
      type: String,
      required: true,
      enum: [
        'Water',
        'Food',
        'Shelter',
        'Transport',
        'Medical supplies',
        'Hygiene supplies',
        'Other',
      ],
    },

    district: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
      index: true,
    },

    locationLabel: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },

    quantity: {
      type: String,
      trim: true,
      maxlength: 100,
    },

    priority: { type: String, enum: ['normal', 'soon', 'urgent'], default: 'soon' },

    status: {
      type: String,
      enum: ['pending_review', 'open', 'coordinating', 'fulfilled', 'rejected'],
      default: 'pending_review',
      index: true,
    },

    isDemo: {
      type: Boolean,
      default: false,
    },
    moderationHistory: [
      {
        actor: String,
        previousStatus: String,
        newStatus: String,
        at: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },

  { timestamps: true, versionKey: false },
);
reliefSchema.index({ status: 1, createdAt: -1 });
export default mongoose.model('ReliefRequest', reliefSchema);
