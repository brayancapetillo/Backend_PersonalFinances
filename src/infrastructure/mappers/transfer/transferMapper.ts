// - Prisma's import
import { Prisma } from '@prisma/client'

// - Entity's import
import { Transfer } from '@domain/entities/transfer.entity'

// - Mapper's import
import { toDomainAccount } from '../account/accountMapper'

/** Relations every read of a transfer brings along. */
export const TRANSFER_RELATIONS = { fromAccount: { include: { accountType: true } }, toAccount: { include: { accountType: true } } } as const

/**
 * Maps a Prisma transfer to a domain Transfer.
 *
 * @param {Prisma.transferGetPayload} transfer - The transfer with its accounts.
 * @returns {Transfer}
 */
export function toDomainTransfer (transfer: Prisma.transferGetPayload<{ include: typeof TRANSFER_RELATIONS }>): Transfer {
  return new Transfer(
    transfer.id,
    transfer.idFromAccount,
    transfer.idToAccount,
    transfer.amount.toNumber(),
    transfer.transferDate,
    transfer.description,
    transfer.createdAt,
    toDomainAccount(transfer.fromAccount),
    toDomainAccount(transfer.toAccount)
  )
}
