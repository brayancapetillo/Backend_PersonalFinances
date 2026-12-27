import { signInSummary } from './signIn.dto'

/** What a refresh token says once its signature is checked. */
export interface refreshTokenPayload extends signInSummary {
  /** Whether the session outlives the browser. */
  isRemembered: boolean
  /** When it was signed, in seconds. */
  iat: number
}

/** A session as it is opened or renewed. */
export interface tokenSummary {
  accessToken: string
  /** It only travels in a cookie the pages cannot read. */
  refreshToken: string
  /** When the session ends unless it is renewed. */
  expiresAt: Date
  isRemembered: boolean
}

/** What the client gets to know about its session. */
export type sessionDTO = Pick<tokenSummary, 'accessToken' | 'expiresAt'>

export type refreshTokenDTO = Pick<tokenSummary, 'refreshToken'>
