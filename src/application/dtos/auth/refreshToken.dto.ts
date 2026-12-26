import { signInSummary } from './signIn.dto'

/** What a refresh token says once its signature is checked. */
export interface refreshTokenPayload extends signInSummary {
  /** When it was signed, in seconds. */
  iat: number
}

export interface tokenSummary {
  accessToken: string
  refreshToken: string
}

export type refreshTokenDTO = Pick<tokenSummary, 'refreshToken'>
