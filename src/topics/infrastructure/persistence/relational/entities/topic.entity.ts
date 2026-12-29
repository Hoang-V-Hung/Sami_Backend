import { Entity, PrimaryColumn, Column } from 'typeorm'

@Entity({ name: 'topics' })
export class TopicEntity {
  @PrimaryColumn('text') code!: string
  @Column('text') title!: string
  @Column('boolean') visible!: boolean
}
