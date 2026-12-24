/**
 * @file getSexesUseCase.ts
 * @description This use case handles the logic for listing the options of the sex field.
 *
 * @module UseCases/User
 */

// -Entity's import
import { Sex } from '@domain/entities/sex.entity'

// -Repository's import
import { UserPFPrismaRepository } from '@infrastructure/repositories/prisma/userPF/userPFPrismaRepository'

/**
 * @class GetSexesUseCase
 * @description Use case for listing the options of the sex field.
 */
export class GetSexesUseCase {
  /**
   * @constructor
   * @param {UserPFPrismaRepository} userRepository - The repository for user data.
   */
  constructor (private readonly userRepository: UserPFPrismaRepository) {}

  /**
   * @method execute
   * @description Executes the use case to list the options.
   *
   * @returns {Promise<Sex[]>} A promise that resolves with the catalogue.
   */
  public async execute (): Promise<Sex[]> {
    return await this.userRepository.findSexes()
  }
}
