import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import type { UserRepositoryInterface } from './user.repository.interface';
import type { User } from '../entities/user.entitie';

@Injectable()
export class PrismaUserRepository implements UserRepositoryInterface {
  constructor(private readonly prisma: PrismaService) {}

  findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  findActiveUsers(): Promise<User[]> {
    return this.prisma.user.findMany({ where: { isActive: true } });
  }

  create(
    email: string,
    data: {
      name: string;
      passwordHash: string;
      latitude: number;
      longitude: number;
    },
  ): Promise<User> {
    return this.prisma.user.create({
      data: {
        email,
        ...data,
      },
    });
  }

  updateLocation(
    userId: string,
    data: { latitude: number; longitude: number },
  ): Promise<User> {
    return this.prisma.user.update({
      where: { id: userId },
      data,
    });
  }
}
