import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import type { NestExpressApplication } from '@nestjs/platform-express'
import type { Request, Response, NextFunction } from 'express'
import { AppModule } from './app.module.js'
import { ApiErrors } from './utils/filters/api-errors.filter.js'
import { RequestGuard } from './utils/guards/request.guard.js'
import { SETTINGS, type Settings } from './config/settings.js'

export async function createApplication(options: Partial<Settings> = {}, quiet = false) {
  const app = await NestFactory.create<NestExpressApplication>(AppModule.register(options), {
    rawBody: true,
    bodyParser: false,
    abortOnError: false,
    ...(quiet && { logger: false }),
  })
  const { frontendOrigin, adminOrigin } = app.get<Settings>(SETTINGS)
  const origins = [frontendOrigin, adminOrigin, 'http://127.0.0.1:3000', 'http://127.0.0.1:3001']
  app.setGlobalPrefix('api')
  app.disable('x-powered-by')
  app.enableCors({
    origin: origins,
    methods: ['GET', 'POST', 'PUT'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    next()
  })
  app.useGlobalFilters(new ApiErrors())
  app.useGlobalGuards(new RequestGuard(origins))
  app.useBodyParser('json', { limit: '2mb', strict: false })
  return app
}
let vercelApp: Promise<NestExpressApplication> | undefined

export default async function handler(
  req: Request,
  res: Response,
) {
  vercelApp ??= (async () => {
    const app = await createApplication()
    await app.init()
    return app
  })()

  const app = await vercelApp
  const expressApp = app.getHttpAdapter().getInstance()

  return expressApp(req, res)
}
