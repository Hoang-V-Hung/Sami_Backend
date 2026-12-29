import { AuthModule } from '../auth/auth.module.js'
import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { TopicEntity } from './infrastructure/persistence/relational/entities/topic.entity.js'
import { TopicsController } from './topics.controller.js'
import { TopicsService } from './topics.service.js'

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([TopicEntity])],
  controllers: [TopicsController],
  providers: [TopicsService],
})
export class TopicsModule {}
