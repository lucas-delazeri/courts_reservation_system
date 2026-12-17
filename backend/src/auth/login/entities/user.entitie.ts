export interface User {
  id: string;
  name: string | null;
  email: string;
  passwordHash: string;
  latitude: number | null;
  longitude: number | null;
  emailVerified: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
