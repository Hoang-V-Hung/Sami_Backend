import { HealthController } from './health.controller.js'
import { InjectDataSource, TypeOrmModule } from '@nestjs/typeorm'
import type { DataSource } from 'typeorm'
import { Module, type OnModuleInit } from '@nestjs/common'
import { TypeOrmConfigService } from './typeorm-config.service.js'
import { JsonStore } from './json-store.service.js'

@Module({
  imports: [TypeOrmModule.forRootAsync({ useClass: TypeOrmConfigService })],
  controllers: [HealthController],
  providers: [JsonStore],
  exports: [JsonStore],
})
export class DatabaseModule implements OnModuleInit {
  constructor(@InjectDataSource() private readonly db: DataSource) {}

  async onModuleInit() {
    if (this.db.isInitialized && await this.db.showMigrations()) {
      throw Error('PostgreSQL cần nâng cấp. Chạy npm run migration:run trước khi mở API.')
    }
  }
}
