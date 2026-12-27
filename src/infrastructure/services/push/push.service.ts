/**
 * @file push.service.ts
 * @description Sends notices to the browsers through their push service.
 * @module Services/Push
 */

// -Library's import
import webPush from 'web-push'

// -Entity's import
import { PushSubscription } from '@domain/entities/pushSubscription.entity'

// -Config's import
import { conenv } from '@shared/config/config'

/** What a notice says and where it leads. */
export interface pushNotice {
  title: string
  body: string
  /** Page of the application it opens. */
  path: string
  /** A newer notice with the same tag replaces the one on screen. */
  tag: string
}

/** `gone` means the browser is no longer there. */
export type pushResult = 'sent' | 'gone' | 'failed'

/** Hours a push service keeps a notice for a device that is off. */
const TIME_TO_LIVE: number = 12 * 60 * 60

/** Time to wait for a push service. */
const TIMEOUT: number = 10000

/** Answers that mean a browser will not come back. */
const GONE: readonly number[] = [404, 410]

/**
 * @class PushService
 * @description Sends notices to the browsers through their push service.
 */
export class PushService {
  constructor (private readonly deliver: typeof webPush.sendNotification = webPush.sendNotification) {}

  /**
   * Key the browsers need to accept the notices.
   *
   * @returns {string | null} Null while the notices are not set up.
   */
  public get publicKey (): string | null {
    return conenv.VAPID_PUBLIC_KEY !== '' && conenv.VAPID_PRIVATE_KEY !== '' ? conenv.VAPID_PUBLIC_KEY : null
  }

  /**
   * @param {PushSubscription} subscription - Browser to send it to.
   * @param {pushNotice} notice - What it says.
   * @returns {Promise<pushResult>}
   */
  public async send (subscription: PushSubscription, notice: pushNotice): Promise<pushResult> {
    try {
      await this.deliver(
        { endpoint: subscription.endpoint, keys: { p256dh: subscription.p256dh, auth: subscription.auth } },
        JSON.stringify(this.payloadOf(notice)),
        {
          TTL: TIME_TO_LIVE,
          timeout: TIMEOUT,
          vapidDetails: { subject: this.subject, publicKey: conenv.VAPID_PUBLIC_KEY, privateKey: conenv.VAPID_PRIVATE_KEY }
        }
      )

      return 'sent'
    } catch (error: any) {
      if (GONE.includes(error?.statusCode)) return 'gone'
      console.error('A notice could not be sent', error?.message)

      return 'failed'
    }
  }

  /**
   * The shape the service worker of Angular shows without the application open.
   *
   * @private
   * @param {pushNotice} notice - What it says.
   * @returns {object}
   */
  private payloadOf (notice: pushNotice): object {
    return {
      notification: {
        title: notice.title,
        body: notice.body,
        tag: notice.tag,
        icon: '/assets/icons/icon-192.png',
        badge: '/assets/icons/badge-96.png',
        data: { onActionClick: { default: { operation: 'navigateLastFocusedOrOpen', url: notice.path } } }
      }
    }
  }

  /**
   * How a push service reaches whoever runs this server.
   *
   * @private
   * @returns {string}
   */
  private get subject (): string {
    if (conenv.APP_URL.startsWith('https://')) return conenv.APP_URL

    return `mailto:${conenv.MAIL_FROM.match(/[^\s<>"]+@[^\s<>"]+/)?.[0] ?? 'admin@example.com'}`
  }
}
