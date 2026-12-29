import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { StaffAccountEntity } from './entities/staff-account.entity.js'
import { StaffAccountRepository } from './repositories/staff-account.repository.js'

@Module({
  imports: [TypeOrmModule.forFeature([StaffAccountEntity])],
  providers: [StaffAccountRepository],
  exports: [StaffAccountRepository],
})
export class EmployeePersistenceModule {}
