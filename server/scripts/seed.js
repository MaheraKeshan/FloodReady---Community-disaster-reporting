import 'dotenv/config';
import mongoose from 'mongoose';
import Incident from '../src/models/Incident.js';
import ReliefRequest from '../src/models/ReliefRequest.js';
if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required.');
await mongoose.connect(process.env.MONGODB_URI);
await Incident.deleteMany({ isDemo: true });
await ReliefRequest.deleteMany({ isDemo: true });
await Incident.insertMany([
  {
    title: 'Road flooding near bridge (sample)',
    description:
      'DEMO ONLY — This fictional report is for interface testing and does not describe a live incident or warning.',
    category: 'road_flooding',
    status: 'pending_review',
    district: 'Gampaha',
    locationLabel: 'Sample location near Gampaha',
    location: { type: 'Point', coordinates: [79.9997, 7.0917] },
    isDemo: true,
  },
  {
    title: 'Water level observation (sample)',
    description:
      'DEMO ONLY — This fictional record is not based on live river monitoring or official data.',
    category: 'rising_water',
    status: 'verified',
    district: 'Colombo',
    locationLabel: 'Sample point near Kelani River',
    location: { type: 'Point', coordinates: [79.88, 6.975] },
    lastVerifiedAt: new Date(),
    isDemo: true,
  },
  {
    title: 'Road obstruction (sample)',
    description: 'DEMO ONLY — Fictional historical example for testing the outdated status label.',
    category: 'road_obstruction',
    status: 'expired',
    district: 'Kandy',
    locationLabel: 'Sample location in Kandy',
    location: { type: 'Point', coordinates: [80.6337, 7.2906] },
    isDemo: true,
  },
]);
await ReliefRequest.insertMany([
  {
    title: 'Drinking water (sample)',
    description: 'DEMO ONLY — Fictional assistance request used to demonstrate the interface.',
    needType: 'Water',
    district: 'Gampaha',
    locationLabel: 'Sample community point',
    quantity: '20 packs',
    priority: 'urgent',
    status: 'open',
    isDemo: true,
  },
  {
    title: 'Dry food packs (sample)',
    description: 'DEMO ONLY — Fictional assistance request used to demonstrate the interface.',
    needType: 'Food',
    district: 'Colombo',
    locationLabel: 'Sample community point',
    quantity: '10 packs',
    priority: 'soon',
    status: 'coordinating',
    isDemo: true,
  },
]);
console.log('FloodReady demo records seeded. All inserted records are marked isDemo=true.');
await mongoose.disconnect();
