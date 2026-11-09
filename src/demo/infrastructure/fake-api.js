import { clone, executeCommand, validateFinanceData, FinanceError } from '../../finance/domain.js';
import { createFinanceSeed } from './seed.js';

export const FINANCE_STORAGE_KEY = 'creditor.finance.demo.v1';
const MAX_BYTES = 1500000;
const canonical = value => JSON.stringify(value, function (_, v) { return v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) : v; });
export function createFakeApi({ storage, getRole = () => 'Viewer', latency = 140, lock = fn => fn(), clock, id } = {}) {
  let queue = Promise.resolve();
  function read() {
    let raw; try { raw = storage.getItem(FINANCE_STORAGE_KEY); } catch { throw new FinanceError('storage', '', 503); }
    if (raw === null) {
      const initial = { schemaVersion: 1, revision: 0, data: createFinanceSeed(clock?.()), requests: [] }; write(initial); return initial;
    }
    try {
      if (raw.length > MAX_BYTES) throw new Error();
      const saved = JSON.parse(raw);
      if (saved.schemaVersion !== 1 || !Number.isSafeInteger(saved.revision) || saved.revision < 0 || !Array.isArray(saved.requests) || saved.requests.length > 3000 || !validateFinanceData(saved.data)) throw new Error();
      return saved;
    } catch { throw new FinanceError('corrupt', '', 409); }
  }
  function write(envelope, expected) {
    const serialized = JSON.stringify(envelope);
    if (serialized.length > MAX_BYTES) throw new FinanceError('storageFull', '', 507);
    try {
      if (expected !== undefined) {
        const current = JSON.parse(storage.getItem(FINANCE_STORAGE_KEY));
        if (current.revision !== expected) throw new FinanceError('stale', '', 409);
      }
      storage.setItem(FINANCE_STORAGE_KEY, serialized);
    } catch (error) { if (error instanceof FinanceError) throw error; throw new FinanceError('storage', '', 503); }
  }
  const wait = () => new Promise(resolve => setTimeout(resolve, latency));
  return {
    async getWorkspace() { await wait(); const e = read(); return { status: 200, data: clone(e.data), revision: e.revision }; },
    async command(name, payload, requestId) {
      if (!requestId || requestId.length > 120) throw new FinanceError('requestId');
      const run = async () => { await wait(); return lock(async () => {
        if (!['Owner','FinanceAdmin'].includes(getRole())) throw new FinanceError('forbidden', '', 403);
        const envelope = read(); const fingerprint = canonical([name, payload]);
        const prior = envelope.requests.find(r => r.id === requestId);
        if (prior) {
          if (prior.fingerprint !== fingerprint) throw new FinanceError('idempotency', '', 409);
          return { status: 200, result: clone(prior.result), data: clone(envelope.data), revision: envelope.revision, replayed: true };
        }
        const next = executeCommand(envelope.data, name, payload, { role: getRole(), date: clock?.(), id });
        envelope.requests.push({ id: requestId, fingerprint, result: next.result });
        if (envelope.requests.length > 3000) throw new FinanceError('storageFull', '', 507);
        const revision = envelope.revision; envelope.revision++; envelope.data = next.data; write(envelope, revision);
        return { status: 201, ...clone(next), revision: envelope.revision, replayed: false };
      }); };
      const pending = queue.then(run, run); queue = pending.catch(() => {}); return pending;
    },
    async reset() {
      if (getRole() !== 'Owner') throw new FinanceError('forbidden', '', 403);
      await wait(); return lock(async () => { write({ schemaVersion: 1, revision: 0, data: createFinanceSeed(clock?.()), requests: [] }); return this.getWorkspace(); });
    },
  };
}
