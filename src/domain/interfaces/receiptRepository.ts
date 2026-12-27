/**
 * @interface IReceiptRepository
 * @description Defines the methods required for the photos of the receipts.
 */
export interface IReceiptRepository {
  /** The photo of a transaction as a data URL, or null when it has none. */
  find: (idTransaction: number) => Promise<string | null>
  /** Stores the photo, or replaces the one it had. */
  save: (idTransaction: number, image: string) => Promise<void>
  delete: (idTransaction: number) => Promise<void>
}
