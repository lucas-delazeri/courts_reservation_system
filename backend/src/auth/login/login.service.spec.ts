import { Test, TestingModule } from '@nestjs/testing';
import { LoginService } from './login.service';
import { PasswordHasher } from './password-hasher';
import { USER_REPOSITORY } from './repositories/user.repository';
import type { UserRepositoryInterface } from './repositories/user.repository.interface';
import type { User } from './entities/user.entitie';

describe('LoginService', () => {
  let service: LoginService;
  let usersRepository: jest.Mocked<UserRepositoryInterface>;

  beforeEach(async () => {
    usersRepository = {
      findByEmail: jest.fn(),
      findActiveUsers: jest.fn(),
      create: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LoginService,
        PasswordHasher,
        { provide: USER_REPOSITORY, useValue: usersRepository },
      ],
    }).compile();

    service = module.get<LoginService>(LoginService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('hashes a password and verifies it without storing the plaintext', async () => {
    const password = 'correct horse battery staple';
    const passwordHash = await service.hashPassword(password);

    expect(passwordHash).not.toBe(password);
    await expect(service.checkPassword(password, passwordHash)).resolves.toBe(
      true,
    );
    await expect(
      service.checkPassword('incorrect password', passwordHash),
    ).resolves.toBe(false);
    await expect(
      service.checkPassword(password, undefined),
    ).resolves.toBe(false);
  });

  it('creates a user with a normalized email and never returns the hash', async () => {
    const user: User = {
      id: 'user-id',
      name: null,
      email: 'person@example.com',
      passwordHash: 'stored-hash',
      emailVerified: false,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    usersRepository.findByEmail.mockResolvedValue(null);
    usersRepository.create.mockResolvedValue(user);

    const result = await service.register({
      email: ' Person@Example.com ',
      password: 'strong-password',
      name: 'Person Name',
    });

    expect(usersRepository.findByEmail).toHaveBeenCalledWith(
      'person@example.com',
    );
    expect(usersRepository.create).toHaveBeenCalledWith(
      'person@example.com',
      { name: 'Person Name', passwordHash: expect.any(String) },
    );
    expect(result).not.toHaveProperty('passwordHash');
  });

  it('rejects an email that is already registered', async () => {
    usersRepository.findByEmail.mockResolvedValue({
      id: 'user-id',
      name: null,
      email: 'person@example.com',
      passwordHash: 'stored-hash',
      emailVerified: false,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await expect(
      service.register({
        email: 'person@example.com',
        password: 'strong-password',
        name: 'Person Name',
      }),
    ).rejects.toThrow('Email already registered');
    expect(usersRepository.create).not.toHaveBeenCalled();
  });
});
