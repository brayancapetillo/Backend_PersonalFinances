/**
 * @file mail.service.ts
 * @description Sends the emails of the application through Nodemailer.
 * @module Services/Mail
 */

// -Library and tool imports
import nodemailer, { Transporter } from 'nodemailer'

// -Config's import
import { conenv } from '@shared/config/config'

/** An email ready to go. */
export interface mailMessage {
  to: string
  subject: string
  /** For whoever does not see the HTML, screen readers and filters included. */
  text: string
  html: string
}

/** Port that is encrypted from the first byte; the rest start plain and switch. */
const IMPLICIT_TLS_PORT: number = 465

/** Milliseconds to wait for the mail server, so nobody waits minutes for an answer. */
const TIMEOUT: number = 10000

/**
 * @class MailService
 * @description Sends the emails of the application.
 */
export class MailService {
  private transporter: Transporter | null = null

  /**
   * Sends an email.
   *
   * In development, while there is no mail server, it is written in the console
   * so the links can be followed. In any other environment that is an error: a
   * link in a log lets whoever reads it into the account.
   *
   * @param {mailMessage} message - What to send.
   * @returns {Promise<void>}
   * @throws {Error} When the mail server refuses it or does not answer.
   */
  public async send (message: mailMessage): Promise<void> {
    if (conenv.SMTP_HOST === '') {
      if (process.env.NODE_ENV !== 'development') throw new Error('SMTP_HOST is not configured')

      console.log(`\n[mail] SMTP_HOST is empty, so this was not sent\nTo: ${message.to}\nSubject: ${message.subject}\n\n${message.text}\n`)
      return
    }

    this.transporter ??= nodemailer.createTransport({
      host: conenv.SMTP_HOST,
      port: conenv.SMTP_PORT,
      secure: conenv.SMTP_PORT === IMPLICIT_TLS_PORT,
      auth: conenv.SMTP_USER !== '' ? { user: conenv.SMTP_USER, pass: conenv.SMTP_PASSWORD } : undefined,
      connectionTimeout: TIMEOUT,
      greetingTimeout: TIMEOUT,
      socketTimeout: TIMEOUT
    })

    await this.transporter.sendMail({ from: conenv.MAIL_FROM, ...message })
  }
}
