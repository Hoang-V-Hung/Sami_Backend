import { Module } from '@nestjs/common'
import { AuthModule } from '../auth/auth.module.js'
import { ProjectsModule } from '../projects/projects.module.js'
import { EmployeesModule } from '../employees/employees.module.js'
import { ContentReportsModule } from '../content-reports/content-reports.module.js'
import { UserPersistenceModule } from '../users/infrastructure/persistence/relational/relational-persistence.module.js'
import { StaffController } from './staff.controller.js'
import { Operations } from './operations/operations.service.js'
import { OperationsController } from './operations/operations.controller.js'

@Module({
  imports: [AuthModule, ProjectsModule, EmployeesModule, ContentReportsModule, UserPersistenceModule],
  controllers: [StaffController, OperationsController],
  providers: [Operations],
})
export class StaffModule {}
