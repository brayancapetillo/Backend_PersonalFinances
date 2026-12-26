BEGIN TRY

BEGIN TRAN;

-- CreateTable
CREATE TABLE [dbo].[userPF] (
    [id] INT NOT NULL IDENTITY(1,1),
    [email] NVARCHAR(255) NOT NULL,
    [name] NVARCHAR(255) NOT NULL,
    [lastName] NVARCHAR(255),
    [birthday] DATETIME2,
    [phone] NVARCHAR(12),
    [idSex] INT NOT NULL,
    [idLenguage] INT NOT NULL,
    [password] NVARCHAR(1000) NOT NULL,
    [verify] BIT NOT NULL CONSTRAINT [userPF_verify_df] DEFAULT 0,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [userPF_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [userPF_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [userPF_email_key] UNIQUE NONCLUSTERED ([email])
);

-- CreateTable
CREATE TABLE [dbo].[sex] (
    [id] INT NOT NULL IDENTITY(1,1),
    [name] NVARCHAR(50) NOT NULL,
    CONSTRAINT [sex_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[lenguage] (
    [id] INT NOT NULL IDENTITY(1,1),
    [code] NVARCHAR(5) NOT NULL,
    [name] NVARCHAR(50) NOT NULL,
    CONSTRAINT [lenguage_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[account] (
    [id] INT NOT NULL IDENTITY(1,1),
    [idUser] INT NOT NULL,
    [name] NVARCHAR(50) NOT NULL,
    [idBank] INT NOT NULL,
    [idAccountType] INT NOT NULL,
    [balance] DECIMAL(10,4) NOT NULL,
    [accountNumber] NVARCHAR(20) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [account_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [account_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [account_accountNumber_key] UNIQUE NONCLUSTERED ([accountNumber])
);

-- CreateTable
CREATE TABLE [dbo].[bank] (
    [id] INT NOT NULL IDENTITY(1,1),
    [name] NVARCHAR(50) NOT NULL,
    CONSTRAINT [bank_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[accountType] (
    [id] INT NOT NULL IDENTITY(1,1),
    [name] NVARCHAR(50) NOT NULL,
    CONSTRAINT [accountType_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[transactionPF] (
    [id] INT NOT NULL IDENTITY(1,1),
    [idCategory] INT NOT NULL,
    [idAccount] INT NOT NULL,
    [amount] DECIMAL(10,4) NOT NULL,
    [transactionDate] DATETIME2 NOT NULL,
    [description] NVARCHAR(1000) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [transactionPF_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [transactionPF_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[category] (
    [id] INT NOT NULL IDENTITY(1,1),
    [name] NVARCHAR(100) NOT NULL,
    [idCategoryType] INT NOT NULL,
    CONSTRAINT [category_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[categoryType] (
    [id] INT NOT NULL IDENTITY(1,1),
    [name] NVARCHAR(100) NOT NULL,
    CONSTRAINT [categoryType_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[budget] (
    [id] INT NOT NULL IDENTITY(1,1),
    [idUser] INT NOT NULL,
    [idCategory] INT NOT NULL,
    [amount] DECIMAL(10,4) NOT NULL,
    [startDate] DATETIME NOT NULL,
    [endDate] DATETIME NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [budget_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [budget_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[goal] (
    [id] INT NOT NULL IDENTITY(1,1),
    [idUser] INT NOT NULL,
    [name] NVARCHAR(100) NOT NULL,
    [targetAmount] DECIMAL(10,4) NOT NULL,
    [currentAmount] DECIMAL(10,4) NOT NULL,
    [targetDate] DATETIME NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [goal_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [goal_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[sexTranslation] (
    [id] INT NOT NULL IDENTITY(1,1),
    [idSex] INT NOT NULL,
    [idLenguage] INT NOT NULL,
    [name] NVARCHAR(50) NOT NULL,
    CONSTRAINT [sexTranslation_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [sexTranslation_idSex_idLenguage_name_key] UNIQUE NONCLUSTERED ([idSex],[idLenguage],[name])
);

-- CreateTable
CREATE TABLE [dbo].[accountTypeTranslation] (
    [id] INT NOT NULL IDENTITY(1,1),
    [idAccountType] INT NOT NULL,
    [idLenguage] INT NOT NULL,
    [name] NVARCHAR(50) NOT NULL,
    CONSTRAINT [accountTypeTranslation_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [accountTypeTranslation_idAccountType_idLenguage_name_key] UNIQUE NONCLUSTERED ([idAccountType],[idLenguage],[name])
);

-- CreateTable
CREATE TABLE [dbo].[categoryTranslation] (
    [id] INT NOT NULL IDENTITY(1,1),
    [idCategory] INT NOT NULL,
    [idLenguage] INT NOT NULL,
    [name] NVARCHAR(50) NOT NULL,
    CONSTRAINT [categoryTranslation_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [categoryTranslation_idCategory_idLenguage_name_key] UNIQUE NONCLUSTERED ([idCategory],[idLenguage],[name])
);

-- CreateTable
CREATE TABLE [dbo].[categoryTypeTranslation] (
    [id] INT NOT NULL IDENTITY(1,1),
    [idCategoryType] INT NOT NULL,
    [idLenguage] INT NOT NULL,
    [name] NVARCHAR(50) NOT NULL,
    CONSTRAINT [categoryTypeTranslation_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [categoryTypeTranslation_idCategoryType_idLenguage_name_key] UNIQUE NONCLUSTERED ([idCategoryType],[idLenguage],[name])
);

-- AddForeignKey
ALTER TABLE [dbo].[userPF] ADD CONSTRAINT [userPF_idSex_fkey] FOREIGN KEY ([idSex]) REFERENCES [dbo].[sex]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[userPF] ADD CONSTRAINT [userPF_idLenguage_fkey] FOREIGN KEY ([idLenguage]) REFERENCES [dbo].[lenguage]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[account] ADD CONSTRAINT [account_idUser_fkey] FOREIGN KEY ([idUser]) REFERENCES [dbo].[userPF]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[account] ADD CONSTRAINT [account_idBank_fkey] FOREIGN KEY ([idBank]) REFERENCES [dbo].[bank]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[account] ADD CONSTRAINT [account_idAccountType_fkey] FOREIGN KEY ([idAccountType]) REFERENCES [dbo].[accountType]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[transactionPF] ADD CONSTRAINT [transactionPF_idCategory_fkey] FOREIGN KEY ([idCategory]) REFERENCES [dbo].[category]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[transactionPF] ADD CONSTRAINT [transactionPF_idAccount_fkey] FOREIGN KEY ([idAccount]) REFERENCES [dbo].[account]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[category] ADD CONSTRAINT [category_idCategoryType_fkey] FOREIGN KEY ([idCategoryType]) REFERENCES [dbo].[categoryType]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[budget] ADD CONSTRAINT [budget_idUser_fkey] FOREIGN KEY ([idUser]) REFERENCES [dbo].[userPF]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[budget] ADD CONSTRAINT [budget_idCategory_fkey] FOREIGN KEY ([idCategory]) REFERENCES [dbo].[category]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[goal] ADD CONSTRAINT [goal_idUser_fkey] FOREIGN KEY ([idUser]) REFERENCES [dbo].[userPF]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[sexTranslation] ADD CONSTRAINT [sexTranslation_idSex_fkey] FOREIGN KEY ([idSex]) REFERENCES [dbo].[sex]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[sexTranslation] ADD CONSTRAINT [sexTranslation_idLenguage_fkey] FOREIGN KEY ([idLenguage]) REFERENCES [dbo].[lenguage]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[accountTypeTranslation] ADD CONSTRAINT [accountTypeTranslation_idAccountType_fkey] FOREIGN KEY ([idAccountType]) REFERENCES [dbo].[accountType]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[accountTypeTranslation] ADD CONSTRAINT [accountTypeTranslation_idLenguage_fkey] FOREIGN KEY ([idLenguage]) REFERENCES [dbo].[lenguage]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[categoryTranslation] ADD CONSTRAINT [categoryTranslation_idCategory_fkey] FOREIGN KEY ([idCategory]) REFERENCES [dbo].[category]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[categoryTranslation] ADD CONSTRAINT [categoryTranslation_idLenguage_fkey] FOREIGN KEY ([idLenguage]) REFERENCES [dbo].[lenguage]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[categoryTypeTranslation] ADD CONSTRAINT [categoryTypeTranslation_idCategoryType_fkey] FOREIGN KEY ([idCategoryType]) REFERENCES [dbo].[categoryType]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[categoryTypeTranslation] ADD CONSTRAINT [categoryTypeTranslation_idLenguage_fkey] FOREIGN KEY ([idLenguage]) REFERENCES [dbo].[lenguage]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
