/**
 * @file userPFPrismaRepository.ts
 * @description Repository class for managing UserPF entities using Prisma as the ORM.
 * This class implements the UserPFRepository interface and provides methods for
 * interacting with the userPF table in the database.
 *
 * @module Repositories/UserPF
 */

// -DTO's import
import { updateProfileDTO } from '@application/dtos/userPF/profile.dto'

// -Entity's import
import { UserPFRepository } from '@domain/interfaces/UserPFRepository'
import { Account } from '@domain/entities/account.entity'
import { Sex } from '@domain/entities/sex.entity'
import { UserPF } from '@domain/entities/userPF.entity'

// -Prisma's import
import { PrismaClient, sex as prismaSex, userPF as prismaUserPF } from '@prisma/client'

// -Mapper's import
import { toDomainAccount } from '@infrastructure/mappers/account/accountMapper'

/**
 * UserPFPrismaRepository class for handling database operations related to UserPF entities.
 * This class implements the UserPFRepository interface, providing methods for
 * retrieving and creating UserPF entities in the database.
 */
export class UserPFPrismaRepository implements UserPFRepository {
  private readonly prisma: PrismaClient

  /**
   * Constructor for UserPFPrismaRepository.
   *
   * @param {PrismaClient} prisma - An instance of PrismaClient for database operations.
   */
  constructor (prisma: PrismaClient) { this.prisma = prisma }

  /**
   * Finds a UserPF by its ID.
   *
   * @param {number} id - The ID of the UserPF to find.
   * @returns {Promise<UserPF | null>} A promise that resolves to the UserPF entity if found, or null if not.
   */
  public async findById (id: number): Promise<UserPF | null> {
    const user: prismaUserPF | null = await this.prisma.userPF.findUnique({ where: { id } })
    return user !== null ? this.toDomain(user) : null
  }

  /**
   * Finds a UserPF by its email.
   *
   * @param {string} email - The email of the UserPF to find.
   * @returns {Promise<UserPF | null>} A promise that resolves to the UserPF entity if found, or null if not.
   */
  public async findByEmail (email: string): Promise<UserPF | null> {
    const user: prismaUserPF | null = await this.prisma.userPF.findUnique({ where: { email } })
    return user !== null ? this.toDomain(user) : null
  }

  /**
   * Finds a UserPF by its phone number.
   *
   * @param {string} phone - The phone number of the UserPF to find.
   * @returns {Promise<UserPF | null>} A promise that resolves to the UserPF entity if found, or null if not.
   */
  public async findByPhone (phone: string): Promise<UserPF | null> {
    const user: prismaUserPF | null = await this.prisma.userPF.findFirst({ where: { phone } })
    return user !== null ? this.toDomain(user) : null
  }

  /**
   * Creates a new UserPF in the database.
   *
   * @param {UserPF} user - The UserPF entity to create.
   * @returns {Promise<UserPF>} A promise that resolves to the created UserPF entity.
   */
  public async create (user: UserPF): Promise<UserPF> {
    const savedUser: prismaUserPF = await this.prisma.userPF.create(
      {
        data:
                {
                  email: user.email,
                  name: user.name,
                  lastName: user.lastName,
                  birthday: user.birthday,
                  phone: user.phone,
                  idSex: user.idSex,
                  idLenguage: user.idLenguage,
                  password: user.password,
                  verify: user.verify,
                  createdAt: user.createdAt,
                  updatedAt: user.updatedAt
                }
      }
    )

    return this.toDomain(savedUser)
  }

  /**
   * Updates the personal data of a UserPF.
   *
   * @param {number} id - The ID of the UserPF to update.
   * @param {updateProfileDTO} profile - The new values.
   * @returns {Promise<UserPF>} A promise that resolves to the updated UserPF entity.
   */
  public async updateProfile (id: number, profile: updateProfileDTO): Promise<UserPF> {
    const { name, lastName, birthday, phone, idSex, street, neighborhood, city, state, zipCode } = profile
    const user: prismaUserPF = await this.prisma.userPF.update({
      where: { id },
      data: { name, lastName, birthday, phone, idSex, street, neighborhood, city, state, zipCode }
    })

    return this.toDomain(user)
  }

  /**
   * Replaces the picture of a UserPF, or removes it.
   *
   * @param {number} id - The ID of the UserPF to update.
   * @param {string | null} photo - The picture as a data URL, or null to remove it.
   * @returns {Promise<UserPF>} A promise that resolves to the updated UserPF entity.
   */
  public async updatePhoto (id: number, photo: string | null): Promise<UserPF> {
    const user: prismaUserPF = await this.prisma.userPF.update({ where: { id }, data: { photo } })

    return this.toDomain(user)
  }

  /**
   * The options a UserPF can choose for its sex.
   *
   * @returns {Promise<Sex[]>} A promise that resolves to the catalogue.
   */
  public async findSexes (): Promise<Sex[]> {
    const sexes: prismaSex[] = await this.prisma.sex.findMany({ orderBy: { id: 'asc' } })

    return sexes.map((sex: prismaSex) => new Sex(sex.id, sex.name))
  }

  /**
   * Replaces the password of a UserPF.
   *
   * @param {number} id - The ID of the UserPF to update.
   * @param {string} hashedPassword - The new password, already hashed.
   * @returns {Promise<void>}
   */
  public async updatePassword (id: number, hashedPassword: string): Promise<void> {
    await this.prisma.userPF.update({ where: { id }, data: { password: hashedPassword } })
  }

  /**
   * Counts a try to sign in. It is counted before the password is checked and
   * the limit goes in the `where`: many tries sent at once cannot get past it.
   *
   * @param {number} id - The ID of the UserPF signing in.
   * @param {number} limit - Tries allowed in a row.
   * @returns {Promise<boolean>} False when there are none left.
   */
  public async countSignInAttempt (id: number, limit: number): Promise<boolean> {
    const { count } = await this.prisma.userPF.updateMany({
      where: { id, failedAttempts: { lt: limit } },
      data: { failedAttempts: { increment: 1 } }
    })

    return count > 0
  }

  /**
   * Takes back the last try that was counted, because it turned out right, and
   * keeps the wrong ones: the password alone is not enough to start over.
   *
   * @param {number} id - The ID of the UserPF signing in.
   * @returns {Promise<void>}
   */
  public async forgiveSignInAttempt (id: number): Promise<void> {
    await this.prisma.userPF.updateMany({ where: { id, failedAttempts: { gt: 0 } }, data: { failedAttempts: { decrement: 1 } } })
  }

  /**
   * Locks a UserPF. The count starts over, so when the time is up there is a
   * full set of tries again.
   *
   * @param {number} id - The ID of the UserPF to lock.
   * @param {Date} until - Moment it opens again.
   * @returns {Promise<void>}
   */
  public async lock (id: number, until: Date): Promise<void> {
    await this.prisma.userPF.update({ where: { id }, data: { lockedUntil: until, failedAttempts: 0 } })
  }

  /**
   * Forgets the wrong passwords of a UserPF.
   *
   * @param {number} id - The ID of the UserPF that got in.
   * @returns {Promise<void>}
   */
  public async clearSignInAttempts (id: number): Promise<void> {
    await this.prisma.userPF.update({ where: { id }, data: { failedAttempts: 0, lockedUntil: null } })
  }

  /**
   * Finds all accounts related to a specific UserPF by their user ID.
   *
   * @param {number} idUser - The ID of the UserPF to find associated accounts.
   * @returns {Promise<Account[]>} A promise that resolves to an array of Account entities.
   */
  public async findAccountsByUserId (idUser: number): Promise<Account[]> {
    // The bank and accountType relations are included so the client can show the
    // bank name and tell a credit card from a debit account without a second
    // request. `toDomainAccount` already maps them when they are present.
    const accounts = await this.prisma.account.findMany({
      where: { idUser },
      include: { bank: true, accountType: true },
      orderBy: { id: 'asc' }
    })
    return accounts.map((account) => toDomainAccount(account))
  }

  /**
   * Converts a Prisma userPF entity to a domain UserPF entity.
   *
   * @param {prismaUserPF} prismaUserPF - The Prisma userPF entity to convert.
   * @returns {UserPF} The converted UserPF entity.
   */
  private toDomain (prismaUserPF: prismaUserPF): UserPF {
    return new UserPF(
      prismaUserPF.id,
      prismaUserPF.email,
      prismaUserPF.name,
      prismaUserPF.lastName,
      prismaUserPF.birthday,
      prismaUserPF.phone,
      prismaUserPF.idSex,
      prismaUserPF.idLenguage,
      prismaUserPF.password,
      prismaUserPF.verify,
      prismaUserPF.createdAt,
      prismaUserPF.updatedAt,
      prismaUserPF.street,
      prismaUserPF.neighborhood,
      prismaUserPF.city,
      prismaUserPF.state,
      prismaUserPF.zipCode,
      prismaUserPF.photo,
      prismaUserPF.failedAttempts,
      prismaUserPF.lockedUntil,
      prismaUserPF.sessionsValidFrom,
      prismaUserPF.twoFactorSecret,
      prismaUserPF.twoFactorEnabled,
      prismaUserPF.twoFactorLastStep
    )
  }
}
