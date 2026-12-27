import { Category } from '@domain/entities/category.entity'

/** What the user decides about a category of their own. */
export type saveCategoryDTO = Pick<Category, 'name' | 'idCategoryType'>
