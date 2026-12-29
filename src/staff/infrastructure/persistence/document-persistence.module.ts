import { Module } from '@nestjs/common'
import { DatabaseModule } from '../../../database/database.module.js'
import { StaffRepository } from './staff.repository.js'

@Module({ imports: [DatabaseModule], providers: [StaffRepository], exports: [StaffRepository] })
export class StaffDocumentPersistenceModule {}
