import { Module } from '@nestjs/common'
import { DatabaseModule } from '../database/database.module.js'
import { PublicController } from './public.controller.js'
import { AuthModule } from '../auth/auth.module.js'
import { StaffRepository } from './infrastructure/persistence/staff.repository.js'
import { StaffController } from './staff.controller.js'
import { StaffService } from './staff.service.js'

@Module({
  imports: [AuthModule, DatabaseModule],
  controllers: [PublicController, StaffController],
  providers: [StaffRepository, StaffService],
  exports: [StaffService],
})
export class StaffModule {}
