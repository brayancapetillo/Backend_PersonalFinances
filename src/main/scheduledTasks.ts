/**
 * @file scheduledTasks.ts
 * @description What the server does on its own, in order.
 * @module Main
 */

// -Use case's imports
import { ChargeDuePlansUseCase } from '@application/use-cases/installmentPlan/chargeDuePlansUseCase'
import { SendNoticesUseCase } from '@application/use-cases/push/sendNoticesUseCase'
import { RunDueJobsUseCase } from '@application/use-cases/scheduledJob/runDueJobsUseCase'

// -Infrastructure's imports
import prisma from '@infrastructure/database/prisma/prismaClient'
import { BudgetPrismaRepository } from '@infrastructure/repositories/prisma/budget/budgetPrismaRepository'
import { InstallmentPlanPrismaRepository } from '@infrastructure/repositories/prisma/installmentPlan/installmentPlanPrismaRepository'
import { PushPrismaRepository } from '@infrastructure/repositories/prisma/push/pushPrismaRepository'
import { SyncedOperationPrismaRepository } from '@infrastructure/repositories/prisma/syncedOperation/syncedOperationPrismaRepository'
import { ScheduledJobPrismaRepository } from '@infrastructure/repositories/prisma/scheduledJob/scheduledJobPrismaRepository'
import { TransactionPFPrismaRepository } from '@infrastructure/repositories/prisma/transactionPF/transactionPFPrismaRepository'
import { UserPFPrismaRepository } from '@infrastructure/repositories/prisma/userPF/userPFPrismaRepository'
import { PushService } from '@infrastructure/services/push/push.service'
import { scheduledTask } from '@infrastructure/services/scheduler/scheduler.service'

// -Utility's import
import { addDays } from '@shared/utils/schedule/schedule'

/** Days a device has to send again a change it got no answer for. */
const OPERATION_DAYS: number = 90

const scheduledJobRepository = new ScheduledJobPrismaRepository(prisma)
const syncedOperationRepository = new SyncedOperationPrismaRepository(prisma)

const runDueJobs = new RunDueJobsUseCase(scheduledJobRepository)
const chargeDuePlans = new ChargeDuePlansUseCase(new InstallmentPlanPrismaRepository(prisma))
const sendNotices = new SendNoticesUseCase(
  new PushPrismaRepository(prisma),
  new UserPFPrismaRepository(prisma),
  new BudgetPrismaRepository(prisma),
  new TransactionPFPrismaRepository(prisma),
  scheduledJobRepository,
  new PushService()
)

/** The notices go after the other two: they tell what those have just registered. */
export const SCHEDULED_TASKS: scheduledTask[] = [
  { name: 'Scheduled movements registered', run: async () => await runDueJobs.execute() },
  { name: 'Installments charged', run: async () => await chargeDuePlans.execute() },
  { name: 'Notices sent', run: async () => await sendNotices.execute() },
  { name: 'Old synced operations forgotten', run: async () => await syncedOperationRepository.forgetBefore(addDays(new Date(), -OPERATION_DAYS)) }
]
