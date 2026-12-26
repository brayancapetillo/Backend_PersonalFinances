BEGIN TRY

BEGIN TRAN;

-- CreateTable
CREATE TABLE [dbo].[scheduledJob] (
    [id] INT NOT NULL IDENTITY(1,1),
    [idAccount] INT NOT NULL,
    [idCategory] INT NOT NULL,
    [idTransactionType] INT NOT NULL,
    [name] NVARCHAR(100) NOT NULL,
    [amount] DECIMAL(10,4) NOT NULL,
    [frequency] NVARCHAR(20) NOT NULL,
    [dayOfMonth] INT,
    [startDate] DATE NOT NULL,
    [advanceWeekend] BIT NOT NULL CONSTRAINT [scheduledJob_advanceWeekend_df] DEFAULT 0,
    [isActive] BIT NOT NULL CONSTRAINT [scheduledJob_isActive_df] DEFAULT 1,
    [nextRunDate] DATE NOT NULL,
    [lastRunDate] DATE,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [scheduledJob_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [scheduledJob_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [scheduledJob_isActive_nextRunDate_idx] ON [dbo].[scheduledJob]([isActive], [nextRunDate]);

-- AddForeignKey
ALTER TABLE [dbo].[scheduledJob] ADD CONSTRAINT [scheduledJob_idAccount_fkey] FOREIGN KEY ([idAccount]) REFERENCES [dbo].[account]([id]) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[scheduledJob] ADD CONSTRAINT [scheduledJob_idCategory_fkey] FOREIGN KEY ([idCategory]) REFERENCES [dbo].[category]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[scheduledJob] ADD CONSTRAINT [scheduledJob_idTransactionType_fkey] FOREIGN KEY ([idTransactionType]) REFERENCES [dbo].[transactionType]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
