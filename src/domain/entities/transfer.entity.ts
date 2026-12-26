import { Account } from './account.entity'

/** Money moved between two accounts of the same user: neither income nor expense. */
export class Transfer {
  constructor (
    public readonly id: number,
    public idFromAccount: number,
    public idToAccount: number,
    public amount: number,
    public transferDate: Date,
    public description: string,
    public createdAt: Date,
    public fromAccount?: Account,
    public toAccount?: Account
  ) {}
}
