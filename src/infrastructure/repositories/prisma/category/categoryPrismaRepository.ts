/**
 * @file categoryPrismaRepository.ts
 * @description Repository class for managing Category entities using Prisma as the ORM.
 * This class implements the CategoryRepository interface and provides methods for
 * interacting with the category table in the database.
 *
 * @module Repositories/Category
 */

// -Entity's import
import { saveCategoryDTO } from '@application/dtos/category/category.dto'
import { ICategoryRepository } from '@domain/interfaces/categoryRepository'
import { Category } from '@domain/entities/category.entity'

// -Prisma's import
import { category as prismaCategory, PrismaClient } from '@prisma/client'

// -Mapper's import
import { toDomainCategory } from '@infrastructure/mappers/category/categoryMapper'

/**
 * CategoryPrismaRepository class for handling database operations related to Category entities.
 * This class implements the CategoryRepository interface, providing methods for
 * retrieving Category entities in the database.
 */
export class CategoryPrismaRepository implements ICategoryRepository {
  private readonly prisma: PrismaClient

  /**
   * Constructor for TransactionPFPrismaRepository.
   *
   * @param {PrismaClient} prisma - An instance of PrismaClient for database operations.
   */
  constructor (prisma: PrismaClient) {
    this.prisma = prisma
  }

  /**
   * The shared categories and the ones of a user.
   *
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<Category[]>}
   */
  public async getCategories (idUser: number): Promise<Category[]> {
    const categories: prismaCategory[] = await this.prisma.category.findMany({
      where: { OR: [{ idUser: null }, { idUser }] },
      include: { categoryType: true }
    })

    return categories.map((category: prismaCategory) => toDomainCategory(category))
  }

  /**
   * @param {number} id - Category to read.
   * @returns {Promise<Category | null>}
   */
  public async findById (id: number): Promise<Category | null> {
    const category = await this.prisma.category.findUnique({ where: { id }, include: { categoryType: true } })

    return category !== null ? toDomainCategory(category) : null
  }

  /**
   * @param {number} idUser - Who it belongs to.
   * @param {saveCategoryDTO} category - Its values.
   * @returns {Promise<Category>}
   */
  public async create (idUser: number, category: saveCategoryDTO): Promise<Category> {
    return toDomainCategory(await this.prisma.category.create({ data: { ...category, idUser }, include: { categoryType: true } }))
  }

  /**
   * @param {number} id - Category to change.
   * @param {saveCategoryDTO} category - The new values.
   * @returns {Promise<Category>}
   */
  public async update (id: number, category: saveCategoryDTO): Promise<Category> {
    return toDomainCategory(await this.prisma.category.update({ where: { id }, data: category, include: { categoryType: true } }))
  }

  /**
   * @param {number} id - Category to delete.
   * @returns {Promise<void>}
   */
  public async delete (id: number): Promise<void> {
    await this.prisma.category.delete({ where: { id } })
  }

  /**
   * @param {number} id - Category to look for.
   * @returns {Promise<boolean>} Whether anything points at it.
   */
  public async isUsed (id: number): Promise<boolean> {
    const where = { idCategory: id }
    const counts: number[] = await Promise.all([
      this.prisma.transactionPF.count({ where }),
      this.prisma.budget.count({ where }),
      this.prisma.scheduledJob.count({ where }),
      this.prisma.installmentPlan.count({ where })
    ])

    return counts.some((count: number) => count > 0)
  }
}
