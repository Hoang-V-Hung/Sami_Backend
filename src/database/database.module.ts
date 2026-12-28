import { FamilyStore } from '../game/family/store.js'
import { Module } from '@nestjs/common'
import { JsonStore } from './json-store.service.js'

@Module({ providers: [JsonStore, FamilyStore], exports: [JsonStore, FamilyStore] })
export class DatabaseModule {}
