import { SettingsModule } from '../settings/settings.module.js'
import { AuthModule } from '../auth/auth.module.js'
import { AdminUsersController } from './admin-users.controller.js'
import { AdminUsersService } from './admin-users.service.js'
import { Module } from '@nestjs/common'
import { ProjectsModule } from '../projects/projects.module.js'
import { UserPersistenceModule } from './infrastructure/persistence/relational/relational-persistence.module.js'
import { ProfilesController } from './profiles.controller.js'
import { Profiles } from './profiles.service.js'
import { FamilyController } from './family.controller.js'
import { FamilyService } from './family.service.js'
import { Accounts } from './accounts.service.js'

@Module({
  imports: [SettingsModule, AuthModule, ProjectsModule, UserPersistenceModule],
  controllers: [AdminUsersController, FamilyController, ProfilesController],
  providers: [AdminUsersService, FamilyService, Accounts, Profiles],
})
export class UsersModule {}
