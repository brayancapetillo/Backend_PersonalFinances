import { GoalMovement } from './goalMovement.entity'

export class Goal {
  constructor (
    public readonly id: number,
    public idUser: number,
    public name: string,
    public targetAmount: number,
    /** What it holds: the sum of its movements, or the balance of the account it follows */
    public currentAmount: number,
    public targetDate: Date,
    public createdAt: Date,
    /** Account whose balance it follows; null when it has movements of its own */
    public idAccount: number | null = null,
    public accountName: string | null = null,
    /** Its own movements, the newest first */
    public movements: GoalMovement[] = []
  ) {}
}
