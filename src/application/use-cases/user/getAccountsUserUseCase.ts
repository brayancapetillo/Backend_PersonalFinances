/**
 * @file GetAccountsUserUseCase.ts
 * @description This use case handles the process of retrieving the accounts associated with a specific user from the database.
 *
 * @module UseCases/Account
 */

// -Entity's import
import { Account } from '@domain/entities/account.entity'

// -Repositories imports
import { UserPFPrismaRepository } from '@infrastructure/repositories/prisma/userPF/userPFPrismaRepository'

/**
 * GetAccountsUserUseCase class
 *
 * This class implements the logic for retrieving the accounts of a user.
 */
export class GetAccountsUserUseCase {
  /**
   * Constructs a GetAccountsUserUseCase instance.
   *
   * @param {UserPFPrismaRepository} UserPFRepository - An instance of UserPFPrismaRepository for database operations.
   */
  constructor (private readonly UserPFRepository: UserPFPrismaRepository) {}

  /**
   * Executes the process of retrieving the accounts for a specific user.
   *
   * @param {number} idUser - The ID of the user whose accounts are to be retrieved.
   * @returns {Account[]} - A promise that resolves to an array of Account entities associated with the specified user.
   */
  public async execute (idUser: number): Promise<Account[]> {
    const Accounts: Account[] = await this.UserPFRepository.findAccountsByUserId(idUser)

    return Accounts
  }
}
