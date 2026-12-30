/**
 * @file pushPrismaRepository.ts
 * @description Browsers that accepted the notices and what was already sent to them.
 * @module Repositories/Push
 */

// -Prisma's import
import { PrismaClient, pushSubscription as prismaPushSubscription } from '@prisma/client'

// -Entity's import
import { PushSubscription } from '@domain/entities/pushSubscription.entity'

// -Interface's import
import { IPushRepository } from '@domain/interfaces/pushRepository'

/** Prisma's code for a value that is already taken. */
const UNIQUE_VIOLATION: string = 'P2002'

/**
 * @param {prismaPushSubscription} row - Browser as it is stored.
 * @returns {PushSubscription}
 */
const toSubscription = (row: prismaPushSubscription): PushSubscription =>
  new PushSubscription(row.idUser, row.endpoint, row.p256dh, row.auth, row.language, row.currency)

/**
 * @class PushPrismaRepository
 * @description Prisma implementation of the browsers that accepted the notices.
 */
export class PushPrismaRepository implements IPushRepository {
  private readonly prisma: PrismaClient

  constructor (prisma: PrismaClient) { this.prisma = prisma }

  /**
   * Two people can use the same browser: the notices go to the last one who
   * accepted them there.
   *
   * @param {PushSubscription} subscription - Browser to store.
   * @returns {Promise<void>}
   */
  public async save (subscription: PushSubscription): Promise<void> {
    const { endpoint, ...values } = subscription

    await this.prisma.pushSubscription.upsert({ where: { endpoint }, create: { endpoint, ...values }, update: values })
  }

  /**
   * @param {number} idUser - Who it belongs to.
   * @param {string} endpoint - Address of the browser.
   * @returns {Promise<void>}
   */
  public async remove (idUser: number, endpoint: string): Promise<void> {
    await this.prisma.pushSubscription.deleteMany({ where: { idUser, endpoint } })
  }

  /**
   * @param {string} endpoint - Address of the browser.
   * @returns {Promise<void>}
   */
  public async forget (endpoint: string): Promise<void> {
    await this.prisma.pushSubscription.deleteMany({ where: { endpoint } })
  }

  /**
   * @returns {Promise<PushSubscription[]>}
   */
  public async findAll (): Promise<PushSubscription[]> {
    return (await this.prisma.pushSubscription.findMany({ orderBy: { idUser: 'asc' } })).map(toSubscription)
  }

  /**
   * @param {number} idUser - Who they belong to.
   * @returns {Promise<PushSubscription[]>}
   */
  public async findByUser (idUser: number): Promise<PushSubscription[]> {
    return (await this.prisma.pushSubscription.findMany({ where: { idUser } })).map(toSubscription)
  }

  /**
   * The unique key of the table decides who sends it, even with two servers.
   *
   * @param {number} idUser - Who it is for.
   * @param {string} key - What identifies the notice.
   * @returns {Promise<boolean>}
   */
  public async claim (idUser: number, key: string): Promise<boolean> {
    try {
      await this.prisma.sentNotice.create({ data: { idUser, key } })

      return true
    } catch (error: any) {
      if (error?.code === UNIQUE_VIOLATION) return false
      throw error
    }
  }

  /**
   * @param {number} idUser - Who it was for.
   * @param {string} key - What identifies the notice.
   * @returns {Promise<void>}
   */
  public async release (idUser: number, key: string): Promise<void> {
    await this.prisma.sentNotice.deleteMany({ where: { idUser, key } })
  }

  /**
   * @param {string} language - Code of the language.
   * @returns {Promise<Map<number, string>>}
   */
  public async categoryNames (language: string): Promise<Map<number, string>> {
    const rows = await this.prisma.categoryTranslation.findMany({ where: { lenguage: { code: language } } })

    return new Map(rows.map((row): [number, string] => [row.idCategory, row.name]))
  }
}
