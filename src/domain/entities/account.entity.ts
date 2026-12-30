import { AccountType } from '@domain/entities/accountType.entity'
import { Bank } from './bank.entity'

export class Account {
  constructor (
    public readonly id: number,
    public idUser: number,
    public name: string,
    public idBank: number,
    public idAccountType: number,
    public balance: number,
    /** Null for cash, and for the vouchers whose card has none */
    public accountNumber: string | null,
    public createdAt: Date,
    public updatedAt: Date,
    public creditUsed?: number,
    public creditLimit?: number,
    public cutOffDate?: Date,
    public paymentDueDate?: Date,
    public bank?: Bank,
    public accountType?: AccountType,
    /** Put away by its user: its movements still count, but nothing new is registered in it */
    public isArchived: boolean = false
  ) {}
}
