import { Entity, PrimaryColumn, Column } from 'typeorm'

@Entity({ name: 'roles' })
export class RoleEntity {
  @PrimaryColumn('text') code!: string
  @Column('text',{array:true}) blocked!: string[]
  @Column('text') title!: string
  @Column('text') portal!: 'family' | 'staff'
}
