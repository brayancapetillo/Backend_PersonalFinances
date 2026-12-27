/**
 * @file previewImportUseCase.ts
 * @description Compares a bank statement with what the account already has.
 * @module UseCases/TransactionPF
 */

// -DTO's imports
import { statementHintDTO, statementLineDTO } from '@application/dtos/TransactionPF/importTransactions.dto'

// -Entity's imports
import { TransactionPF } from '@domain/entities/transactionPF.entity'
import { Transfer } from '@domain/entities/transfer.entity'

// -Service's import
import { MovementAccess } from '@application/services/movement/movementAccess'

// -Repository's imports
import { TransactionPFPrismaRepository } from '@infrastructure/repositories/prisma/transactionPF/transactionPFPrismaRepository'
import { TransferPrismaRepository } from '@infrastructure/repositories/prisma/transfer/transferPrismaRepository'

// -Constant's import
import { isIncomeCategoryType } from '@shared/constants/finance/categoryType'

// -Utility's import
import { addDays, today } from '@shared/utils/schedule/schedule'

/** A bank can post a purchase a couple of days after it was made. */
const DAYS_APART: number = 2

/** Movements read to learn how the user classifies. */
const HISTORY_SIZE: number = 1000

/** A movement the account already has. */
interface knownMovement {
  day: Date
  cents: number
}

/**
 * @class PreviewImportUseCase
 * @description Compares a bank statement with what the account already has.
 */
export class PreviewImportUseCase {
  constructor (
    private readonly transactionRepository: TransactionPFPrismaRepository,
    private readonly transferRepository: TransferPrismaRepository,
    private readonly movementAccess: MovementAccess
  ) {}

  /**
   * Each movement of the account answers for one line only: two coffees of the
   * same price on the same day are two movements, not a duplicate.
   *
   * @param {number} idAccount - Account the statement is of.
   * @param {statementLineDTO[]} lines - What the statement says.
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<statementHintDTO[]>} One for each line, in the same order.
   * @throws {HttpError} When the account is not of the caller.
   */
  public async execute (idAccount: number, lines: statementLineDTO[], idUser: number): Promise<statementHintDTO[]> {
    await this.movementAccess.ownedAccount(idAccount, idUser)

    const days: number[] = lines.map((line: statementLineDTO) => this.dayOf(line).getTime())
    const range = {
      from: addDays(new Date(Math.min(...days)), -DAYS_APART),
      to: addDays(new Date(Math.max(...days)), DAYS_APART + 1),
      order: 'asc' as const
    }
    const [transactions, transfers, history] = await Promise.all([
      this.transactionRepository.findByUser(idUser, range),
      this.transferRepository.findByUser(idUser, range),
      this.transactionRepository.findByUser(idUser, { limit: HISTORY_SIZE, order: 'desc' })
    ])
    const known: knownMovement[] = [
      ...transactions.filter((item: TransactionPF) => item.idAccount === idAccount).map((item: TransactionPF) => ({
        day: today(item.transactionDate),
        cents: this.toCents(this.isIncome(item) ? item.amount : -item.amount)
      })),
      ...transfers.filter((item: Transfer) => item.idFromAccount === idAccount || item.idToAccount === idAccount).map((item: Transfer) => ({
        day: today(item.transferDate),
        cents: this.toCents(item.idToAccount === idAccount ? item.amount : -item.amount)
      }))
    ]

    return lines.map((line: statementLineDTO) => ({
      isDuplicate: this.takeClosest(known, line),
      idCategory: this.categoryFor(line, history)
    }))
  }

  /**
   * Looks for the movement of a line, and leaves it out of the next searches.
   *
   * @private
   * @param {knownMovement[]} known - Movements nobody has answered for yet.
   * @param {statementLineDTO} line - Line of the statement.
   * @returns {boolean}
   */
  private takeClosest (known: knownMovement[], line: statementLineDTO): boolean {
    const [day, cents]: [Date, number] = [this.dayOf(line), this.toCents(line.amount)]
    const distance = (movement: knownMovement): number => Math.abs(movement.day.getTime() - day.getTime())
    const [closest] = known
      .filter((movement: knownMovement) => movement.cents === cents && distance(movement) <= addDays(new Date(0), DAYS_APART).getTime())
      .sort((first: knownMovement, second: knownMovement) => distance(first) - distance(second))

    if (closest === undefined) return false
    known.splice(known.indexOf(closest), 1)

    return true
  }

  /**
   * The last category given to the same description, or to one that starts the
   * same way, as long as it is on the same side: money in or money out.
   *
   * @private
   * @param {statementLineDTO} line - Line of the statement.
   * @param {TransactionPF[]} history - Movements of the user, the newest first.
   * @returns {number | null}
   */
  private categoryFor (line: statementLineDTO, history: TransactionPF[]): number | null {
    const words: string[] = this.wordsOf(line.description)
    if (words.length === 0) return null

    const sameSide: TransactionPF[] = history.filter((item: TransactionPF) => this.isIncome(item) === (line.amount > 0))
    const matches = (count: number): number | undefined => sameSide.find((item: TransactionPF) => {
      const others: string[] = this.wordsOf(item.description)

      return others.length > 0 && others.slice(0, count).join(' ') === words.slice(0, count).join(' ')
    })?.idCategory

    return matches(Infinity) ?? matches(2) ?? null
  }

  /**
   * Words of a description, without the accents, the numbers and the signs a
   * bank adds to each operation.
   *
   * @private
   * @param {string} description - Text to split.
   * @returns {string[]}
   */
  private wordsOf (description: string): string[] {
    return description.normalize('NFD').toLowerCase().replace(/[\u0300-\u036f]/g, '').split(/[^a-z]+/).filter((word: string) => word.length > 1)
  }

  private dayOf (line: statementLineDTO): Date {
    return new Date(`${line.day}T00:00:00.000Z`)
  }

  private toCents (amount: number): number {
    return Math.round(amount * 100)
  }

  private isIncome (item: TransactionPF): boolean {
    return isIncomeCategoryType(item.category?.categoryType?.name)
  }
}
