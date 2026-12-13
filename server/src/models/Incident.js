import mongoose from 'mongoose';

const incidentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 5, maxlength: 100 },
    description: { type: String, required: true, trim: true, minlength: 15, maxlength: 1000 },
    category: {
      type: String,
      required: true,
      enum: [
        'road_flooding',
        'rising_water',
        'landslide',
        'road_obstruction',
        'infrastructure_damage',
        'other',
      ],
    },

    status: {
      type: String,
      required: true,
      enum: ['pending_review', 'verified', 'resolved', 'expired', 'rejected'],
      default: 'pending_review',
      index: true,
    },

    district: { type: String, required: true, trim: true, maxlength: 80, index: true },
    locationLabel: { type: String, required: true, trim: true, maxlength: 140 },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true },
    },
    evidence: [
      {
        fileId: { type: mongoose.Schema.Types.ObjectId, required: true },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],

    lastVerifiedAt: { type: Date },
    expiresAt: { type: Date, index: true },
    moderationHistory: [
      {
        actor: { type: String, maxlength: 254 },
        previousStatus: String,
        newStatus: String,
        note: { type: String, maxlength: 300 },
        at: { type: Date, default: Date.now },
      },
    ],
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true, versionKey: false },
);
incidentSchema.index({ location: '2dsphere' });
incidentSchema.index({ status: 1, createdAt: -1 });
export default mongoose.model('Incident', incidentSchema);
