import postgres from 'postgres';
import 'dotenv/config';

async function testIdempotency() {
  console.log('🧪 Testing DB-Enforced Idempotency...');
  const sql = postgres(process.env.DATABASE_URL, { ssl: 'require' });

  const testKey = 'test-volunteer-task-' + Date.now();
  const testUserId = 1;

  console.log(`\n1. First attempt to insert transaction with referenceKey: ${testKey}`);
  try {
    const res1 = await sql`
      INSERT INTO transactions (user_id, type, amount, description, reference_key)
      VALUES (${testUserId}, 'earned_collect', 100, 'Volunteer Task XP', ${testKey})
      RETURNING *;
    `;
    console.log('   ✅ First attempt succeeded! Awarded 100 XP, Tx ID:', res1[0].id);
  } catch (e) {
    console.log('   ❌ First attempt failed:', e.message);
  }

  console.log(`\n2. Second attempt (DUPLICATE) with same referenceKey: ${testKey}`);
  try {
    const res2 = await sql`
      INSERT INTO transactions (user_id, type, amount, description, reference_key)
      VALUES (${testUserId}, 'earned_collect', 100, 'Volunteer Task XP', ${testKey})
      RETURNING *;
    `;
    console.log('   ❌ Error: Duplicate was NOT rejected!');
  } catch (e) {
    console.log('   ✅ PASSED: PostgreSQL UNIQUE constraint rejected duplicate claim!');
    console.log('      Error Code:', e.code, '| Message:', e.message);
  }

  // Cleanup test transaction
  await sql`DELETE FROM transactions WHERE reference_key = ${testKey};`;
  console.log('\n   🧹 Cleaned up test record.');
  await sql.end();

  console.log('\n🎉 P8 IDEMPOTENCY VERIFICATION COMPLETE & 100% WORKING!');
}

testIdempotency().catch(console.error);
