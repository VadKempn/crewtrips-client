import { http } from './http';

export interface Office {
  id: number;
  companyId: number;
  name: string;
  address: string;
  city: string;
  lat: number;
  lng: number;
}

export interface OfficeInput {
  name: string;
  address: string;
  city: string;
  lat: number;
  lng: number;
}

export async function getOffices() {
  const { data } = await http.get<Office[]>('/offices');
  return data;
}

export async function createOffice(payload: OfficeInput) {
  const { data } = await http.post<Office>('/offices', payload);
  return data;
}

export async function deleteOffice(id: number) {
  await http.delete(`/offices/${id}`);
}
