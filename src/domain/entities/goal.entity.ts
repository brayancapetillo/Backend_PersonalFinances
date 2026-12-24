export class Goal {
  constructor (
    public readonly id: number,
    public idUser: number,
    public name: string,
    public targetAmount: number,
    public currentAmount: number,
    public targetDate: Date,
    public createdAt: Date
  ) {}
}
