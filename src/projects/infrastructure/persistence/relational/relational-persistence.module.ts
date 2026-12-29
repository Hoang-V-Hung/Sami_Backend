import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { SETTINGS, type Settings } from '../../../../config/settings.js'
import { StaffDocumentPersistenceModule } from '../../../../staff/infrastructure/persistence/document-persistence.module.js'
import { ProjectRepository } from '../project.repository.js'
import { ProjectDocumentRepository } from '../document/project.repository.js'
import { ProjectEntity } from './entities/project.entity.js'
import { ProjectVersionEntity } from './entities/project-version.entity.js'
import { ProjectRelationalRepository } from './repositories/project.repository.js'

@Module({
  imports: [TypeOrmModule.forFeature([ProjectEntity, ProjectVersionEntity]), StaffDocumentPersistenceModule],
  providers: [ProjectDocumentRepository, ProjectRelationalRepository, {
    provide: ProjectRepository,
    inject: [SETTINGS, ProjectRelationalRepository, ProjectDocumentRepository],
    useFactory: (settings: Settings, postgres: ProjectRelationalRepository, files: ProjectDocumentRepository) =>
      settings.databaseUrl ? postgres : files,
  }],
  exports: [ProjectRepository],
})
export class ProjectPersistenceModule {}
