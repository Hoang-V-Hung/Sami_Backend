import { Module } from '@nestjs/common'
import { AuthModule } from '../auth/auth.module.js'
import { SettingsModule } from '../settings/settings.module.js'
import { UserPersistenceModule } from '../users/infrastructure/persistence/relational/relational-persistence.module.js'
import { SchoolsController, EnrollmentController } from './schools.controller.js'
import { SchoolsService } from './schools.service.js'
import { EnrollmentService } from './enrollment.service.js'

@Module({
  imports: [AuthModule,SettingsModule,UserPersistenceModule],
  controllers: [SchoolsController, EnrollmentController],
  providers: [SchoolsService, EnrollmentService],
})
export class SchoolsModule {}
