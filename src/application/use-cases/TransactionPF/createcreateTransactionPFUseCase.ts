/**
 * @file createcreateTransactionPFUseCase.ts
 * @description This use case handles the creation of a personal finance transaction.
 * It checks what the transaction points at and constructs a new transaction entity.
 *
 * @module UseCases/TransactionPF
 */
// -Entity import
import { TransactionPF } from '@domain/entities/transactionPF.entity'

// -DTO imports
import { createTransactionPFDTO } from '@application/dtos/TransactionPF/createTransactionPF.dto'

// -Service import
import { MovementAccess } from '@application/services/movement/movementAccess'

// -Repository import
import { TransactionPFPrismaRepository } from '@infrastructure/repositories/prisma/transactionPF/transactionPFPrismaRepository'

// -Utility's import
import { tidyConcept } from '@shared/utils/text/conceptKey'

/**
 * CreateTransactionPFUseCase class
 *
 * This class implements the logic for creating a personal finance transaction.
 * Storing it also moves the balance of its account.
 */
export class CreateTransactionPFUseCase {
  /**
   * Constructs a CreateTransactionPFUseCase instance.
   *
   * @param {TransactionPFPrismaRepository} TransactionPFRepository - An instance of TransactionPFPrismaRepository for database operations.
   * @param {MovementAccess} movementAccess - Checks the account, the category and the type.
   */
  constructor (
    private readonly TransactionPFRepository: TransactionPFPrismaRepository,
    private readonly movementAccess: MovementAccess
  ) {}

  /**
   * Executes the transaction creation process.
   *
   * @param {createTransactionPFDTO} createTransactionPF - The data transfer object containing transaction details.
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<TransactionPF>} - A promise that resolves to a TransactionPF entity containing the created transaction's details.
   * @throws {HttpError} - HttpError if the account is not of the caller, or the category or the type do not exist.
   */
  public async execute (createTransactionPF: createTransactionPFDTO, idUser: number): Promise<TransactionPF> {
    await this.movementAccess.validate(createTransactionPF, idUser)

    const transactionPF: TransactionPF = new TransactionPF(
      0,
      createTransactionPF.idCategory,
      createTransactionPF.idAccount,
      createTransactionPF.amount,
      new Date(createTransactionPF.transactionDate),
      createTransactionPF.idTransactionType,
      createTransactionPF.thirdParties,
      createTransactionPF.description,
      new Date(),
      undefined,
      undefined,
      true,
      null,
      false,
      tidyConcept(createTransactionPF.concept)
    )

    return await this.TransactionPFRepository.create(transactionPF)
  }
}
