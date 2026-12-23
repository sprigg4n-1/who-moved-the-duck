import { jwtVerify, SignJWT } from 'jose'

const ISSUER = 'who-moved-the-duck'
const ALGORITHM = 'HS256'
export const TOKEN_LIFETIME = '30d'

export type Tokens = {
  sign: (accountId: string) => Promise<string>
  /** id акаунта або null, якщо токен підроблений, чужий чи прострочений. */
  verify: (token: string) => Promise<string | null>
}

export function createTokens(secret: string, lifetime = TOKEN_LIFETIME): Tokens {
  const key = new TextEncoder().encode(secret)
  return {
    sign: (accountId) =>
      new SignJWT()
        .setProtectedHeader({ alg: ALGORITHM })
        .setSubject(accountId)
        .setIssuer(ISSUER)
        .setIssuedAt()
        .setExpirationTime(lifetime)
        .sign(key),
    verify: async (token) => {
      try {
        const { payload } = await jwtVerify(token, key, { issuer: ISSUER, algorithms: [ALGORITHM] })
        return payload.sub ?? null
      } catch {
        return null
      }
    },
  }
}
