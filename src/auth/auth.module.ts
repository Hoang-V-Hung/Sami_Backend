import { UserPersistenceModule } from '../users/infrastructure/persistence/relational/relational-persistence.module.js'
import { EmployeePersistenceModule } from '../employees/infrastructure/persistence/relational/relational-persistence.module.js'
import { RelationalSessionPersistenceModule } from '../session/infrastructure/persistence/relational/relational-persistence.module.js'
import { Module } from '@nestjs/common'
import { AuthController } from './auth.controller.js'
import { AuthService } from './auth.service.js'
import { StaffLoginGuard } from './guards/staff-login.guard.js'
import { StaffGuard } from './guards/staff.guard.js'

@Module({
  imports: [UserPersistenceModule, EmployeePersistenceModule, RelationalSessionPersistenceModule],
  controllers: [AuthController],
  providers: [AuthService, StaffGuard, StaffLoginGuard],
  exports: [AuthService, StaffGuard],
})
export class AuthModule {}
