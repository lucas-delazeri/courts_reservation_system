export const JWT_SIGNER = Symbol('JWT_SIGNER');

export interface JwtSigner {
  signAsync(payload: { sub: string; email: string }): Promise<string>;
}
