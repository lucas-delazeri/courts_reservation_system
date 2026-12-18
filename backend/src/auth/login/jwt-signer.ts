export const JWT_SIGNER = Symbol('JWT_SIGNER');

export interface JwtSigner {
  signAsync(payload: { sub: string; email: string }): Promise<string>;
  verifyAsync<T extends object = object>(token: string): Promise<T>;
}
