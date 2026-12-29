import { UserPersistenceModule } from '../users/infrastructure/persistence/relational/relational-persistence.module.js'
import { PublicationAccess } from './publication-access.service.js'
import { Module } from '@nestjs/common'
import { AuthModule } from '../auth/auth.module.js'
import { ProjectPersistenceModule } from './infrastructure/persistence/relational/relational-persistence.module.js'
import { ProjectsService } from './projects.service.js'
import { ProjectsController } from './projects.controller.js'
import { PublicController } from './public.controller.js'

@Module({
  imports: [UserPersistenceModule, AuthModule, ProjectPersistenceModule],
  controllers: [ProjectsController, PublicController],
  providers: [ProjectsService, PublicationAccess],
  exports: [ProjectsService],
})
export class ProjectsModule {}
