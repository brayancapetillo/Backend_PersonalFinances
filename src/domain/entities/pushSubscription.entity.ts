/** A browser that accepted the notices. */
export class PushSubscription {
  constructor (
    public readonly idUser: number,
    /** Address of the push service of the browser */
    public readonly endpoint: string,
    public readonly p256dh: string,
    public readonly auth: string,
    /** Language the notices are written in */
    public readonly language: string,
    /** Currency of their amounts */
    public readonly currency: string
  ) {}
}
