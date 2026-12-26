// -DTO's import
import { transactionFiltersDTO } from '@application/dtos/TransactionPF/transactionList.dto'

// -Express imports
import { Request } from 'express'

/** Rows returned when the caller does not ask for a specific amount. */
const DEFAULT_LIMIT: number = 50

/** Ceiling on how many rows one request can ask for. */
const MAX_LIMIT: number = 500

/**
 * Reads the requested page size, falling back to a default and refusing to
 * go past the ceiling so one request cannot pull the whole history.
 *
 * @param {unknown} raw - The raw query value.
 * @returns {number}
 */
const parseLimit = (raw: unknown): number => {
  const parsed: number = typeof raw === 'string' ? Number(raw) : NaN

  return Number.isInteger(parsed) && parsed > 0 ? Math.min(parsed, MAX_LIMIT) : DEFAULT_LIMIT
}

/**
 * Date range, size and order of a list, from the query of a request.
 *
 * @param {Request} req - The request, already validated by `getTransactionsSchema`.
 * @returns {transactionFiltersDTO}
 */
export const listFilters = (req: Request): transactionFiltersDTO => ({
  from: typeof req.query.from === 'string' ? new Date(req.query.from) : undefined,
  to: typeof req.query.to === 'string' ? new Date(req.query.to) : undefined,
  limit: parseLimit(req.query.limit),
  order: req.query.order === 'asc' ? 'asc' : 'desc'
})
