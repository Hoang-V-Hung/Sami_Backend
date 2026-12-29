import type { MigrationInterface, QueryRunner } from 'typeorm'

export class CreateServicePlans1790000001019 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.query(`
      CREATE TABLE service_plans (
        id text PRIMARY KEY,
        name text NOT NULL,
        price int NOT NULL CHECK(price>=0),
        days int NOT NULL CHECK(days>0),
        benefits text NOT NULL,
        active boolean NOT NULL DEFAULT true,
        coupon text NOT NULL DEFAULT '',
        discount int NOT NULL DEFAULT 0 CHECK(discount BETWEEN 0 AND 100)
      );
      INSERT INTO service_plans VALUES
        ('month','Gia đình',49000,30,'Mở toàn bộ kho truyện cho các hồ sơ con',true,'SAMI20',20),
        ('year','Gia đình cả năm',449000,365,'Đồng hành trọn năm và mở toàn bộ kho truyện',true,'',0);
    `)
  }

  async down(q: QueryRunner) {
    await q.query('DROP TABLE service_plans')
  }
}
