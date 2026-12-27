/**
 * @file emailTokenPrismaRepository.ts
 * @description Prisma implementation of the email token repository.
 * @module Repositories/EmailToken
 */

// -Prisma's imports
import { Prisma, PrismaClient } from '@prisma/client'

// -Interface's import
import { IEmailTokenRepository, verificationLink } from '@domain/interfaces/emailTokenRepository'

// -Type's import
import { emailTokenType } from '@shared/types/emailTokenType.type'

export class EmailTokenPrismaRepository implements IEmailTokenRepository {
  private readonly prisma: PrismaClient

  constructor (prisma: PrismaClient) { this.prisma = prisma }

  /**
   * Whether a link was sent after a moment.
   *
   * @param {number} idUser - Who it was sent to.
   * @param {emailTokenType} type - What it is for.
   * @param {Date} since - Moment to look from.
   * @returns {Promise<boolean>}
   */
  public async wasSentSince (idUser: number, type: emailTokenType, since: Date): Promise<boolean> {
    return await this.prisma.emailToken.count({ where: { idUser, type, createdAt: { gt: since } } }) > 0
  }

  /**
   * Stores a link and forgets the ones before it.
   *
   * @param {number} idUser - Who it is for.
   * @param {emailTokenType} type - What it is for.
   * @param {string} tokenHash - Hash of the token.
   * @param {Date} expiresAt - Moment it stops working.
   * @returns {Promise<void>}
   */
  public async replace (idUser: number, type: emailTokenType, tokenHash: string, expiresAt: Date): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.emailToken.deleteMany({ where: { idUser, type } }),
      this.prisma.emailToken.create({ data: { idUser, type, tokenHash, expiresAt, createdAt: new Date() } })
    ])
  }

  /**
   * Forgets the links of a type.
   *
   * @param {number} idUser - Who they were for.
   * @param {emailTokenType} type - What they were for.
   * @returns {Promise<void>}
   */
  public async forget (idUser: number, type: emailTokenType): Promise<void> {
    await this.prisma.emailToken.deleteMany({ where: { idUser, type } })
  }

  /**
   * What is known about a link that confirms an email.
   *
   * @param {string} tokenHash - Hash of the token.
   * @returns {Promise<verificationLink | null>} Null when there is no such link.
   */
  public async findVerification (tokenHash: string): Promise<verificationLink | null> {
    const type: emailTokenType = 'verifyEmail'
    const token = await this.prisma.emailToken.findFirst({ where: { tokenHash, type }, include: { user: { select: { verify: true } } } })

    return token !== null ? { idUser: token.idUser, expiresAt: token.expiresAt, isVerified: token.user.verify } : null
  }

  /**
   * Marks the email of a user as confirmed. The link stays until it is
   * replaced: opening it twice has to say yes both times.
   *
   * @param {number} idUser - Owner of the email.
   * @returns {Promise<void>}
   */
  public async markVerified (idUser: number): Promise<void> {
    await this.prisma.userPF.update({ where: { id: idUser }, data: { verify: true } })
  }

  /**
   * Sets a new password with a link.
   *
   * The link is used up by deleting it, inside the same transaction: of two
   * requests with the same one, only the first finds it. The sessions that were
   * open stop being renewed, since they may belong to whoever made the change
   * necessary, and the email counts as confirmed because the link got there.
   *
   * @param {string} tokenHash - Hash of the token.
   * @param {string} hashedPassword - The new password, already hashed.
   * @returns {Promise<number | null>} Whose password it was, or null when the link is not good.
   */
  public async resetPassword (tokenHash: string, hashedPassword: string): Promise<number | null> {
    const type: emailTokenType = 'resetPassword'

    return await this.prisma.$transaction(async (client: Prisma.TransactionClient): Promise<number | null> => {
      const now: Date = new Date()
      const token = await client.emailToken.findFirst({ where: { tokenHash, type, expiresAt: { gt: now } } })
      if (token === null) return null

      const { count } = await client.emailToken.deleteMany({ where: { id: token.id } })
      if (count === 0) return null

      await client.userPF.update({
        where: { id: token.idUser },
        data: {
          password: hashedPassword,
          verify: true,
          failedAttempts: 0,
          lockedUntil: null,
          // A token is dated in whole seconds: without this, signing in right away would be refused
          sessionsValidFrom: new Date(Math.floor(now.getTime() / 1000) * 1000)
        }
      })

      return token.idUser
    })
  }
}
