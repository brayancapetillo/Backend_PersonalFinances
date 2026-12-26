/**
 * @file emailTokenRepository.ts
 * @description This interface defines the contract for the links sent by email.
 *
 * @module Repositories/EmailToken
 */

// -Type's import
import { emailTokenType } from '@shared/types/emailTokenType.type'

/** What is known about a link that confirms an email. */
export interface verificationLink {
  idUser: number
  expiresAt: Date
  /** Whether the email was already confirmed, maybe with this same link. */
  isVerified: boolean
}

/**
 * @interface IEmailTokenRepository
 * @description Defines the methods required for the email token repository.
 */
export interface IEmailTokenRepository {
  /** Whether one was sent after a moment. */
  wasSentSince: (idUser: number, type: emailTokenType, since: Date) => Promise<boolean>
  /** Stores a link and forgets the ones before it: only the last email works. */
  replace: (idUser: number, type: emailTokenType, tokenHash: string, expiresAt: Date) => Promise<void>
  /** Forgets the links of a type, when they never got to be sent. */
  forget: (idUser: number, type: emailTokenType) => Promise<void>
  findVerification: (tokenHash: string) => Promise<verificationLink | null>
  markVerified: (idUser: number) => Promise<void>
  /** Sets a password with a link; null when the link is not good. Otherwise, whose it was. */
  resetPassword: (tokenHash: string, hashedPassword: string) => Promise<number | null>
}
