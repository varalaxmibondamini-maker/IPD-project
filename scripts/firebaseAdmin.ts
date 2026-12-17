import { initializeApp, cert, type ServiceAccount } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

/** Shared admin connection for seed/reset scripts. Reads credentials from env only. */
export function connect() {
  const raw = process.env.ADMIN_SERVICE_ACCOUNT_JSON || process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '';
  if (!raw) throw new Error('Set ADMIN_SERVICE_ACCOUNT_JSON to the service-account JSON (or path) before running this script.');
  let serviceAccount: ServiceAccount;
  try {
    serviceAccount = JSON.parse(raw) as ServiceAccount;
  } catch {
    throw new Error('ADMIN_SERVICE_ACCOUNT_JSON must be a JSON object with project_id, client_email and private_key.');
  }
  const app = initializeApp({ credential: cert(serviceAccount) });
  const db = getFirestore(app);
  return { app, db };
}

export const COLLECTIONS = ['users', 'actions', 'campusStats', 'rides', 'redemptions', 'photoClaims'] as const;
