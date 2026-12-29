import { BadRequestException, ConflictException, ForbiddenException, Inject, Injectable } from '@nestjs/common'
import { InjectDataSource } from '@nestjs/typeorm'
import type { DataSource } from 'typeorm'
import { amountDue, type Plan, type Membership } from '../../shared/services.js'
import { ReaderAccess } from '../users/reader-access.service.js'
import { SettingsService } from '../settings/settings.service.js'
import { AuditEventRepository } from '../audit-logs/infrastructure/persistence/relational/repositories/audit-event.repository.js'
import { fields } from '../utils/dto/fields.js'
import { invalid } from '../users/domain/credentials.js'
import { plan } from './dto/plan.dto.js'
import { ServicePlanEntity } from './infrastructure/persistence/relational/entities/service-plan.entity.js'

@Injectable()
export class BillingService {
  constructor(@InjectDataSource() private readonly db: DataSource, @Inject(ReaderAccess) private readonly access: ReaderAccess,
    @Inject(SettingsService) private readonly settings: SettingsService) {}

  async membership(header: string): Promise<Membership> {
    const tx = this.db.manager
    const { parent } = await this.access.current(tx, header, true)
    const [current] = await tx.query('SELECT plan_id,expires_at,renew FROM subscriptions WHERE owner_id=$1 AND expires_at>now()', [parent])
    const plans = (await this.settings.read()).billing ? await tx.find(ServicePlanEntity, { where: {active:true}, order: { price:'ASC' } }) : []
    const history = await tx.query(`SELECT id,plan_id,amount,created_at,expires_at,simulated FROM payments
      WHERE owner_id=$1 ORDER BY created_at DESC LIMIT 100`, [parent])
    return { current, plans, history }
  }

  async simulate(header: string, input: unknown) {
    if (process.env.NODE_ENV === 'production' && process.env.SAMI_LOCAL_DEMO !== 'true') throw new ForbiddenException()
    fields(input, ['id','plan','amount','coupon','confirm'])
    const { id, plan: key, amount, coupon, confirm } = input
    if (typeof id !== 'string' || !/^[a-f\d]{8}(-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(id) ||
      typeof key !== 'string' || typeof coupon !== 'string' || confirm !== true) return invalid()
    await this.db.transaction(async tx => {
      const parent = await this.access.lockParent(tx,header)
      await this.settings.require('billing',tx)
      const [prior] = await tx.query('SELECT * FROM payments WHERE id=$1',[id])
      if (prior) {
        if (prior.owner_id !== parent || prior.amount !== amount || prior.plan_id !== key || prior.coupon !== coupon) throw new ConflictException()
        return
      }
      const p = await tx.findOne(ServicePlanEntity,{where:{id:key,active:true},lock:{mode:'pessimistic_read'}})
      if (!p || (coupon && p.coupon !== coupon) || amount !== amountDue(p,coupon)) throw new BadRequestException('Gói hoặc ưu đãi đã đổi. Hãy kiểm tra lại.')
      const [sub] = await tx.query(`INSERT INTO subscriptions(owner_id,plan_id,expires_at,renew)
        VALUES ($1,$2,now()+$3*interval '1 day',true)
        ON CONFLICT(owner_id) DO UPDATE SET plan_id=$2,expires_at=greatest(subscriptions.expires_at,now())+$3*interval '1 day',renew=true
        RETURNING expires_at`,[parent,key,p.days])
      await tx.query('INSERT INTO payments(id,owner_id,plan_id,amount,coupon,expires_at) VALUES ($1,$2,$3,$4,$5,$6)',
        [id,parent,key,amount,coupon,sub.expires_at])
      await AuditEventRepository.record(tx,parent,'simulate',id)
    })
    return this.membership(header)
  }

  async cancel(header: string) {
    await this.db.transaction(async tx => {
      const parent = await this.access.lockParent(tx,header)
      await tx.query('UPDATE subscriptions SET renew=false WHERE owner_id=$1',[parent])
      await AuditEventRepository.record(tx,parent,'cancel-renewal',parent)
    })
    return this.membership(header)
  }

  async overview() {
    const plans: Plan[] = await this.db.manager.find(ServicePlanEntity,{ order: { price:'ASC' } })
    const history = await this.db.query('SELECT id,plan_id,amount,created_at,expires_at,simulated FROM payments ORDER BY created_at DESC LIMIT 100')
    const [stats] = await this.db.query(`SELECT coalesce(sum(amount) FILTER (WHERE NOT simulated),0)::int AS revenue,
      count(DISTINCT owner_id) FILTER (WHERE NOT simulated)::int AS paid,
      count(*) FILTER (WHERE simulated)::int AS simulations FROM payments`)
    return {plans,history,stats}
  }

  async update(actor: string, input: unknown) {
    const row = plan(input)
    await this.db.transaction(async tx => {
      await tx.upsert(ServicePlanEntity, row, ['id'])
      await AuditEventRepository.record(tx,actor,'plan',row.id)
    })
    return this.overview()
  }
}
