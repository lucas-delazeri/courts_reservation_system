import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import type { JwtSigner } from '../jwt-signer';
import { JwtAuthGuard } from './jwt-auth.guard';

describe('JwtAuthGuard', () => {
  const verifyAsync = jest.fn();
  const guard = new JwtAuthGuard({
    signAsync: jest.fn(),
    verifyAsync,
  } satisfies JwtSigner);

  function createContext(authorization?: string) {
    const request = {
      headers: authorization ? { authorization } : {},
    };
    const context = {
      switchToHttp: () => ({ getRequest: () => request }),
    } as ExecutionContext;

    return { context, request };
  }

  beforeEach(() => {
    verifyAsync.mockReset();
  });

  it('rejects requests without a bearer token', async () => {
    const { context } = createContext();

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(verifyAsync).not.toHaveBeenCalled();
  });

  it('verifies the bearer token and attaches its user claims', async () => {
    verifyAsync.mockResolvedValue({
      sub: 'user-id',
      email: 'person@example.com',
    });
    const { context, request } = createContext('Bearer valid-token');

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(verifyAsync).toHaveBeenCalledWith('valid-token');
    expect(request).toHaveProperty('user', {
      sub: 'user-id',
      email: 'person@example.com',
    });
  });

  it('rejects verified tokens without a subject', async () => {
    verifyAsync.mockResolvedValue({ email: 'person@example.com' });
    const { context } = createContext('Bearer malformed-token');

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
