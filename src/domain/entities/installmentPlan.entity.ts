import { Account } from '@domain/entities/account.entity'
import { Category } from '@domain/entities/category.entity'

/** A purchase paid in monthly installments without interest. */
export class InstallmentPlan {
  constructor (
    public readonly id: number,
    public idAccount: number,
    public idCategory: number,
    public idTransactionType: number,
    public description: string,
    public totalAmount: number,
    public months: number,
    public purchaseDate: Date,
    /** Installments paid before it was registered here */
    public paidBefore: number,
    /** Installments already registered, or paid before */
    public chargedCount: number,
    /** Null once every installment is registered */
    public nextChargeDate: Date | null,
    public createdAt: Date,
    public account?: Account,
    public category?: Category
  ) {}
}
