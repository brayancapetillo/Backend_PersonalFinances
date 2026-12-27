/**
 * @file UserPFRepository.ts
 * @description This interface defines the contract for UserPF repository implementations.
 * It specifies the methods that any UserPF repository should implement for managing
 * UserPF entities in a data store.
 *
 * @module Repositories
 */

// -DTO's import
import { updateProfileDTO } from '@application/dtos/userPF/profile.dto'

// -Entity's import
import { Account } from '@domain/entities/account.entity'
import { Sex } from '@domain/entities/sex.entity'
import { UserPF } from '@domain/entities/userPF.entity'

/**
 * UserPFRepository interface
 *
 * This interface defines the methods required for interacting with UserPF data.
 * Implementing classes must provide concrete implementations of these methods.
 */
export interface UserPFRepository {
  create: (userPF: UserPF) => Promise<UserPF>
  findById: (id: number) => Promise<UserPF | null>
  findByEmail: (email: string) => Promise<UserPF | null>
  findByPhone: (phone: string) => Promise<UserPF | null>
  updateProfile: (id: number, profile: updateProfileDTO) => Promise<UserPF>
  updatePhoto: (id: number, photo: string | null) => Promise<UserPF>
  findSexes: () => Promise<Sex[]>
  updatePassword: (id: number, hashedPassword: string) => Promise<void>
  /** Counts a try before its password is checked; false when there are none left. */
  countSignInAttempt: (id: number, limit: number) => Promise<boolean>
  /** Takes back the last try, because it was right, and keeps the wrong ones. */
  forgiveSignInAttempt: (id: number) => Promise<void>
  /** Lets nobody in until a moment, and starts counting again. */
  lock: (id: number, until: Date) => Promise<void>
  /** Forgets the wrong passwords. */
  clearSignInAttempts: (id: number) => Promise<void>
  findAccountsByUserId: (userId: number) => Promise<Account[]>
}
