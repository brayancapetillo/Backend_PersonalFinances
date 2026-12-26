/**
 * @file templates.ts
 * @description The emails of the application, in Spanish like its screens.
 * @module Services/Mail
 */

// -Service's import
import { mailMessage } from './mail.service'

/** What changes from one email to another. */
interface mailContent {
  subject: string
  name: string
  paragraphs: string[]
  button?: { label: string, url: string }
  /** Small print under the button. */
  note: string
}

/**
 * Writes a text so it cannot be read as HTML: the name is typed by the user.
 *
 * @param {string} text - Text to write.
 * @returns {string}
 */
const escape = (text: string): string => text
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')

/**
 * Builds an email. Mail clients ignore style sheets and most of the modern
 * CSS, so it is a table with the styles written on each element.
 *
 * @param {string} to - Address it goes to.
 * @param {mailContent} content - What it says.
 * @returns {mailMessage}
 */
const build = (to: string, { subject, name, paragraphs, button, note }: mailContent): mailMessage => {
  const paragraph = (text: string): string => `<p style="margin:0 0 16px;font-size:16px;line-height:24px;color:#475569">${escape(text)}</p>`

  const action: string = button !== undefined
    ? `<p style="margin:24px 0;text-align:center"><a href="${escape(button.url)}" style="display:inline-block;padding:14px 28px;border-radius:8px;background:#eab308;color:#1e293b;font-size:16px;font-weight:bold;text-decoration:none">${escape(button.label)}</a></p>
<p style="margin:0 0 16px;font-size:13px;line-height:20px;color:#64748b">Si el botón no funciona, copia esta dirección en tu navegador:<br><a href="${escape(button.url)}" style="color:#64748b;word-break:break-all">${escape(button.url)}</a></p>`
    : ''

  return {
    to,
    subject,
    text: [`Hola, ${name}:`, ...paragraphs, ...(button !== undefined ? [`${button.label}: ${button.url}`] : []), note, 'Personal Finances'].join('\n\n'),
    html: `<!DOCTYPE html>
<html lang="es">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(subject)}</title></head>
<body style="margin:0;padding:24px 12px;background:#e2e8f8;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px"><tr><td style="padding:32px">
<p style="margin:0 0 24px;font-size:20px;font-weight:bold;color:#1e293b">Personal Finances</p>
${paragraph(`Hola, ${name}:`)}
${paragraphs.map(paragraph).join('\n')}
${action}
<p style="margin:24px 0 0;padding-top:16px;border-top:1px solid #e2e8f0;font-size:13px;line-height:20px;color:#64748b">${escape(note)}</p>
</td></tr></table>
</td></tr></table>
</body>
</html>`
  }
}

/**
 * Asks to confirm the email of a new account.
 *
 * @param {string} to - Address it goes to.
 * @param {string} name - Name of the user.
 * @param {string} url - Link that confirms it.
 * @returns {mailMessage}
 */
export const verifyEmailMail = (to: string, name: string, url: string): mailMessage => build(to, {
  subject: 'Confirma tu correo',
  name,
  paragraphs: ['Gracias por registrarte. Solo falta confirmar que este correo es tuyo para que puedas entrar.'],
  button: { label: 'Confirmar mi correo', url },
  note: 'El enlace funciona durante 24 horas. Si no creaste esta cuenta, ignora este mensaje.'
})

/**
 * Carries the link to choose a new password.
 *
 * @param {string} to - Address it goes to.
 * @param {string} name - Name of the user.
 * @param {string} url - Link that lets them choose it.
 * @returns {mailMessage}
 */
export const resetPasswordMail = (to: string, name: string, url: string): mailMessage => build(to, {
  subject: 'Recupera tu contraseña',
  name,
  paragraphs: ['Recibimos una solicitud para cambiar la contraseña de tu cuenta.'],
  button: { label: 'Elegir una contraseña nueva', url },
  note: 'El enlace funciona durante 30 minutos y una sola vez. Si no lo pediste, ignora este mensaje: tu contraseña sigue igual.'
})

/**
 * Tells that the password changed, in case it was somebody else.
 *
 * @param {string} to - Address it goes to.
 * @param {string} name - Name of the user.
 * @param {string} url - Page to ask for another change.
 * @returns {mailMessage}
 */
export const passwordChangedMail = (to: string, name: string, url: string): mailMessage => build(to, {
  subject: 'Tu contraseña cambió',
  name,
  paragraphs: ['La contraseña de tu cuenta se cambió hace un momento y las sesiones que estaban abiertas se cerraron.', 'Si no fuiste tú, recupérala cuanto antes.'],
  button: { label: 'No fui yo', url },
  note: 'Si fuiste tú, no tienes que hacer nada.'
})
