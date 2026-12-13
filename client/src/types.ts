export type IncidentStatus = 'pending_review' | 'verified' | 'resolved' | 'expired' | 'rejected';
export type IncidentCategory =
  | 'road_flooding'
  | 'rising_water'
  | 'landslide'
  | 'road_obstruction'
  | 'infrastructure_damage'
  | 'other';
export interface AdminUser {
  email: string;
  role: 'admin';
}
export interface AdminStats {
  pendingIncidents: number;
  verifiedIncidents: number;
  expiredIncidents: number;
  openRelief: number;
}
export interface Incident {
  _id: string;
  title: string;
  description: string;
  category: IncidentCategory;
  status: IncidentStatus;
  district: string;
  locationLabel: string;
  coordinates: { latitude: number; longitude: number };
  createdAt: string;
  updatedAt: string;
  lastVerifiedAt?: string;
  expiresAt?: string;
  isDemo?: boolean;
  evidenceCount?: number;
}
export interface IncidentEvidence {
  id: string;
  uploadedAt: string;
}
export type ReliefStatus = 'pending_review' | 'open' | 'coordinating' | 'fulfilled' | 'rejected';
export interface ReliefRequest {
  _id: string;
  title: string;
  description: string;
  needType: string;
  district: string;
  locationLabel: string;
  quantity?: string;
  priority: 'normal' | 'soon' | 'urgent';
  status: ReliefStatus;
  createdAt: string;
  isDemo?: boolean;
}
export interface ApiErrorBody {
  error?: string;
  code?: string;
  message?: string;
  requestId?: string;
  details?: Array<{ path: string; message: string }>;
}
