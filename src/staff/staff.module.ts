import { Operations } from './operations/operations.service.js'
import { OperationsController } from './operations/operations.controller.js'
import { Module } from '@nestjs/common'
import { DatabaseModule } from '../database/database.module.js'
import { PublicController } from './public.controller.js'
import { AuthModule } from '../auth/auth.module.js'
import { StaffRepository } from './infrastructure/persistence/staff.repository.js'
import { StaffController } from './staff.controller.js'
import { StaffService } from './staff.service.js'

@Module({
  imports: [AuthModule, DatabaseModule],
  controllers: [PublicController, StaffController, OperationsController],
  providers: [StaffRepository, StaffService, Operations],
  exports: [StaffService],
})
export class StaffModule {}
