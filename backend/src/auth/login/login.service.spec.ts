import { Test, TestingModule } from '@nestjs/testing';
import { LoginService } from './login.service';
import { PasswordHasher } from './password-hasher';
import { JWT_SIGNER } from './jwt-signer';
import { USER_REPOSITORY } from './repositories/user.repository';
import type { UserRepositoryInterface } from './repositories/user.repository.interface';
import type { User } from './entities/user.entitie';

describe('LoginService', () => {
  let service: LoginService;
  let usersRepository: jest.Mocked<UserRepositoryInterface>;
  let jwtService: { signAsync: jest.Mock };

  beforeEach(async () => {
    usersRepository = {
      findByEmail: jest.fn(),
      findActiveUsers: jest.fn(),
      create: jest.fn(),
      updateLocation: jest.fn(),
    };
    jwtService = {
      signAsync: jest.fn().mockResolvedValue('signed-access-token'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LoginService,
        PasswordHasher,
        { provide: JWT_SIGNER, useValue: jwtService },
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
    await expect(service.checkPassword(password, undefined)).resolves.toBe(
      false,
    );
  });

  it('creates a user with a normalized email and never returns the hash', async () => {
    const user: User = {
      id: 'user-id',
      name: null,
      email: 'person@example.com',
      passwordHash: 'stored-hash',
      latitude: null,
      longitude: null,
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
      latitude: -23.55,
      longitude: -46.63,
    });

    expect(usersRepository.findByEmail).toHaveBeenCalledWith(
      'person@example.com',
    );
    expect(usersRepository.create).toHaveBeenCalledWith('person@example.com', {
      name: 'Person Name',
      passwordHash: expect.any(String),
      latitude: -23.55,
      longitude: -46.63,
    });
    expect(result).not.toHaveProperty('passwordHash');
  });

  it('rejects an email that is already registered', async () => {
    usersRepository.findByEmail.mockResolvedValue({
      id: 'user-id',
      name: null,
      email: 'person@example.com',
      passwordHash: 'stored-hash',
      latitude: null,
      longitude: null,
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
        latitude: -23.55,
        longitude: -46.63,
      }),
    ).rejects.toThrow('Email already registered');
    expect(usersRepository.create).not.toHaveBeenCalled();
  });

  it('authenticates with the stored hash and never returns it', async () => {
    const password = 'correct-password';
    const user: User = {
      id: 'user-id',
      name: 'Person Name',
      email: 'person@example.com',
      passwordHash: await service.hashPassword(password),
      latitude: -23.55,
      longitude: -46.63,
      emailVerified: false,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    usersRepository.findByEmail.mockResolvedValue(user);

    const result = await service.signIn({
      email: ' PERSON@example.com ',
      password,
    });

    expect(usersRepository.findByEmail).toHaveBeenCalledWith(
      'person@example.com',
    );
    expect(result.user).not.toHaveProperty('passwordHash');
    expect(result.accessToken).toBe('signed-access-token');
    expect(jwtService.signAsync).toHaveBeenCalledWith({
      sub: user.id,
      email: user.email,
    });
  });

  it('rejects invalid sign-in credentials', async () => {
    usersRepository.findByEmail.mockResolvedValue(null);

    await expect(
      service.signIn({
        email: 'person@example.com',
        password: 'wrong-password',
      }),
    ).rejects.toThrow('Invalid email or password');
  });

  it('updates and returns the account location without its password hash', async () => {
    const user: User = {
      id: 'user-id',
      name: 'Person Name',
      email: 'person@example.com',
      passwordHash: 'stored-hash',
      latitude: -23.55,
      longitude: -46.63,
      emailVerified: false,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    usersRepository.updateLocation.mockResolvedValue(user);

    const result = await service.updateLocation('user-id', {
      latitude: -22.9,
      longitude: -43.2,
    });

    expect(usersRepository.updateLocation).toHaveBeenCalledWith('user-id', {
      latitude: -22.9,
      longitude: -43.2,
    });
    expect(result).not.toHaveProperty('passwordHash');
  });
});
