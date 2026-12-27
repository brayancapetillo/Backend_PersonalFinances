/**
 * @file verifyEmailUseCase.ts
 * @description This use case confirms the email of an account with the link that was sent to it.
 *
 * @module UseCases/Auth
 */

// -DTO's import
import { verifyEmailDTO } from '@application/dtos/auth/emailToken.dto'

// -Interface's import
import { verificationLink } from '@domain/interfaces/emailTokenRepository'

// -Service's import
import { hashToken } from '@application/services/auth/accountMailer'

// -Repository's import
import { EmailTokenPrismaRepository } from '@infrastructure/repositories/prisma/emailToken/emailTokenPrismaRepository'

// -Utility imports for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

/**
 * @class VerifyEmailUseCase
 * @description Use case for confirming the email of an account.
 */
export class VerifyEmailUseCase {
  constructor (private readonly emailTokenRepository: EmailTokenPrismaRepository) {}

  /**
   * Opening the same link again also says yes: mail clients and people do it.
   *
   * @param {verifyEmailDTO} data - Token of the link.
   * @returns {Promise<void>}
   * @throws {HttpError} When the link does not exist or is too old.
   */
  public async execute ({ token }: verifyEmailDTO): Promise<void> {
    const link: verificationLink | null = await this.emailTokenRepository.findVerification(hashToken(token))
    if (link?.isVerified === true) return

    if (link === null || link.expiresAt < new Date()) throw new HttpError(clientErrorStatusCodes.BAD_REQUEST, 'invalid or expired link')

    await this.emailTokenRepository.markVerified(link.idUser)
  }
}
