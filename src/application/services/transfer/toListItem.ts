// -DTO's import
import { transferListItemDTO } from '@application/dtos/transfer/transfer.dto'

// -Entity's import
import { Transfer } from '@domain/entities/transfer.entity'

// -Constant's import
import { isCreditAccountType } from '@shared/constants/finance/accountType'

/**
 * Shapes a transfer for the screen.
 *
 * @param {Transfer} transfer - Transfer to shape, with its accounts.
 * @returns {transferListItemDTO}
 */
export function toListItem (transfer: Transfer): transferListItemDTO {
  return {
    id: transfer.id,
    idFromAccount: transfer.idFromAccount,
    fromAccountName: transfer.fromAccount?.name ?? '—',
    idToAccount: transfer.idToAccount,
    toAccountName: transfer.toAccount?.name ?? '—',
    isCardPayment: isCreditAccountType(transfer.toAccount?.accountType?.name),
    amount: transfer.amount,
    transferDate: transfer.transferDate,
    description: transfer.description,
    createdAt: transfer.createdAt
  }
}
