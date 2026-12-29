import type { INestApplication } from '@nestjs/common'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'

export function mountOpenApi(app: INestApplication) {
  const config = new DocumentBuilder().setTitle('SAMI · REST API').setVersion('1.0')
    .setDescription('Dùng token của đúng cổng đăng nhập. Quyền hạn được kiểm tra tại máy chủ.')
    .addBearerAuth().build()
  const doc = SwaggerModule.createDocument(app, config)
  for (const [path, item] of Object.entries(doc.paths)) {
    const secure = /^\/api\/(?:staff|family|studio)(?:\/|$)/.test(path) &&
      !['/api/staff/login', '/api/family/register', '/api/family/recover'].includes(path)
    for (const method of ['get','put','post','patch','delete'] as const) {
      const op = item[method]
      if (!op) continue
      if (secure) op.security = [{ bearer: [] }]
    }
  }
  SwaggerModule.setup('api/docs', app, doc, { jsonDocumentUrl: 'api/openapi.json' })
}
