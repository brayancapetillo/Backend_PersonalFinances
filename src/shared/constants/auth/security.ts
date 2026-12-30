/**
 * @file security.ts
 * @description The numbers behind signing in and the links sent by email.
 * @module Constants/Auth
 */

/** Milliseconds in a minute. */
export const MS_PER_MINUTE: number = 60000

/** Wrong passwords in a row before the account is locked. */
export const MAX_SIGN_IN_ATTEMPTS: number = 5

/** Minutes an account stays locked. */
export const LOCK_MINUTES: number = 15

/** Minutes each link works for. */
export const EMAIL_TOKEN_MINUTES = { verifyEmail: 24 * 60, resetPassword: 30 } as const

/** Seconds before the same email can be asked for again, so nobody fills the inbox of somebody else. */
export const EMAIL_COOLDOWN_SECONDS: number = 60

/** Days a session lasts without being used. Every renewal starts them again. */
export const SESSION_DAYS: number = 30

/** Minutes between the password and the code of the second step. */
export const TWO_FACTOR_MINUTES: number = 5

/** Codes to get in without the phone. Each one works once. */
export const RECOVERY_CODES: number = 8
