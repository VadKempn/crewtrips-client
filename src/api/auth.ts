import { http } from './http';

export type MemberStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type MemberKind = 'EMPLOYEE' | 'DRIVER';

export interface User {
  id: number;
  email: string;
  fullName: string;
  role: 'ADMIN' | 'USER';
  status: MemberStatus;
  kind: MemberKind;
  companyId: number;
  city: string | null;
  homeAddress: string | null;
  homeLat: number | null;
  homeLng: number | null;
  company?: { id: number; name: string; emailDomain: string };
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
  kind: MemberKind;
}

export interface RegisterResult {
  status: string;
  message: string;
}

export interface Member {
  id: number;
  email: string;
  fullName: string;
  role: 'ADMIN' | 'USER';
  status: MemberStatus;
  kind: MemberKind;
}

export interface RegisterCompanyPayload {
  companyName: string;
  emailDomain: string;
  email: string;
  password: string;
  fullName: string;
}

export interface UpdateProfilePayload {
  city?: string;
  homeAddress?: string;
  homeLat?: number;
  homeLng?: number;
}

export async function login(payload: LoginPayload) {
  const { data } = await http.post<User>('/auth/login', payload);
  return data;
}

export async function register(payload: RegisterPayload) {
  const { data } = await http.post<RegisterResult>('/auth/register', payload);
  return data;
}

export async function registerCompany(payload: RegisterCompanyPayload) {
  const { data } = await http.post<User>('/auth/register-company', payload);
  return data;
}

export async function logout() {
  await http.post('/auth/logout');
}

export async function me() {
  const { data } = await http.get<User>('/auth/me');
  return data;
}

export async function updateProfile(payload: UpdateProfilePayload) {
  const { data } = await http.patch<User>('/auth/me', payload);
  return data;
}

export async function getMembers() {
  const { data } = await http.get<Member[]>('/auth/members');
  return data;
}

export async function approveMember(id: number) {
  const { data } = await http.patch<Member>(`/auth/members/${id}/approve`);
  return data;
}

export async function rejectMember(id: number) {
  const { data } = await http.patch<Member>(`/auth/members/${id}/reject`);
  return data;
}

