/**
 * @file accountMailer.ts
 * @description Creates the links of an account and sends them to its owner.
 *
 * @module Services/Auth
 */

// -Node.js imports
import { createHash, randomBytes } from 'crypto'

// -Entity's import
import { UserPF } from '@domain/entities/userPF.entity'

// -Repository's import
import { EmailTokenPrismaRepository } from '@infrastructure/repositories/prisma/emailToken/emailTokenPrismaRepository'

// -Service's imports
import { mailMessage, MailService } from '@infrastructure/services/mail/mail.service'
import { passwordChangedMail, resetPasswordMail, verifyEmailMail } from '@infrastructure/services/mail/templates'

// -Config's import
import { conenv } from '@shared/config/config'

// -Constant's import
import { EMAIL_COOLDOWN_SECONDS, EMAIL_TOKEN_MINUTES, MS_PER_MINUTE } from '@shared/constants/auth/security'

// -Type's import
import { emailTokenType } from '@shared/types/emailTokenType.type'

/** What each link is written with. Its page in the frontend has the same name as its type. */
const TEMPLATES: Record<emailTokenType, (to: string, name: string, url: string) => mailMessage> = {
  verifyEmail: verifyEmailMail,
  resetPassword: resetPasswordMail
}

/**
 * Hash of a token, which is what the database keeps. The token is random and
 * long, so it needs neither salt nor a slow function.
 *
 * @param {string} token - Token as it travels in the link.
 * @returns {string}
 */
export const hashToken = (token: string): string => createHash('sha256').update(token).digest('hex')

/**
 * @class AccountMailer
 * @description Creates the links of an account and sends them to its owner.
 */
export class AccountMailer {
  constructor (
    private readonly emailTokenRepository: EmailTokenPrismaRepository,
    private readonly mailService: MailService
  ) {}

  /**
   * Sends a link to the owner of an account.
   *
   * It never fails: the account exists whether or not the email goes out, and
   * the user can ask for another one.
   *
   * @param {UserPF} user - Who it is for.
   * @param {emailTokenType} type - What it is for.
   * @returns {Promise<boolean>} Whether there is an email on its way.
   */
  public async sendLink (user: UserPF, type: emailTokenType): Promise<boolean> {
    try {
      const now: number = Date.now()
      if (await this.emailTokenRepository.wasSentSince(user.id, type, new Date(now - EMAIL_COOLDOWN_SECONDS * 1000))) return true

      const token: string = randomBytes(32).toString('hex')
      await this.emailTokenRepository.replace(user.id, type, hashToken(token), new Date(now + EMAIL_TOKEN_MINUTES[type] * MS_PER_MINUTE))
      await this.mailService.send(TEMPLATES[type](user.email, user.name, `${conenv.APP_URL}/auth/${type}?token=${token}`))

      return true
    } catch (error) {
      console.error(`The ${type} email of user ${user.id} could not be sent`, error)

      // It never arrived, so the next try does not have to wait for it
      await this.emailTokenRepository.forget(user.id, type).catch(() => {})

      return false
    }
  }

  /**
   * Tells the owner of an account that its password changed.
   *
   * @param {UserPF} user - Who it is for.
   * @returns {Promise<void>}
   */
  public async sendPasswordChanged (user: UserPF): Promise<void> {
    try {
      await this.mailService.send(passwordChangedMail(user.email, user.name, `${conenv.APP_URL}/auth/forgotPassword`))
    } catch (error) {
      console.error(`The password notice of user ${user.id} could not be sent`, error)
    }
  }
}
