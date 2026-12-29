import { JsonExample } from '../utils/decorators/json-example.decorator.js'
import { Body, Controller, Get, Headers, HttpCode, Inject, Ip, Post, Put } from '@nestjs/common'
import type { Action } from '../../shared/family.js'
import { MaxBytes } from '../utils/decorators/max-bytes.decorator.js'
import { fields } from '../utils/dto/fields.js'
import { Accounts } from './accounts.service.js'
import { FamilyService } from './family.service.js'

@Controller()
export class FamilyController {
  constructor(@Inject(Accounts) private readonly accounts: Accounts,
    @Inject(FamilyService) private readonly service: FamilyService) {}

  @Post('login')
  @JsonExample({ identity: 'phuhuynh01', password: '' })
  @HttpCode(200)
  login(@Body() input: unknown, @Ip() ip: string) {
    return this.accounts.signIn(input, ip, 'login')
  }

  @Post('family/register')
  @JsonExample({ identity: 'phuhuynh01', name: 'Ba An', password: '', guardian: true })
  register(@Body() input: unknown, @Ip() ip: string) {
    return this.accounts.signIn(input, ip, 'register')
  }

  @Post('family/children')
  @JsonExample({ identity: 'hocsinh01', name: 'An', age: 11, guardian: true, password: '' })
  registerChild(@Headers('authorization') header: string,
    @Body() input: Omit<Extract<Action, { action: 'child' }>, 'action'>) {
    fields(input, ['identity', 'password', 'name', 'age', 'guardian'])
    return this.service.change(header, { ...input, action: 'child' })
  }

  @Post('family/recover')
  @JsonExample({ identity: 'phuhuynh01', recovery: '', password: '' })
  recover(@Body() input: unknown, @Ip() ip: string) {
    return this.accounts.signIn(input, ip, 'recover')
  }

  @Post('family/logout')
  logout(@Headers('authorization') header: string) {
    return this.accounts.logout(header)
  }

  @Get('family')
  load(@Headers('authorization') header: string) {
    return this.accounts.current(header)
  }

  @Put('family')
  @JsonExample({ action: 'notifications', enabled: true })
  @MaxBytes(54000)
  change(@Headers('authorization') header: string, @Body() input: Action) {
    return this.service.change(header, input)
  }
}
