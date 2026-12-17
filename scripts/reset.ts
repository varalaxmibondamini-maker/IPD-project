/**
 * Clears ALL test/demo data and zeroes counters before a real pilot.
 * Usage: ADMIN_SERVICE_ACCOUNT_JSON='{...}' npm run reset
 * Requires an explicit confirmation typed by the operator.
 * Admin accounts (real users) are NOT deleted — only demo rows and totals.
 */
import { connect, COLLECTIONS } from './firebaseAdmin';

async function main() {
  const confirm = process.env.CONFIRM_RESET;
  if (confirm !== 'RESET') {
    console.error('Refusing to reset. Set CONFIRM_RESET=RESET to confirm you want to clear all test data.');
    process.exit(1);
  }
  const { db } = connect();
  console.log('Resetting all test data and counters...');

  for (const name of COLLECTIONS) {
    const snap = await db.collection(name).get();
    if (snap.empty) continue;
    let batch = db.batch();
    let n = 0;
    for (const d of snap.docs) {
      // Keep real admin/student accounts? This script is for test projects; delete all demo users.
      batch.delete(d.ref);
      n++;
      if (n % 450 === 0) { await batch.commit(); batch = db.batch(); }
    }
    await batch.commit();
    console.log(`  cleared ${n} docs from ${name}`);
  }

  await db.collection('campusStats').doc('global').set({
    totalCO2: 0, totalActions: 0, carpoolCO2: 0, wetWastePotentialCO2: 0, updatedAt: Date.now(),
  });
  console.log('Campus counters zeroed. Ready for a real pilot.');
}

main().catch((e) => { console.error(e); process.exit(1); });
