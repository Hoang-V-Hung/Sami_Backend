import { StoryCompletionEntity } from '../game/infrastructure/persistence/relational/entities/story-completion.entity.js'
import { StorySurveyEntity } from '../surveys/infrastructure/persistence/relational/entities/story-survey.entity.js'
import { LearningAttemptEntity } from '../game/infrastructure/persistence/relational/entities/learning-attempt.entity.js'
import { FamilyActivityEntity } from '../companion/infrastructure/persistence/relational/entities/family-activity.entity.js'
import { VoiceClipEntity } from '../speech/infrastructure/persistence/relational/entities/voice-clip.entity.js'
import { ServicePlanEntity } from '../billing/infrastructure/persistence/relational/entities/service-plan.entity.js'
import { SubscriptionEntity } from '../billing/infrastructure/persistence/relational/entities/subscription.entity.js'
import { PaymentEntity } from '../billing/infrastructure/persistence/relational/entities/payment.entity.js'
import { RuntimeSettingEntity } from '../settings/infrastructure/persistence/relational/entities/runtime-setting.entity.js'
import { OrganizationEntity } from '../schools/infrastructure/persistence/relational/entities/organization.entity.js'
import { ClassroomEntity } from '../schools/infrastructure/persistence/relational/entities/classroom.entity.js'
import { EnrollmentEntity } from '../schools/infrastructure/persistence/relational/entities/enrollment.entity.js'
import { AssignmentEntity } from '../schools/infrastructure/persistence/relational/entities/assignment.entity.js'
import { ReaderAccountEntity } from '../users/infrastructure/persistence/relational/entities/reader-account.entity.js'
import { ReaderSessionEntity } from '../session/infrastructure/persistence/relational/entities/reader-session.entity.js'
import { StaffSessionEntity } from '../session/infrastructure/persistence/relational/entities/staff-session.entity.js'
import { StaffAccountEntity } from '../employees/infrastructure/persistence/relational/entities/staff-account.entity.js'
import { FamilyTicketEntity } from '../support/infrastructure/persistence/relational/entities/family-ticket.entity.js'
import { AuditEventEntity } from '../audit-logs/infrastructure/persistence/relational/entities/audit-event.entity.js'
import { ProjectEntity } from '../projects/infrastructure/persistence/relational/entities/project.entity.js'
import { ProjectVersionEntity } from '../projects/infrastructure/persistence/relational/entities/project-version.entity.js'
import { ContentReportEntity } from '../content-reports/infrastructure/persistence/relational/entities/content-report.entity.js'
import { StudioDraftEntity } from '../studio/infrastructure/persistence/relational/entities/studio-draft.entity.js'
import { RoleEntity } from '../roles/infrastructure/persistence/relational/entities/role.entity.js'
import { TopicEntity } from '../topics/infrastructure/persistence/relational/entities/topic.entity.js'

export const entities = [
  ReaderAccountEntity,
  ReaderSessionEntity,
  StaffSessionEntity,
  StaffAccountEntity,
  FamilyTicketEntity,
  AuditEventEntity,
  ProjectEntity,
  ProjectVersionEntity,
  ContentReportEntity,
  StudioDraftEntity,
  RoleEntity,
  TopicEntity,
  LearningAttemptEntity,
  StoryCompletionEntity,
  StorySurveyEntity,
  FamilyActivityEntity,
  VoiceClipEntity,
  ServicePlanEntity,
  SubscriptionEntity,
  PaymentEntity,
  RuntimeSettingEntity,
  OrganizationEntity,
  ClassroomEntity,
  EnrollmentEntity,
  AssignmentEntity,
]
