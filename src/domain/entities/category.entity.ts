import { CategoryType } from './categoryType.entity'

export class Category {
  constructor (
    public readonly id: number,
    public readonly name: string,
    public readonly idCategoryType: number,
    public categoryType?: CategoryType,
    /** Who created it; null when it is shared by everybody */
    public readonly idUser: number | null = null
  ) {}
}
