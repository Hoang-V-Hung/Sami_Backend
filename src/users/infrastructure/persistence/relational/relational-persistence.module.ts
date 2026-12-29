import { ReaderAccess } from '../../../reader-access.service.js'
import { ReaderAccountRepository } from './repositories/reader-account.repository.js'
import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { FamilyStore } from '../family.store.js'
import { ReaderAccountEntity } from './entities/reader-account.entity.js'
import { PrivateFields } from './mappers/private-fields.js'
import { HouseholdRepository } from './repositories/household.repository.js'

@Module({
  imports: [TypeOrmModule.forFeature([ReaderAccountEntity])],
  providers: [
    ReaderAccess, FamilyStore, HouseholdRepository, ReaderAccountRepository,
    { provide: PrivateFields, useFactory: () => new PrivateFields(Buffer.from(process.env.FAMILY_DATA_KEY?.trim() ?? '', 'hex')) },
  ],
  exports: [ReaderAccess, FamilyStore, ReaderAccountRepository, PrivateFields],
})
export class UserPersistenceModule {}
