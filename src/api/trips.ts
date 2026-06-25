import { http } from './http';
import type { Office } from './offices';

export type TripStatus = 'PLANNED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';

export type ParticipantStatus =
  | 'REQUESTED'
  | 'APPROVED'
  | 'REJECTED'
  | 'CANCELLED';

export interface Participant {
  id: number;
  userId: number;
  status: ParticipantStatus;
  user?: { id: number; fullName: string };
}

export interface Trip {
  id: number;
  driverId: number;
  officeId: number;
  originAddress: string;
  originLat: number;
  originLng: number;
  departureTime: string;
  totalSeats: number;
  freeSeats: number;
  status: TripStatus;
  distanceKm: number | null;
  etaMin: number | null;
  routePolyline: string | null;
  driver?: { id: number; fullName: string };
  office?: Office;
  participants?: Participant[];
  _count?: { participants: number };
}

export interface CreateTripPayload {
  officeId: number;
  originAddress: string;
  originLat: number;
  originLng: number;
  departureTime: string;
  totalSeats: number;
  distanceKm?: number;
  etaMin?: number;
}

export interface MyTrips {
  asDriver: Trip[];
  asPassenger: Trip[];
}

export async function getTrips(officeId?: number, date?: string) {
  const { data } = await http.get<Trip[]>('/trips', {
    params: { officeId, date },
  });
  return data;
}

export async function getTrip(id: number) {
  const { data } = await http.get<Trip>(`/trips/${id}`);
  return data;
}

export async function createTrip(payload: CreateTripPayload) {
  const { data } = await http.post<Trip>('/trips', payload);
  return data;
}

export async function updateTripStatus(id: number, status: TripStatus) {
  const { data } = await http.patch<Trip>(`/trips/${id}`, { status });
  return data;
}

export async function joinTrip(id: number) {
  const { data } = await http.post(`/trips/${id}/join`);
  return data;
}

export async function leaveTrip(id: number) {
  const { data } = await http.post(`/trips/${id}/leave`);
  return data;
}

export async function removeParticipant(id: number, userId: number) {
  const { data } = await http.delete(`/trips/${id}/participants/${userId}`);
  return data;
}

export async function getMyTrips() {
  const { data } = await http.get<MyTrips>('/trips/mine');
  return data;
}
