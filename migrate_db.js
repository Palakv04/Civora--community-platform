import postgres from 'postgres';
import 'dotenv/config';

async function migrate() {
  console.log('Connecting to Neon PostgreSQL...');
  const sql = postgres(process.env.DATABASE_URL, { ssl: 'require' });

  console.log('1. Adding reference_key column to transactions if not exists...');
  await sql`ALTER TABLE "transactions" ADD COLUMN IF NOT EXISTS "reference_key" VARCHAR(255);`;

  console.log('2. Adding unique constraint on transactions.reference_key...');
  try {
    await sql`ALTER TABLE "transactions" ADD CONSTRAINT "transactions_reference_key_unique" UNIQUE ("reference_key");`;
    console.log('   ✅ transactions_reference_key_unique added');
  } catch (e) {
    console.log('   ℹ️', e.message);
  }

  console.log('3. Adding unique constraint on reports.complaint_id...');
  try {
    await sql`ALTER TABLE "reports" ADD CONSTRAINT "reports_complaint_id_unique" UNIQUE ("complaint_id");`;
    console.log('   ✅ reports_complaint_id_unique added');
  } catch (e) {
    console.log('   ℹ️', e.message);
  }

  console.log('4. Adding Indexes...');
  await sql`CREATE INDEX IF NOT EXISTS "reports_status_idx" ON "reports" ("status");`;
  await sql`CREATE INDEX IF NOT EXISTS "reports_user_id_idx" ON "reports" ("user_id");`;
  await sql`CREATE INDEX IF NOT EXISTS "reports_created_at_idx" ON "reports" ("created_at");`;
  await sql`CREATE INDEX IF NOT EXISTS "reports_severity_idx" ON "reports" ("severity");`;
  await sql`CREATE INDEX IF NOT EXISTS "transactions_user_id_idx" ON "transactions" ("user_id");`;
  await sql`CREATE INDEX IF NOT EXISTS "transactions_reference_key_idx" ON "transactions" ("reference_key");`;
  console.log('   ✅ All 6 indexes created / verified');

  console.log('\n5. Verifying DB state & integrity...');
  const userCount = await sql`SELECT count(*) FROM users;`;
  const reportCount = await sql`SELECT count(*) FROM reports;`;
  const txnCount = await sql`SELECT count(*) FROM transactions;`;
  console.log(`   Users in DB:        ${userCount[0].count}`);
  console.log(`   Reports in DB:      ${reportCount[0].count}`);
  console.log(`   Transactions in DB: ${txnCount[0].count}`);

  await sql.end();
  console.log('\n🎉 P8, P9, P10 DATABASE UPGRADES APPLIED SUCCESSFULLY!');
}

migrate().catch(console.error);
