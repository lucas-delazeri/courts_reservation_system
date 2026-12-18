import { Test } from '@nestjs/testing';
import { JWT_SIGNER } from '../auth/login/jwt-signer';
import { PrismaService } from '../prisma/prisma.service';
import { CourtsModule } from './courts.module';

jest.mock('@nestjs/jwt', () => {
  class MockJwtModule {}
  class MockJwtService {}

  return {
    JwtModule: {
      registerAsync: () => ({
        module: MockJwtModule,
        providers: [MockJwtService],
        exports: [MockJwtService],
      }),
    },
    JwtService: MockJwtService,
  };
});

describe('CourtsModule', () => {
  const originalDatabaseUrl = process.env.DATABASE_URL;
  const originalJwtSecret = process.env.JWT_SECRET;

  afterEach(() => {
    if (originalDatabaseUrl === undefined) {
      delete process.env.DATABASE_URL;
    } else {
      process.env.DATABASE_URL = originalDatabaseUrl;
    }

    if (originalJwtSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalJwtSecret;
    }
  });

  it('starts with the exported JWT signer available to its guard', async () => {
    process.env.DATABASE_URL =
      'postgresql://test:test@localhost:5432/test_database';
    process.env.JWT_SECRET = 'test-secret';

    const moduleRef = await Test.createTestingModule({
      imports: [CourtsModule],
    })
      .overrideProvider(PrismaService)
      .useValue({ user: { findUnique: jest.fn() } })
      .overrideProvider(JWT_SIGNER)
      .useValue({
        signAsync: jest.fn(),
        verifyAsync: jest.fn(),
      })
      .compile();
    const app = moduleRef.createNestApplication();

    await app.init();
    await app.close();
  });
});
