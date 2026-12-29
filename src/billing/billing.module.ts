import { Module } from '@nestjs/common'
import { AuthModule } from '../auth/auth.module.js'
import { UserPersistenceModule } from '../users/infrastructure/persistence/relational/relational-persistence.module.js'
import { SettingsModule } from '../settings/settings.module.js'
import { MembershipController, PlansController } from './billing.controller.js'
import { BillingService } from './billing.service.js'

@Module({
  imports: [AuthModule, SettingsModule, UserPersistenceModule],
  controllers: [MembershipController, PlansController], providers: [BillingService],
})
export class BillingModule {}
