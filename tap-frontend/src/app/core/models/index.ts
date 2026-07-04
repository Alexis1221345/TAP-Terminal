export interface Product {
  _id: string;
  code: string;
  name: string;
  brand: string;
  price: number;
  created_at: string;
}

export interface User {
  _id: string;
  code: string;
  name: string;
  username: string;
  phone?: string;
  profile_photo?: string;
  profiles: string[];
  created_at: string;
}

export interface Profile {
  _id: string;
  code: string;
  name: string;
  sections: string[];
  created_at: string;
}

export interface AuthUser {
  id: string;
  name: string;
  username: string;
  profile_photo?: string;
  profiles: string[];
}

export interface LoginResponse {
  token: string;
  user: AuthUser;
}

export const SECTIONS = [
  { key: 'products', label: 'Productos' },
  { key: 'users', label: 'Usuarios' },
  { key: 'profiles', label: 'Perfiles' },
];
