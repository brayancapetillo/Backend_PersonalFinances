BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[userPF] ADD [failedAttempts] INT NOT NULL CONSTRAINT [userPF_failedAttempts_df] DEFAULT 0,
[lockedUntil] DATETIME2,
[sessionsValidFrom] DATETIME2;

-- Signing in now asks for a verified email. Whoever registered before never got one to verify, so they stay in
UPDATE [dbo].[userPF] SET [verify] = 1 WHERE [verify] = 0;

-- CreateTable
CREATE TABLE [dbo].[emailToken] (
    [id] INT NOT NULL IDENTITY(1,1),
    [idUser] INT NOT NULL,
    [type] NVARCHAR(20) NOT NULL,
    [tokenHash] CHAR(64) NOT NULL,
    [expiresAt] DATETIME2 NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [emailToken_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [emailToken_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [emailToken_tokenHash_key] UNIQUE NONCLUSTERED ([tokenHash])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [emailToken_idUser_type_idx] ON [dbo].[emailToken]([idUser], [type]);

-- AddForeignKey
ALTER TABLE [dbo].[emailToken] ADD CONSTRAINT [emailToken_idUser_fkey] FOREIGN KEY ([idUser]) REFERENCES [dbo].[userPF]([id]) ON DELETE CASCADE ON UPDATE CASCADE;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
