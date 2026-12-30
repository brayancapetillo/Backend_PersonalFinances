// -Entity's import
import { PushSubscription } from '@domain/entities/pushSubscription.entity'

/**
 * @interface IPushRepository
 * @description Defines the methods required to send notices to the browsers.
 */
export interface IPushRepository {
  /** Stores a browser, or gives it to whoever uses it now. */
  save: (subscription: PushSubscription) => Promise<void>
  /** Forgets a browser of a user. */
  remove: (idUser: number, endpoint: string) => Promise<void>
  /** Forgets a browser that no longer exists. */
  forget: (endpoint: string) => Promise<void>
  findAll: () => Promise<PushSubscription[]>
  /** Browsers of a user. */
  findByUser: (idUser: number) => Promise<PushSubscription[]>
  /** Takes a notice to send it; false when it was already sent. */
  claim: (idUser: number, key: string) => Promise<boolean>
  /** Gives back a notice that could not be sent, so it is tried again. */
  release: (idUser: number, key: string) => Promise<void>
  /** Name of every shared category in a language. */
  categoryNames: (language: string) => Promise<Map<number, string>>
}
