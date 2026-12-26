BEGIN TRY

BEGIN TRAN;

-- CreateTable
CREATE TABLE [dbo].[transactionType] (
    [id] INT NOT NULL IDENTITY(1,1),
    [name] NVARCHAR(100) NOT NULL,
    CONSTRAINT [transactionType_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- AddForeignKey
ALTER TABLE [dbo].[transactionPF] ADD CONSTRAINT [transactionPF_idTransactionType_fkey] FOREIGN KEY ([idTransactionType]) REFERENCES [dbo].[transactionType]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
