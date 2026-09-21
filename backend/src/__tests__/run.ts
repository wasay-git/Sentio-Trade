import { runEvaluatorTests } from './confluenceEvaluator.test.js';
import { runTierEnforceTests } from './tierEnforce.test.js';
import { runCopilotTests } from './copilot.test.js';
import { runJournalTests } from './journal.test.js';
import { runJournalNotesTests } from './journalNotes.test.js';
import { runTechnicalAnalysisTests } from './technicalAnalysis.test.js';

async function runAll() {
  console.log('🧪 ==================================================');
  console.log('🧪          SENTIO TRADE — BACKEND UNIT TESTS        ');
  console.log('🧪 ==================================================');

  try {
    await runEvaluatorTests();
    await runTierEnforceTests();
    await runTechnicalAnalysisTests();
    await runCopilotTests();
    await runJournalTests();
    await runJournalNotesTests();
    console.log('\n🎉 ALL TESTS PASSED SUCCESSFULLY! 🎉\n');
    process.exit(0);
  } catch (err: any) {
    console.error('\n🔴 TEST SUITE FAILURE:', err.message);
    process.exit(1);
  }
}

runAll();
