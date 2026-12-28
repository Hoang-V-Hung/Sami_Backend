import { Module } from '@nestjs/common'
import { JsonStore } from './json-store.service.js'

@Module({ providers: [JsonStore], exports: [JsonStore] })
export class DatabaseModule {}
