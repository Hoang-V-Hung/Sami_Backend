import { Entity, PrimaryColumn, Column } from 'typeorm'

@Entity({ name: 'runtime_settings' })
export class RuntimeSettingEntity {
  @PrimaryColumn('text') id!: string
  @Column('jsonb') value!: Record<string, unknown>
  @Column('timestamptz') updated_at!: Date
}
