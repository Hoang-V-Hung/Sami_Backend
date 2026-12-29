import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { SessionRepository } from '../session.repository.js'
import { StaffSessionEntity } from './entities/staff-session.entity.js'
import { ReaderSessionEntity } from './entities/reader-session.entity.js'
import { StaffSessionRepository } from './repositories/staff-session.repository.js'

@Module({
  imports: [TypeOrmModule.forFeature([StaffSessionEntity, ReaderSessionEntity])],
  providers: [{ provide: SessionRepository, useClass: StaffSessionRepository }],
  exports: [SessionRepository],
})
export class RelationalSessionPersistenceModule {}
