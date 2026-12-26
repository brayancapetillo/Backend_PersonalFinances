BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[userPF] ADD [twoFactorSecret] NVARCHAR(255),
[twoFactorEnabled] BIT NOT NULL CONSTRAINT [userPF_twoFactorEnabled_df] DEFAULT 0,
[twoFactorLastStep] INT;

-- CreateTable
CREATE TABLE [dbo].[recoveryCode] (
    [id] INT NOT NULL IDENTITY(1,1),
    [idUser] INT NOT NULL,
    [codeHash] CHAR(64) NOT NULL,
    CONSTRAINT [recoveryCode_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [recoveryCode_idUser_codeHash_key] UNIQUE NONCLUSTERED ([idUser],[codeHash])
);

-- AddForeignKey
ALTER TABLE [dbo].[recoveryCode] ADD CONSTRAINT [recoveryCode_idUser_fkey] FOREIGN KEY ([idUser]) REFERENCES [dbo].[userPF]([id]) ON DELETE CASCADE ON UPDATE CASCADE;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
