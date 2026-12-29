import { Controller, Get } from '@nestjs/common'
import { InjectDataSource } from '@nestjs/typeorm'
import type { DataSource } from 'typeorm'

@Controller('health')
export class HealthController {
  constructor(@InjectDataSource() private readonly db: DataSource) {}

  @Get()
  async check() {
    if (this.db.isInitialized) await this.db.query('SELECT 1')
    return {service:'SAMI',status:'ok',database:this.db.isInitialized ? 'postgresql' : 'fixture'}
  }
}
