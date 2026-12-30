BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[transactionPF] ADD [concept] NVARCHAR(100) NOT NULL CONSTRAINT [transactionPF_concept_df] DEFAULT '';

-- What was written until now says what it was spent on, so it becomes the concept.
-- It runs apart because the column does not exist yet when the rest is compiled.
EXEC('UPDATE [dbo].[transactionPF] SET [concept] = LTRIM(RTRIM([description])), [description] = '''' WHERE LEN(LTRIM(RTRIM([description]))) BETWEEN 1 AND 100');

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
