import { DataSource } from 'typeorm'
import { databaseOptions } from './config/database.config.js'

export function databaseSource(url: string) {
  return new DataSource(databaseOptions(url))
}
