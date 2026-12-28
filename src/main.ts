import 'reflect-metadata'
import { createApplication } from './app.js'
import { SETTINGS, type Settings } from './config/settings.js'

const app = await createApplication()
const { host, port } = app.get<Settings>(SETTINGS)
app.enableShutdownHooks()
await app.listen(port, host)
