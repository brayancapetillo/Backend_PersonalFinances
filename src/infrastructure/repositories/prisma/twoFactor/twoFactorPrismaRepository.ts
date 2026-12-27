/**
 * @file twoFactorPrismaRepository.ts
 * @description Prisma implementation of the two-step verification repository.
 * @module Repositories/TwoFactor
 */

// -Prisma's imports
import { Prisma, PrismaClient } from '@prisma/client'

// -Interface's import
import { ITwoFactorRepository } from '@domain/interfaces/twoFactorRepository'

export class TwoFactorPrismaRepository implements ITwoFactorRepository {
  private readonly prisma: PrismaClient

  constructor (prisma: PrismaClient) { this.prisma = prisma }

  /**
   * Keeps a secret until its first code arrives. One that is in use is never
   * replaced: it has to be turned off first.
   *
   * @param {number} idUser - Who it is for.
   * @param {string} secret - The secret, already encrypted.
   * @returns {Promise<boolean>} False when the verification is already on.
   */
  public async savePending (idUser: number, secret: string): Promise<boolean> {
    const { count } = await this.prisma.userPF.updateMany({
      where: { id: idUser, twoFactorEnabled: false },
      data: { twoFactorSecret: secret, twoFactorLastStep: null }
    })

    return count > 0
  }

  /**
   * Turns the verification on and stores its recovery codes.
   *
   * @param {number} idUser - Who it is for.
   * @param {string} secret - The encrypted secret the code was checked with.
   * @param {number} step - Period of that code, which is used up.
   * @param {string[]} codeHashes - Hashes of the recovery codes.
   * @returns {Promise<boolean>} False when it was already on, or the secret changed meanwhile.
   */
  public async enable (idUser: number, secret: string, step: number, codeHashes: string[]): Promise<boolean> {
    return await this.prisma.$transaction(async (client: Prisma.TransactionClient): Promise<boolean> => {
      const { count } = await client.userPF.updateMany({
        where: { id: idUser, twoFactorEnabled: false, twoFactorSecret: secret },
        data: { twoFactorEnabled: true, twoFactorLastStep: step }
      })
      if (count === 0) return false

      await client.recoveryCode.deleteMany({ where: { idUser } })
      await client.recoveryCode.createMany({ data: codeHashes.map((codeHash: string) => ({ idUser, codeHash })) })

      return true
    })
  }

  /**
   * Turns the verification off and forgets everything about it.
   *
   * @param {number} idUser - Whose it is.
   * @returns {Promise<void>}
   */
  public async disable (idUser: number): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.recoveryCode.deleteMany({ where: { idUser } }),
      this.prisma.userPF.update({ where: { id: idUser }, data: { twoFactorEnabled: false, twoFactorSecret: null, twoFactorLastStep: null } })
    ])
  }

  /**
   * Uses up the code of a period. The check goes in the `where`, so of two
   * requests with the same code only the first one gets in.
   *
   * @param {number} idUser - Who is using it.
   * @param {number} step - Period of the code.
   * @returns {Promise<boolean>} False when it, or a later one, was already used.
   */
  public async useStep (idUser: number, step: number): Promise<boolean> {
    const { count } = await this.prisma.userPF.updateMany({
      where: { id: idUser, OR: [{ twoFactorLastStep: null }, { twoFactorLastStep: { lt: step } }] },
      data: { twoFactorLastStep: step }
    })

    return count > 0
  }

  /**
   * Uses up a recovery code by deleting it.
   *
   * @param {number} idUser - Who is using it.
   * @param {string} codeHash - Hash of the code.
   * @returns {Promise<boolean>} False when there is no such code.
   */
  public async useRecoveryCode (idUser: number, codeHash: string): Promise<boolean> {
    const { count } = await this.prisma.recoveryCode.deleteMany({ where: { idUser, codeHash } })

    return count > 0
  }
}
