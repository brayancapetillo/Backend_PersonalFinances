import { Category } from './category.entity'

export class Budget {
  constructor (
    public readonly id: number,
    public idUser: number,
    public idCategory: number,
    public amount: number,
    public startDate: Date,
    public endDate: Date,
    public createdAt: Date,
    public category?: Category
  ) {}
}
