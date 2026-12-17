import { User } from '../entities/user.entitie';

export interface UserRepositoryInterface {
  findByEmail(email: string): Promise<User | null>;
  findActiveUsers(): Promise<User[]>;
  create(
    email: string,
    data: {
      name: string;
      passwordHash: string;
      latitude: number;
      longitude: number;
    },
  ): Promise<User>;
  updateLocation(
    userId: string,
    data: { latitude: number; longitude: number },
  ): Promise<User>;
}
