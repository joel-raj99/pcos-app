declare module "jsonwebtoken" {
  export type Algorithm = "HS256" | "HS384" | "HS512";

  export interface SignOptions {
    algorithm?: Algorithm;
    expiresIn?: string | number;
    issuer?: string;
    audience?: string;
    subject?: string;
  }

  export interface VerifyOptions {
    algorithms?: Algorithm[];
    issuer?: string;
    audience?: string;
  }

  export interface JwtPayload {
    sub?: string;
    iat?: number;
    exp?: number;
    [key: string]: unknown;
  }

  export function sign(
    payload: string | object | Buffer,
    secretOrPrivateKey: string | Buffer,
    options?: SignOptions
  ): string;

  export function verify(
    token: string,
    secretOrPublicKey: string | Buffer,
    options?: VerifyOptions
  ): string | JwtPayload;
}
