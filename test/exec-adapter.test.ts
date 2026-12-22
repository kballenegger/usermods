// The Safari adapter is the security boundary around the shared runtime.onMessage channel.
// Drive it with browser-shaped events rather than trusting the pure helpers alone.
//   npm test
import assert from 'node:assert/strict';
import test from 'node:test';
import { createExecAdapter } from '../lib/exec/adapter.ts';
import type { Mod } from '../lib/types.ts';

interface Event<T extends (...args: any[]) => unknown = (...args: any[]) => unknown> {
  listeners: T[];
  addListener(fn: T): void;
  removeListener(fn: T): void;
}

function event<T extends (...args: any[]) => unknown>(): Event<T> {
  const listeners: T[] = [];
  return {
    listeners,
    addListener(fn) {
      listeners.push(fn);
    },
    removeListener(fn) {
      const i = listeners.indexOf(fn);
      if (i >= 0) listeners.splice(i, 1);
    },
  };
}

function mod(overrides: Partial<Mod> = {}): Mod {
  return {
    id: 'mod-a',
    name: 'A mod',
    description: '',
    version: '1',
    matches: ['https://allowed.example/*'],
    excludeMatches: [],
    includeGlobs: [],
    excludeGlobs: [],
    runAt: 'document_start',
    world: 'USER_SCRIPT',
    allFrames: false,
    grants: ['GM_setValue'],
    connect: [],
    requires: [],
    resources: [],
    source: '// ==UserScript==\n// @name A mod\n// ==/UserScript==\nGM_setValue("seen", true);',
    enabled: true,
    createdAt: 0,
    updatedAt: 0,
    ...overrides,
  };
}

function chromeMock() {
  const onMessage = event();
  const onConnect = event();
  const onUpdated = event();
  const onRemoved = event();
  const sends: Array<{ tabId: number; message: unknown; frameId?: number }> = [];
  const injected: Array<{ tabId: number; files: string[] }> = [];
  let sendCount = 0;
  const chrome = {
    runtime: {
      onMessage,
      onConnect,
      lastError: undefined,
      // Safari's manifest: no userScripts permission, which is what makes this the Safari engine.
      getManifest: () => ({ permissions: ['storage', 'scripting', 'tabs', 'declarativeNetRequest'] }),
    },
    tabs: {
      onUpdated,
      onRemoved,
      sendMessage: async (tabId: number, message: unknown, options?: { frameId?: number }) => {
        sends.push({ tabId, message, frameId: options?.frameId });
        sendCount += 1;
        if (sendCount === 1) throw new Error('runner not present');
      },
    },
    scripting: {
      executeScript: async (args: { target: { tabId: number; frameIds: number[] }; files: string[] }) => {
        injected.push({ tabId: args.target.tabId, files: args.files });
      },
    },
  };
  return { chrome, onMessage, onConnect, onUpdated, onRemoved, sends, injected };
}

function listener<T extends (...args: any[]) => unknown>(e: Event<T>): T {
  assert.equal(e.listeners.length, 1);
  return e.listeners[0]!;
}

async function askClaim(
  handler: (...args: any[]) => unknown,
  request: unknown,
  sender: { tab?: { id?: number }; frameId?: number; url?: string },
) {
  return new Promise<any>((resolve) => {
    const returned = handler(request, sender, resolve);
    assert.equal(returned, true);
  });
}

test('Safari claims use the browser sender and replay without minting a second run', async () => {
  const { chrome, onMessage } = chromeMock();
  (globalThis as any).chrome = chrome;
  const handled: unknown[] = [];
  const adapter = createExecAdapter({
    handleGm: async (message) => {
      handled.push(message);
      return 'ok';
    },
    loadMods: async () => [mod()],
    loadGmValues: async () => ({ seen: false }),
  });
  assert.equal(adapter.engine, 'content-script');
  adapter.install();
  const handler = listener(onMessage);
  const request = { __usermodsExec: 'claim', docKey: 'doc-1', url: 'https://allowed.example/', topFrame: true };

  const spoofed = await askClaim(handler, { ...request, docKey: 'spoofed' }, { tab: { id: 7 }, frameId: 0, url: 'https://evil.example/' });
  assert.deepEqual(spoofed.scripts, [], 'a page cannot choose its own matching URL');

  const first = await askClaim(handler, request, { tab: { id: 7 }, frameId: 0, url: 'https://allowed.example/' });
  assert.equal(first.scripts.length, 1);
  assert.ok(first.scripts[0].token);
  assert.match(first.scripts[0].code, /__usermodsBridge/);

  const replay = await askClaim(handler, request, { tab: { id: 7 }, frameId: 0, url: 'https://allowed.example/' });
  assert.equal(replay.replayed, true);
  assert.equal(replay.scripts[0].token, first.scripts[0].token);

  const forged = await askClaim(
    handler,
    { __usermodsExec: 'gm', call: 'gm.setValue', token: first.scripts[0].token, modId: 'other-mod', key: 'x', value: 1 },
    { tab: { id: 7 }, frameId: 2, url: 'https://allowed.example/' },
  );
  assert.match(forged.error, /not allowed/);
  assert.equal(handled.length, 0, 'a token from another frame never reaches privileged handling');

  const accepted = await askClaim(
    handler,
    { __usermodsExec: 'gm', call: 'gm.setValue', token: first.scripts[0].token, modId: 'other-mod', key: 'x', value: 1 },
    { tab: { id: 7 }, frameId: 0, url: 'https://allowed.example/' },
  );
  assert.deepEqual(accepted, { result: 'ok' });
  assert.equal((handled[0] as { modId: string }).modId, 'mod-a');
});

test('sync revokes a disabled mod and Try injects the runner by file path only', async () => {
  const { chrome, onMessage, sends, injected } = chromeMock();
  (globalThis as any).chrome = chrome;
  const adapter = createExecAdapter({
    handleGm: async () => 'ok',
    loadMods: async () => [mod()],
    loadGmValues: async () => ({}),
  });
  adapter.install();
  const handler = listener(onMessage);
  const claim = await askClaim(
    handler,
    { __usermodsExec: 'claim', docKey: 'doc-2', url: 'https://allowed.example/', topFrame: true },
    { tab: { id: 8 }, frameId: 0, url: 'https://allowed.example/' },
  );
  const gm = await askClaim(
    handler,
    { __usermodsExec: 'gm', call: 'gm.log', token: claim.scripts[0].token },
    { tab: { id: 8 }, frameId: 0, url: 'https://allowed.example/' },
  );
  assert.deepEqual(gm, { result: 'ok' });

  await adapter.sync([], async () => ({}));
  const revoked = await askClaim(
    handler,
    { __usermodsExec: 'gm', call: 'gm.log', token: claim.scripts[0].token },
    { tab: { id: 8 }, frameId: 0, url: 'https://allowed.example/' },
  );
  assert.match(revoked.error, /not allowed/);

  await adapter.injectOnce(8, 'alert(1)', 'USER_SCRIPT');
  assert.equal(sends.length, 2);
  assert.deepEqual(injected, [{ tabId: 8, files: ['content-scripts/modrunner.js'] }]);
  assert.match(String((sends[0]!.message as { code: string }).code), /alert\(1\)/);
  assert.equal((sends[0]!.message as { world: string }).world, 'USER_SCRIPT');
});

test('a Chrome build with the toggle off still gets the userScripts adapter, reporting unavailable', async () => {
  // What a fresh Chrome install presents: the permission is in the manifest, the namespace is not
  // there yet. Picking the Safari adapter here is the bug that shipped in 0.1.0.
  (globalThis as any).chrome = {
    runtime: {
      onMessage: event(),
      onConnect: event(),
      onUserScriptMessage: event(),
      getManifest: () => ({ permissions: ['sidePanel', 'storage', 'scripting', 'userScripts', 'declarativeNetRequest'] }),
    },
    sidePanel: {},
  };
  const adapter = createExecAdapter({ handleGm: async () => 'ok', loadMods: async () => [mod()], loadGmValues: async () => ({}) });
  assert.equal(adapter.engine, 'user-scripts');
  const status = adapter.status();
  assert.equal(status.available, false);
  assert.match(status.message, /usermods needs/);
  // Nothing is owed while it cannot be called, and nothing throws on the missing namespace.
  assert.equal(await adapter.needsSync([mod()]), false);
  await adapter.configure();
  await adapter.sync([mod()], async () => ({}));
});

test('the userScripts adapter owes a sync exactly when the registered ids differ from the enabled mods', async () => {
  let registered: string[] = [];
  (globalThis as any).chrome = {
    runtime: {
      onMessage: event(),
      onConnect: event(),
      onUserScriptMessage: event(),
      getManifest: () => ({ permissions: ['userScripts'] }),
    },
    userScripts: {
      getScripts: async () => registered.map((id) => ({ id })),
      unregister: async () => {
        registered = [];
      },
      register: async (scripts: Array<{ id: string }>) => {
        registered = scripts.map((s) => s.id);
      },
      configureWorld: async () => {},
    },
  };
  const adapter = createExecAdapter({ handleGm: async () => 'ok', loadMods: async () => [], loadGmValues: async () => ({}) });
  const mods = [mod(), mod({ id: 'mod-b' }), mod({ id: 'mod-off', enabled: false }), mod({ id: 'mod-nowhere', matches: [] })];

  // Saved while the toggle was off: nothing registered, two that should be.
  assert.equal(await adapter.needsSync(mods), true);
  await adapter.sync(mods, async () => ({}));
  assert.deepEqual(registered.sort(), ['mod-a', 'mod-b']);
  // A healthy worker wake: registrations persisted, so there is nothing to redo.
  assert.equal(await adapter.needsSync(mods), false);
  // One was disabled behind its back.
  assert.equal(await adapter.needsSync([mod(), mod({ id: 'mod-b', enabled: false })]), true);
  // No mods and nothing registered is not a reason to sync.
  registered = [];
  assert.equal(await adapter.needsSync([]), false);
});

test('Firefox wires GM ports once per grant and drops old ports on revoke', async () => {
  const runtime = {
    getManifest: () => ({ optional_permissions: ['userScripts'], browser_specific_settings: { gecko: {} } }),
    onConnect: event(),
  };
  const api = { runtime };
  (globalThis as any).chrome = api;
  const adapter = createExecAdapter({ handleGm: async () => 'ok', loadMods: async () => [], loadGmValues: async () => ({}) });
  adapter.install();
  assert.equal(adapter.status().available, false);
  const changes: number[] = [];
  const closed: number[] = [];
  for (const round of [1, 2]) {
    const onUserScriptMessage = event();
    const onUserScriptConnect = event();
    Object.assign(runtime, { onUserScriptMessage, onUserScriptConnect });
    Object.assign(api, { userScripts: { getScripts: async () => [] } });
    adapter.install();
    adapter.install();
    assert.equal(runtime.onConnect.listeners.length, 0);
    assert.equal(onUserScriptMessage.listeners.length, 1);
    assert.equal(onUserScriptConnect.listeners.length, 1);
    for (const id of [1, 2]) {
      onUserScriptConnect.listeners[0]!({
        name: 'gm:mod-a', sender: { tab: { id }, frameId: 0 }, onDisconnect: event(),
        postMessage: () => changes.push(id), disconnect: () => closed.push(id),
      });
    }
    adapter.broadcast('mod-a', 'key', null, round, { tab: { id: 1 } as chrome.tabs.Tab, frameId: 0 });
    assert.deepEqual(changes, Array(round).fill(2));
    // Firefox removes the methods on retained event objects before permissions.onRemoved.
    for (const e of [onUserScriptMessage, onUserScriptConnect]) Reflect.deleteProperty(e, 'removeListener');
    Reflect.deleteProperty(api, 'userScripts');
    Reflect.deleteProperty(runtime, 'onUserScriptMessage');
    Reflect.deleteProperty(runtime, 'onUserScriptConnect');
    adapter.install();
    adapter.removeResultListener(() => {});
    assert.equal(closed.length, 2 * round);
  }
});
