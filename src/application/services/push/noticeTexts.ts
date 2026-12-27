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
}

const SPANISH: noticeTexts = {
  locale: 'es-MX',
  cardDue: (card, amount, days) => {
    const when: string = days < 0 ? 'Venció ayer' : days === 0 ? 'Vence hoy' : days === 1 ? 'Vence mañana' : `Vence en ${days} días`

    return { title: days < 0 ? `Pago vencido de ${card}` : `Pago próximo de ${card}`, body: `${when}. Debes ${amount}.` }
  },
  budgetWarning: (category, spent, amount) => ({ title: `${category} está cerca del límite`, body: `Llevas ${spent} de ${amount}.` }),
  budgetExceeded: (category, spent, amount) => ({ title: `Te pasaste en ${category}`, body: `Llevas ${spent} de ${amount}.` }),
  jobRegistered: (job, amount) => ({ title: `Se registró ${job}`, body: amount })
}

const ENGLISH: noticeTexts = {
  locale: 'en-US',
  cardDue: (card, amount, days) => {
    const when: string = days < 0 ? 'It was due yesterday' : days === 0 ? 'Due today' : days === 1 ? 'Due tomorrow' : `Due in ${days} days`

    return { title: days < 0 ? `Payment overdue for ${card}` : `Payment due soon for ${card}`, body: `${when}. You owe ${amount}.` }
  },
  budgetWarning: (category, spent, amount) => ({ title: `${category} is close to the limit`, body: `You have spent ${spent} of ${amount}.` }),
  budgetExceeded: (category, spent, amount) => ({ title: `You went over on ${category}`, body: `You have spent ${spent} of ${amount}.` }),
  jobRegistered: (job, amount) => ({ title: `${job} was recorded`, body: amount })
}

/**
 * Texts of a language.
 *
 * @param {string} language - Its code.
 * @returns {noticeTexts}
 */
export const textsIn = (language: string): noticeTexts => language === 'en' ? ENGLISH : SPANISH
