/**
 * @file sendAccountLinkUseCase.ts
 * @description This use case sends again the link that confirms an email, or the
 * one that recovers a password.
 *
 * @module UseCases/Auth
 */

// -DTO's import
import { emailDTO } from '@application/dtos/auth/emailToken.dto'

// -Entity's import
import { UserPF } from '@domain/entities/userPF.entity'

// -Service's import
import { AccountMailer } from '@application/services/auth/accountMailer'

// -Repository's import
import { UserPFPrismaRepository } from '@infrastructure/repositories/prisma/userPF/userPFPrismaRepository'

// -Type's import
import { emailTokenType } from '@shared/types/emailTokenType.type'

/**
 * @class SendAccountLinkUseCase
 * @description Use case for sending a link to whoever asks for it by email.
 */
export class SendAccountLinkUseCase {
  constructor (
    private readonly userRepository: UserPFPrismaRepository,
    private readonly accountMailer: AccountMailer
  ) {}

  /**
   * It answers the same whether or not the account exists, and it does not wait
   * for the email to go out: the difference in time would tell as well.
   *
   * @param {emailDTO} data - Email of the account.
   * @param {emailTokenType} type - Link to send.
   * @returns {Promise<void>}
   */
  public async execute ({ email }: emailDTO, type: emailTokenType): Promise<void> {
    const user: UserPF | null = await this.userRepository.findByEmail(email)
    if (user === null || (type === 'verifyEmail' && user.verify)) return

    void this.accountMailer.sendLink(user, type)
  }
}
