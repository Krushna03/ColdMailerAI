import '../loadEnv.js';
import connectDB from '../database/db.js';
import { recoverStaleImportJobs, drainImportJobQueue } from '../services/importJob.service.js';
import { processDueEnrollmentsService } from '../services/sequenceExecution.service.js';
import { recoverStaleSendJobs, drainSendJobQueue } from '../services/sendJob.service.js';
import { syncAllActiveMailboxesService } from '../services/mailboxInboundSync.service.js';
import { renewExpiringPushSubscriptions } from '../services/mailboxPush.service.js';

const POLL_INTERVAL_MS = 5000;
const INBOUND_SYNC_INTERVAL_MS = 30000;
const PUSH_RENEWAL_INTERVAL_MS = 6 * 60 * 60 * 1000;

let isRunning = true;

const startWorkerLoop = async () => {
  console.log('[Worker] Connecting to database...');
  await connectDB();
  console.log('[Worker] Connected successfully.');

  // Check for stale jobs from any previous abrupt shutdowns
  try {
    const recoveredImports = await recoverStaleImportJobs();
    if (recoveredImports > 0) {
      console.log(`[Import Worker] Recovered ${recoveredImports} stale import job(s).`);
    }
  } catch (err) {
    console.error('[Import Worker] Stale job recovery failed:', err);
  }

  try {
    const recoveredSends = await recoverStaleSendJobs();
    if (recoveredSends > 0) {
      console.log(`[Sending Worker] Recovered ${recoveredSends} stale send job(s).`);
    }
  } catch (err) {
    console.error('[Sending Worker] Stale send job recovery failed:', err);
  }

  console.log(`[Worker] Listening for pending import jobs, sequence enrollments, email send jobs (poll every ${POLL_INTERVAL_MS / 1000}s) & inbound reply sync (every ${INBOUND_SYNC_INTERVAL_MS / 1000}s)...`);

  let lastInboundSyncAt = 0;
  let lastPushRenewalAt = 0;

  while (isRunning) {
    try {
      await drainImportJobQueue();
    } catch (loopErr) {
      console.error('[Import Worker] Error in queue drain cycle:', loopErr);
    }

    try {
      await processDueEnrollmentsService(25);
    } catch (seqErr) {
      console.error('[Sequence Worker] Error processing due enrollments:', seqErr);
    }

    try {
      await drainSendJobQueue(25);
    } catch (sendErr) {
      console.error('[Sending Worker] Error in send queue drain cycle:', sendErr);
    }

    if (Date.now() - lastInboundSyncAt >= INBOUND_SYNC_INTERVAL_MS) {
      lastInboundSyncAt = Date.now();
      try {
        await syncAllActiveMailboxesService();
      } catch (syncErr) {
        console.error('[Inbound Sync Worker] Error syncing active mailboxes:', syncErr);
      }
    }

    if (Date.now() - lastPushRenewalAt >= PUSH_RENEWAL_INTERVAL_MS) {
      lastPushRenewalAt = Date.now();
      try {
        await renewExpiringPushSubscriptions();
      } catch (renewErr) {
        console.error('[Push Renewal Worker] Error renewing subscriptions:', renewErr);
      }
    }

    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }
};

const handleShutdown = async (signal: string) => {
  console.log(`\n[Import Worker] Received ${signal}. Shutting down gracefully...`);
  isRunning = false;
  process.exit(0);
};

process.on('SIGINT', () => handleShutdown('SIGINT'));
process.on('SIGTERM', () => handleShutdown('SIGTERM'));

startWorkerLoop().catch((err) => {
  console.error('[Import Worker] Fatal error:', err);
  process.exit(1);
});
