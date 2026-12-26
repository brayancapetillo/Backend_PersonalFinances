/**
 * @file twoFactorRepository.ts
 * @description Contract of the storage behind the two-step verification.
 * @module Repositories
 */

export interface ITwoFactorRepository {
  /** Keeps a secret until its first code arrives; false when the verification is already on. */
  savePending: (idUser: number, secret: string) => Promise<boolean>
  /** Turns the verification on with its recovery codes; false when it already was. */
  enable: (idUser: number, secret: string, step: number, codeHashes: string[]) => Promise<boolean>
  /** Turns it off and forgets everything about it. */
  disable: (idUser: number) => Promise<void>
  /** Uses up the code of a period; false when it, or a later one, was already used. */
  useStep: (idUser: number, step: number) => Promise<boolean>
  /** Uses up a recovery code; false when there is no such code. */
  useRecoveryCode: (idUser: number, codeHash: string) => Promise<boolean>
}
