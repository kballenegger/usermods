import assert from 'node:assert/strict';
import test from 'node:test';
import { sendUsage, USAGE_KEY } from '../lib/usage.ts';

test('usage reports require explicit opt-in and stop on opt-out', async (t) => {
  let choice: unknown;
  const original = Object.getOwnPropertyDescriptor(globalThis, 'chrome');
  Object.defineProperty(globalThis, 'chrome', { configurable: true, value: {
    storage: { local: { get: async () => ({ [USAGE_KEY]: choice }) } },
  } });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'chrome', original);
    else Reflect.deleteProperty(globalThis, 'chrome');
  });
  const request = t.mock.method(globalThis, 'fetch', async () => new Response());
  await sendUsage('panel-open');
  choice = 'true';
  await sendUsage('message');
  assert.equal(request.mock.callCount(), 0);

  choice = true;
  for (const action of ['panel-open', 'message', 'chat-save', 'script-install'] as const) {
    await sendUsage(action);
    const [url, options] = request.mock.calls.at(-1)!.arguments;
    assert.equal(url, 'https://analytics.elusic.com/api/send');
    assert.equal(options?.credentials, 'omit');
    assert.equal(options?.referrerPolicy, 'no-referrer');
    assert.equal(options?.redirect, 'error');
    assert.deepEqual(JSON.parse(String(options?.body)), {
      type: 'event',
      payload: {
        website: 'b372cdb7-a3c9-4518-a107-24c8715229db',
        hostname: 'extension.usermods.kennethballenegger.com',
        url: '/extension',
        name: 'extension-' + action,
      },
    });
  }
  choice = false;
  await sendUsage('message');
  assert.equal(request.mock.callCount(), 4);
});
