export interface User {
  id: string;
  name: string | null;
  email: string;
  passwordHash: string;
  emailVerified: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
