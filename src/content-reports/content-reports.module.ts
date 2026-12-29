import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { AuthModule } from '../auth/auth.module.js'
import { StaffDocumentPersistenceModule } from '../staff/infrastructure/persistence/document-persistence.module.js'
import { ContentReportRepository } from './infrastructure/persistence/relational/repositories/content-report.repository.js'
import { ContentReportEntity } from './infrastructure/persistence/relational/entities/content-report.entity.js'
import { ContentReportsController } from './content-reports.controller.js'
import { ContentReportsService } from './content-reports.service.js'

@Module({
  imports: [TypeOrmModule.forFeature([ContentReportEntity]), AuthModule, StaffDocumentPersistenceModule],
  providers: [ContentReportsService, ContentReportRepository],
  controllers: [ContentReportsController],
  exports: [ContentReportsService],
})
export class ContentReportsModule {}
