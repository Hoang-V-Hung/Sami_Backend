import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { AuthModule } from '../auth/auth.module.js'
import { RoleEntity } from './infrastructure/persistence/relational/entities/role.entity.js'
import { RolesController } from './roles.controller.js'
import { RolesService } from './roles.service.js'

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([RoleEntity])],
  controllers: [RolesController],
  providers: [RolesService],
})
export class RolesModule {}
