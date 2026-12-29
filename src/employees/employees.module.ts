import { Module } from '@nestjs/common'
import { AuthModule } from '../auth/auth.module.js'
import { UserPersistenceModule } from '../users/infrastructure/persistence/relational/relational-persistence.module.js'
import { EmployeesService } from './employees.service.js'
import { EmployeesController } from './employees.controller.js'
import { EmployeePersistenceModule } from './infrastructure/persistence/relational/relational-persistence.module.js'

@Module({
  imports: [AuthModule, UserPersistenceModule, EmployeePersistenceModule],
  providers: [EmployeesService],
  controllers: [EmployeesController],
  exports: [EmployeesService],
})
export class EmployeesModule {}
