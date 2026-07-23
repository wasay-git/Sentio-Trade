import { runEvaluatorTests } from './confluenceEvaluator.test.js';
import { runClusteringTests } from './clusteringSimilarity.test.js';

async function runAll() {
  console.log('🧪 ==================================================');
  console.log('🧪          SENTIO TRADE — BACKEND UNIT TESTS        ');
  console.log('🧪 ==================================================');

  try {
    await runEvaluatorTests();
    await runClusteringTests();
    console.log('\n🎉 ALL TESTS PASSED SUCCESSFULLY! 🎉\n');
    process.exit(0);
  } catch (err: any) {
    console.error('\n🔴 TEST SUITE FAILURE:', err.message);
    process.exit(1);
  }
}

runAll();
