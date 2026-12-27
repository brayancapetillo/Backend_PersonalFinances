BEGIN TRY

BEGIN TRAN;

-- AlterTable: the categories that already exist stay shared
ALTER TABLE [dbo].[category] ADD [idUser] INT;

-- AlterTable
ALTER TABLE [dbo].[transactionPF] ADD [idInstallmentPlan] INT,
[installmentNumber] INT;

-- CreateTable
CREATE TABLE [dbo].[installmentPlan] (
    [id] INT NOT NULL IDENTITY(1,1),
    [idAccount] INT NOT NULL,
    [idCategory] INT NOT NULL,
    [idTransactionType] INT NOT NULL,
    [description] NVARCHAR(100) NOT NULL,
    [totalAmount] DECIMAL(10,4) NOT NULL,
    [months] INT NOT NULL,
    [purchaseDate] DATE NOT NULL,
    [paidBefore] INT NOT NULL CONSTRAINT [installmentPlan_paidBefore_df] DEFAULT 0,
    [chargedCount] INT NOT NULL CONSTRAINT [installmentPlan_chargedCount_df] DEFAULT 0,
    [nextChargeDate] DATE,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [installmentPlan_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [installmentPlan_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[receipt] (
    [idTransaction] INT NOT NULL,
    [image] NVARCHAR(max) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [receipt_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [receipt_pkey] PRIMARY KEY CLUSTERED ([idTransaction])
);

-- CreateTable
CREATE TABLE [dbo].[pushSubscription] (
    [id] INT NOT NULL IDENTITY(1,1),
    [idUser] INT NOT NULL,
    [endpoint] NVARCHAR(800) NOT NULL,
    [p256dh] NVARCHAR(150) NOT NULL,
    [auth] NVARCHAR(50) NOT NULL,
    [language] NVARCHAR(5) NOT NULL,
    [currency] NVARCHAR(3) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [pushSubscription_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [pushSubscription_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [pushSubscription_endpoint_key] UNIQUE NONCLUSTERED ([endpoint])
);

-- CreateTable
CREATE TABLE [dbo].[sentNotice] (
    [id] INT NOT NULL IDENTITY(1,1),
    [idUser] INT NOT NULL,
    [key] NVARCHAR(100) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [sentNotice_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [sentNotice_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [sentNotice_idUser_key_key] UNIQUE NONCLUSTERED ([idUser],[key])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [category_idUser_idx] ON [dbo].[category]([idUser]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [transactionPF_idInstallmentPlan_idx] ON [dbo].[transactionPF]([idInstallmentPlan]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [installmentPlan_idAccount_idx] ON [dbo].[installmentPlan]([idAccount]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [installmentPlan_nextChargeDate_idx] ON [dbo].[installmentPlan]([nextChargeDate]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [pushSubscription_idUser_idx] ON [dbo].[pushSubscription]([idUser]);

-- AddForeignKey
ALTER TABLE [dbo].[category] ADD CONSTRAINT [category_idUser_fkey] FOREIGN KEY ([idUser]) REFERENCES [dbo].[userPF]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[transactionPF] ADD CONSTRAINT [transactionPF_idInstallmentPlan_fkey] FOREIGN KEY ([idInstallmentPlan]) REFERENCES [dbo].[installmentPlan]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[installmentPlan] ADD CONSTRAINT [installmentPlan_idAccount_fkey] FOREIGN KEY ([idAccount]) REFERENCES [dbo].[account]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[installmentPlan] ADD CONSTRAINT [installmentPlan_idCategory_fkey] FOREIGN KEY ([idCategory]) REFERENCES [dbo].[category]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[installmentPlan] ADD CONSTRAINT [installmentPlan_idTransactionType_fkey] FOREIGN KEY ([idTransactionType]) REFERENCES [dbo].[transactionType]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[receipt] ADD CONSTRAINT [receipt_idTransaction_fkey] FOREIGN KEY ([idTransaction]) REFERENCES [dbo].[transactionPF]([id]) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[pushSubscription] ADD CONSTRAINT [pushSubscription_idUser_fkey] FOREIGN KEY ([idUser]) REFERENCES [dbo].[userPF]([id]) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[sentNotice] ADD CONSTRAINT [sentNotice_idUser_fkey] FOREIGN KEY ([idUser]) REFERENCES [dbo].[userPF]([id]) ON DELETE CASCADE ON UPDATE CASCADE;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
