/** What was answered to a change; null while it is still being registered. */
export interface savedAnswer {
  status: number
  response: string
}

/**
 * @interface ISyncedOperationRepository
 * @description Defines the methods required to register each change once.
 */
export interface ISyncedOperationRepository {
  /** Takes a change to register it; false when it already arrived before. */
  claim: (idUser: number, key: string) => Promise<boolean>
  /** What was answered the first time; null while there is no answer. */
  find: (idUser: number, key: string) => Promise<savedAnswer | null>
  /** Keeps the answer of a change that was registered. */
  complete: (idUser: number, key: string, answer: savedAnswer) => Promise<void>
  /** Gives back a change that was not registered, so it can be sent again. */
  release: (idUser: number, key: string) => Promise<void>
  /** Forgets the ones no device will send again, and says how many they were. */
  forgetBefore: (day: Date) => Promise<number>
}
