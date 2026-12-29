import { JsonExample } from '../utils/decorators/json-example.decorator.js'
import { Body, Controller, Delete, Get, Headers, HttpCode, Inject, Param, Patch, Put } from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { fields } from '../utils/dto/fields.js'
import { invalid } from './domain/credentials.js'
import { FamilyService } from './family.service.js'
import { Profiles } from './profiles.service.js'

@ApiTags('Family')
@ApiBearerAuth()
@Controller('family')
export class ProfilesController {
  constructor(@Inject(Profiles) private readonly profiles: Profiles,
    @Inject(FamilyService) private readonly service: FamilyService) {}

  @Patch('profile')
  @JsonExample({ name: 'Ba An', avatar: 1 })
  edit(@Headers('authorization') header: string, @Body() input: unknown) {
    return this.profiles.edit(header, input)
  }

  @Delete('profile')
  @HttpCode(202)
  requestDeletion(@Headers('authorization') header: string) {
    return this.service.change(header, { action: 'delete' })
  }

  @Get('children')
  all(@Headers('authorization') header: string) {
    return this.profiles.children(header)
  }

  @Get('children/:id')
  child(@Headers('authorization') header: string, @Param('id') id: string) {
    return this.profiles.child(header, id)
  }

  @Patch('children/:id')
  @JsonExample({ name: 'An', avatar: 1, age: 12 })
  update(@Headers('authorization') header: string, @Param('id') id: string, @Body() input: unknown) {
    return this.profiles.edit(header, input, id)
  }

  @Put('children/:id/consent')
  @JsonExample({ allow: false })
  consent(@Headers('authorization') header: string, @Param('id') child: string, @Body() input: unknown) {
    fields(input, ['allow'])
    if (typeof input.allow !== 'boolean') return invalid()
    return this.service.change(header, { action: 'consent', child, allow: input.allow })
  }

  @Put('children/:id/password')
  @JsonExample({ password: '' })
  reset(@Headers('authorization') header: string, @Param('id') child: string, @Body() input: unknown) {
    fields(input, ['password'])
    if (typeof input.password !== 'string') return invalid()
    return this.service.change(header, { action: 'access', child, password: input.password })
  }

  @Delete('children/:id')
  @HttpCode(202)
  remove(@Headers('authorization') header: string, @Param('id') child: string) {
    return this.service.change(header, { action: 'delete', child })
  }
}
