BEGIN TRY

BEGIN TRAN;

-- AlterTable: every account that already exists stays in use
ALTER TABLE [dbo].[account] ADD [isArchived] BIT NOT NULL CONSTRAINT [account_isArchived_df] DEFAULT 0;

-- CreateTable
CREATE TABLE [dbo].[syncedOperation] (
    [id] INT NOT NULL IDENTITY(1,1),
    [idUser] INT NOT NULL,
    [key] NVARCHAR(36) NOT NULL,
    [status] INT,
    [response] NVARCHAR(max),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [syncedOperation_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [syncedOperation_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [syncedOperation_idUser_key_key] UNIQUE NONCLUSTERED ([idUser],[key])
);

-- AddForeignKey
ALTER TABLE [dbo].[syncedOperation] ADD CONSTRAINT [syncedOperation_idUser_fkey] FOREIGN KEY ([idUser]) REFERENCES [dbo].[userPF]([id]) ON DELETE CASCADE ON UPDATE CASCADE;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
