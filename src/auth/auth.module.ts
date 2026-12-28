import { Module } from '@nestjs/common'
import { AuthController } from './auth.controller.js'
import { AuthService } from './auth.service.js'
import { StaffLoginGuard } from './guards/staff-login.guard.js'
import { StaffGuard } from './guards/staff.guard.js'

@Module({
  controllers: [AuthController],
  providers: [AuthService, StaffGuard, StaffLoginGuard],
  exports: [AuthService, StaffGuard],
})
export class AuthModule {}
