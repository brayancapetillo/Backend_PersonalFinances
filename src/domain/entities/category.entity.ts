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

  /** Whether its user wrote the name: the shared ones are in English and each client translates them. */
  public get isOwn (): boolean {
    return this.idUser !== null
  }
}
