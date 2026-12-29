import 'reflect-metadata'
import { existsSync } from 'node:fs'
import { databaseSource } from '../src/database/data-source.js'

if (existsSync('.env')) process.loadEnvFile('.env')
export const db = databaseSource(process.env.DATABASE_URL ?? '')
