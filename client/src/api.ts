import axios, { isAxiosError } from 'axios';
import type {
  AdminStats,
  AdminUser,
  ApiErrorBody,
  Incident,
  IncidentEvidence,
  IncidentStatus,
  ReliefRequest,
  ReliefStatus,
} from './types';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
export const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (!isAxiosError<ApiErrorBody>(error)) return fallback;
  return error.response?.data?.message || error.response?.data?.error || fallback;
}

export async function getIncidents(): Promise<Incident[]> {
  const { data } = await api.get('/incidents');
  return data.items as Incident[];
}
export async function getIncident(id: string): Promise<Incident> {
  const { data } = await api.get(`/incidents/${encodeURIComponent(id)}`);
  return data.item as Incident;
}
export async function createIncident(
  payload: {
    title: string;
    description: string;
    category: string;
    district: string;
    locationLabel: string;
    latitude: number;
    longitude: number;
  },
  evidence: File[],
): Promise<Incident> {
  const form = new FormData();
  for (const [key, value] of Object.entries(payload)) form.append(key, String(value));
  evidence.forEach((file) => form.append('evidence', file, file.name));
  const { data } = await api.post('/incidents', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.item as Incident;
}
export async function getReliefRequests(): Promise<ReliefRequest[]> {
  const { data } = await api.get('/relief');
  return data.items as ReliefRequest[];
}
export async function createReliefRequest(
  payload: Omit<ReliefRequest, '_id' | 'status' | 'createdAt' | 'isDemo'>,
): Promise<ReliefRequest> {
  const { data } = await api.post('/relief', payload);
  return data.item as ReliefRequest;
}
export async function loginAdmin(email: string, password: string): Promise<AdminUser> {
  const { data } = await api.post('/admin/login', { email, password });
  return data.user as AdminUser;
}
export async function getAdminMe(): Promise<AdminUser> {
  const { data } = await api.get('/admin/me');
  return data.user as AdminUser;
}
export async function logoutAdmin() {
  await api.post('/admin/logout');
}
export async function getAdminStats(): Promise<AdminStats> {
  const { data } = await api.get('/admin/stats');
  return data as AdminStats;
}
export async function getAdminIncidents(): Promise<Incident[]> {
  const { data } = await api.get('/admin/incidents');
  return data.items;
}
export async function getAdminIncidentEvidence(id: string): Promise<IncidentEvidence[]> {
  const { data } = await api.get(`/admin/incidents/${encodeURIComponent(id)}/evidence`);
  return data.items as IncidentEvidence[];
}
export async function getAdminEvidencePhoto(incidentId: string, evidenceId: string): Promise<Blob> {
  const { data } = await api.get(
    `/admin/incidents/${encodeURIComponent(incidentId)}/evidence/${encodeURIComponent(evidenceId)}`,
    { responseType: 'blob' },
  );
  return data as Blob;
}
export async function updateIncidentStatus(id: string, status: IncidentStatus, note = '') {
  const { data } = await api.patch(`/admin/incidents/${encodeURIComponent(id)}/status`, {
    status,
    note,
  });
  return data.item as Incident;
}
export async function deleteIncident(id: string) {
  await api.delete(`/admin/incidents/${encodeURIComponent(id)}`);
}
export async function getAdminRelief(): Promise<ReliefRequest[]> {
  const { data } = await api.get('/admin/relief');
  return data.items;
}
export async function updateReliefStatus(id: string, status: ReliefStatus) {
  const { data } = await api.patch(`/admin/relief/${encodeURIComponent(id)}/status`, { status });
  return data.item as ReliefRequest;
}
