import { Module } from '@nestjs/common'
import { AuthModule } from '../auth/auth.module.js'
import { UserPersistenceModule } from '../users/infrastructure/persistence/relational/relational-persistence.module.js'
import { SurveyRepository } from './infrastructure/persistence/relational/repositories/survey.repository.js'
import { CompletionsController, SurveysController } from './surveys.controller.js'
import { SurveysService } from './surveys.service.js'

@Module({
  imports: [AuthModule, UserPersistenceModule],
  controllers: [CompletionsController, SurveysController],
  providers: [SurveyRepository, SurveysService],
})
export class SurveysModule {}
