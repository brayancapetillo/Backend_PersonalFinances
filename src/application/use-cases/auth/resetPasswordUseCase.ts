/**
 * @file resetPasswordUseCase.ts
 * @description This use case sets a new password with the link that was sent by email.
 *
 * @module UseCases/Auth
 */

// -DTO's import
import { resetPasswordDTO } from '@application/dtos/auth/emailToken.dto'

// -Entity's import
import { UserPF } from '@domain/entities/userPF.entity'

// -Service's imports
import { AccountMailer, hashToken } from '@application/services/auth/accountMailer'
import { BcryptService } from '@infrastructure/services/auth/bcrypt.service'

// -Repository's imports
import { EmailTokenPrismaRepository } from '@infrastructure/repositories/prisma/emailToken/emailTokenPrismaRepository'
import { UserPFPrismaRepository } from '@infrastructure/repositories/prisma/userPF/userPFPrismaRepository'

// -Utility imports for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

/**
 * @class ResetPasswordUseCase
 * @description Use case for setting a new password with a link.
 */
export class ResetPasswordUseCase {
  constructor (
    private readonly emailTokenRepository: EmailTokenPrismaRepository,
    private readonly userRepository: UserPFPrismaRepository,
    private readonly bcryptService: BcryptService,
    private readonly accountMailer: AccountMailer
  ) {}

  /**
   * @param {resetPasswordDTO} data - Token of the link and the new password.
   * @returns {Promise<void>}
   * @throws {HttpError} When the link does not exist, is too old or was already used.
   */
  public async execute ({ token, password }: resetPasswordDTO): Promise<void> {
    const hashedPassword: string = await this.bcryptService.hashPassword(password)
    const idUser: number | null = await this.emailTokenRepository.resetPassword(hashToken(token), hashedPassword)
    if (idUser === null) throw new HttpError(clientErrorStatusCodes.BAD_REQUEST, 'invalid or expired link')

    const user: UserPF | null = await this.userRepository.findById(idUser)
    if (user !== null) void this.accountMailer.sendPasswordChanged(user)
  }
}
