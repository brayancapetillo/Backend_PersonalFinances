BEGIN TRY

BEGIN TRAN;

-- AlterTable: cash has no number, and a voucher card may not have one.
-- A plain UNIQUE only allows one account without number, so it becomes a filtered index.
ALTER TABLE [dbo].[account] DROP CONSTRAINT [account_accountNumber_key];
ALTER TABLE [dbo].[account] ALTER COLUMN [accountNumber] NVARCHAR(20) NULL;
CREATE UNIQUE NONCLUSTERED INDEX [account_accountNumber_key] ON [dbo].[account]([accountNumber]) WHERE [accountNumber] IS NOT NULL;

-- The number of the cash accounts was made up
EXEC('UPDATE [a] SET [a].[accountNumber] = NULL FROM [dbo].[account] AS [a] INNER JOIN [dbo].[accountType] AS [t] ON [t].[id] = [a].[idAccountType] WHERE [t].[name] = ''cash''');

-- The catalogs of a new database come from its seeds; the ones that already have them only get what is new.
-- The identifiers are written down because the frontend knows them, and SQL Server can skip some after a restart.
IF EXISTS (SELECT 1 FROM [dbo].[accountType]) AND NOT EXISTS (SELECT 1 FROM [dbo].[accountType] WHERE [name] = 'voucher')
BEGIN
    SET IDENTITY_INSERT [dbo].[accountType] ON;
    INSERT INTO [dbo].[accountType] ([id], [name]) VALUES (4, N'voucher');
    SET IDENTITY_INSERT [dbo].[accountType] OFF;

    INSERT INTO [dbo].[accountTypeTranslation] ([idAccountType], [idLenguage], [name])
    SELECT [t].[id], [l].[id], CASE [l].[code] WHEN 'es' THEN N'Vales' WHEN 'en' THEN N'Vouchers' ELSE N'Titres-repas' END
    FROM [dbo].[accountType] AS [t] CROSS JOIN [dbo].[lenguage] AS [l]
    WHERE [t].[name] = 'voucher';
END;

IF EXISTS (SELECT 1 FROM [dbo].[bank]) AND NOT EXISTS (SELECT 1 FROM [dbo].[bank] WHERE [name] = N'Edenred')
BEGIN
    SET IDENTITY_INSERT [dbo].[bank] ON;
    INSERT INTO [dbo].[bank] ([id], [name])
    VALUES (18, N'Edenred'), (19, N'Sí Vale'), (20, N'Pluxee'), (21, N'Efectivale'), (22, N'Broxel'), (23, N'Toka'), (24, N'Otro emisor de vales');
    SET IDENTITY_INSERT [dbo].[bank] OFF;
END;

-- AlterTable
ALTER TABLE [dbo].[goal] ADD [idAccount] INT;

-- CreateTable
CREATE TABLE [dbo].[goalMovement] (
    [id] INT NOT NULL IDENTITY(1,1),
    [idGoal] INT NOT NULL,
    [amount] DECIMAL(10,4) NOT NULL,
    [note] NVARCHAR(200) NOT NULL CONSTRAINT [goalMovement_note_df] DEFAULT '',
    [kind] NVARCHAR(20) NOT NULL CONSTRAINT [goalMovement_kind_df] DEFAULT 'manual',
    [movementDate] DATETIME2 NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [goalMovement_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [goalMovement_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [goalMovement_idGoal_idx] ON [dbo].[goalMovement]([idGoal]);

-- What the goals already had is their first movement, so the list adds up to what they hold
INSERT INTO [dbo].[goalMovement] ([idGoal], [amount], [kind], [movementDate])
SELECT [id], [currentAmount], 'opening', [createdAt] FROM [dbo].[goal] WHERE [currentAmount] > 0;

-- AddForeignKey: it runs apart because the column does not exist yet when the rest is compiled
EXEC('ALTER TABLE [dbo].[goal] ADD CONSTRAINT [goal_idAccount_fkey] FOREIGN KEY ([idAccount]) REFERENCES [dbo].[account]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION');

-- AddForeignKey
ALTER TABLE [dbo].[goalMovement] ADD CONSTRAINT [goalMovement_idGoal_fkey] FOREIGN KEY ([idGoal]) REFERENCES [dbo].[goal]([id]) ON DELETE CASCADE ON UPDATE CASCADE;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
