/**
 * @file noticeTexts.ts
 * @description What the notices say, in each language of the application.
 * @module Services/Push
 */

/** Writes the notices with the amounts already formatted. */
interface noticeTexts {
  locale: string
  cardDue: (card: string, amount: string, days: number) => { title: string, body: string }
  budgetWarning: (category: string, spent: string, amount: string) => { title: string, body: string }
  budgetExceeded: (category: string, spent: string, amount: string) => { title: string, body: string }
  jobRegistered: (job: string, amount: string) => { title: string, body: string }
  /** The one the user asks for, to see that they arrive. */
  test: { title: string, body: string }
}

const SPANISH: noticeTexts = {
  locale: 'es-MX',
  cardDue: (card, amount, days) => {
    const when: string = days === 0 ? 'Vence hoy' : days === 1 ? 'Vence mañana' : `Vence en ${days} días`

    return { title: `Pago próximo de ${card}`, body: `${when}. Debes ${amount}.` }
  },
  budgetWarning: (category, spent, amount) => ({ title: `${category} está cerca del límite`, body: `Llevas ${spent} de ${amount}.` }),
  budgetExceeded: (category, spent, amount) => ({ title: `Te pasaste en ${category}`, body: `Llevas ${spent} de ${amount}.` }),
  jobRegistered: (job, amount) => ({ title: `Se registró ${job}`, body: amount }),
  test: { title: 'Los avisos funcionan', body: 'Así te llegarán los de tus pagos, presupuestos y movimientos programados.' }
}

const ENGLISH: noticeTexts = {
  locale: 'en-US',
  cardDue: (card, amount, days) => {
    const when: string = days === 0 ? 'Due today' : days === 1 ? 'Due tomorrow' : `Due in ${days} days`

    return { title: `Payment due soon for ${card}`, body: `${when}. You owe ${amount}.` }
  },
  budgetWarning: (category, spent, amount) => ({ title: `${category} is close to the limit`, body: `You have spent ${spent} of ${amount}.` }),
  budgetExceeded: (category, spent, amount) => ({ title: `You went over on ${category}`, body: `You have spent ${spent} of ${amount}.` }),
  jobRegistered: (job, amount) => ({ title: `${job} was recorded`, body: amount }),
  test: { title: 'Notices are working', body: 'This is how the ones about payments, budgets and scheduled transactions will arrive.' }
}

/**
 * Texts of a language.
 *
 * @param {string} language - Its code.
 * @returns {noticeTexts}
 */
export const textsIn = (language: string): noticeTexts => language === 'en' ? ENGLISH : SPANISH
