import { TypeOrmModule } from '@nestjs/typeorm'
import { StudioDraftEntity } from './infrastructure/persistence/relational/entities/studio-draft.entity.js'
import { StudioDraftRepository } from './infrastructure/persistence/relational/repositories/studio-draft.repository.js'
import { Module } from '@nestjs/common'
import { AuthModule } from '../auth/auth.module.js'
import { DatabaseModule } from '../database/database.module.js'
import { StudioController } from './studio.controller.js'
import { StudioService } from './studio.service.js'

@Module({
  imports: [AuthModule, DatabaseModule, TypeOrmModule.forFeature([StudioDraftEntity])],
  controllers: [StudioController],
  providers: [StudioService, StudioDraftRepository],
  exports: [StudioService],
})
export class StudioModule {}
