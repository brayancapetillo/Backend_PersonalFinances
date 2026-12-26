/**
 * @file twoFactor.dto.ts
 * @description Data contracts of the two-step verification.
 * @module DTOs/Auth
 */

// -DTO's import
import { signInSummary } from './signIn.dto'

/** What signing in answers when the password was right and a code is still missing. */
export interface twoFactorChallengeDTO {
  /** Proves for a few minutes that the password was right */
  twoFactorToken: string
}

/** What the token of a challenge says once its signature is checked. */
export interface twoFactorTokenPayload extends Pick<signInSummary, 'id'> {
  isRemembered: boolean
  /** When it was signed, in seconds. */
  iat: number
}

/** Body of `POST /auth/signInTwoFactor`. */
export interface signInTwoFactorDTO extends twoFactorChallengeDTO {
  /** Six digits of the app, or a recovery code */
  code: string
}

/** Body of `POST /twoFactor/setup`. */
export interface setupTwoFactorDTO {
  password: string
}

/** What is needed to add the account to an authenticator app. */
export interface twoFactorSetupDTO {
  /** The secret, for whoever cannot read the QR code */
  secret: string
  /** The QR code as a data URL */
  qrCode: string
}

/** Body of `POST /twoFactor/enable`. */
export interface enableTwoFactorDTO {
  code: string
}

/** The recovery codes. This is the only time they can be read. */
export interface recoveryCodesDTO {
  recoveryCodes: string[]
}

/** Body of `POST /twoFactor/disable`. */
export interface disableTwoFactorDTO {
  password: string
  code: string
}
