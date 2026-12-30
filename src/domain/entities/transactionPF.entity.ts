import { Account } from './account.entity'
import { Category } from './category.entity'

/** Place of a transaction in a purchase in installments. */
export interface transactionInstallment {
  idInstallmentPlan: number
  number: number
  /** How many there are; unknown when the plan was not read */
  months?: number
}

export class TransactionPF {
  constructor (
    public readonly id: number,
    public idCategory: number,
    public idAccount: number,
    public amount: number,
    public transactionDate: Date,
    public idTransactionType: number,
    public thirdParties: boolean,
    public description: string,
    public createdAt: Date,
    public category?: Category,
    public account?: Account,
    /** Whether it changed the balance of its account; false for the ones registered before balances followed them */
    public movesBalance: boolean = true,
    /** The purchase it is a payment of, when it is one */
    public installment: transactionInstallment | null = null,
    /** Whether it has the photo of its receipt */
    public hasReceipt: boolean = false,
    /** What it was spent on; empty when nobody said. The description is a free note */
    public concept: string = ''
  ) {}
}
