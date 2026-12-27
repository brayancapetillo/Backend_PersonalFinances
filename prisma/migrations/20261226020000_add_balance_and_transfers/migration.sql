BEGIN TRY

BEGIN TRAN;

-- AlterTable: balances now add up over time, so they need more room than a single amount
ALTER TABLE [dbo].[account] ALTER COLUMN [balance] DECIMAL(18,4) NOT NULL;
ALTER TABLE [dbo].[account] ALTER COLUMN [creditUsed] DECIMAL(18,4) NULL;

-- AlterTable: the movements that already exist stay out of the balance
ALTER TABLE [dbo].[transactionPF] ADD [movesBalance] BIT NOT NULL CONSTRAINT [transactionPF_movesBalance_df] DEFAULT 0;

-- CreateTable
CREATE TABLE [dbo].[transfer] (
    [id] INT NOT NULL IDENTITY(1,1),
    [idFromAccount] INT NOT NULL,
    [idToAccount] INT NOT NULL,
    [amount] DECIMAL(10,4) NOT NULL,
    [transferDate] DATETIME2 NOT NULL,
    [description] NVARCHAR(100) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [transfer_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [transfer_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [transfer_idFromAccount_transferDate_idx] ON [dbo].[transfer]([idFromAccount], [transferDate]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [transfer_idToAccount_transferDate_idx] ON [dbo].[transfer]([idToAccount], [transferDate]);

-- AddForeignKey
ALTER TABLE [dbo].[transfer] ADD CONSTRAINT [transfer_idFromAccount_fkey] FOREIGN KEY ([idFromAccount]) REFERENCES [dbo].[account]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[transfer] ADD CONSTRAINT [transfer_idToAccount_fkey] FOREIGN KEY ([idToAccount]) REFERENCES [dbo].[account]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
