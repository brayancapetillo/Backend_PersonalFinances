/*
  Warnings:

  - Added the required column `idTransactionType` to the `transactionPF` table without a default value. This is not possible if the table is not empty.
  - Added the required column `thirdParties` to the `transactionPF` table without a default value. This is not possible if the table is not empty.

*/
BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[account] ADD [creditLimit] DECIMAL(10,4),
[creditUsed] DECIMAL(10,4),
[cutOffDate] DATE,
[paymentDueDate] DATE;

-- AlterTable
ALTER TABLE [dbo].[transactionPF] ADD [idTransactionType] INT NOT NULL,
[thirdParties] BIT NOT NULL;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
