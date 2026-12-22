export const USAGE_KEY = 'shareUsage';

type Action = 'panel-open' | 'message' | 'chat-save' | 'script-install';

export async function sharingUsage(): Promise<boolean> {
  return (await chrome.storage.local.get(USAGE_KEY))[USAGE_KEY] === true;
}

// Never pass through a page URL, chat, mod, or browser-generated identifier.
export async function sendUsage(action: Action): Promise<void> {
  if (!(await sharingUsage())) return;
  const response = await fetch('https://analytics.elusic.com/api/send', {
    method: 'POST',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    redirect: 'error',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'event',
      payload: {
        website: 'b372cdb7-a3c9-4518-a107-24c8715229db',
        hostname: 'extension.usermods.kennethballenegger.com',
        url: '/extension',
        name: 'extension-' + action,
      },
    }),
  });
  if (!response.ok) throw new Error('Usage report failed: HTTP ' + response.status);
}

export function recordUsage(action: Action): void {
  if (import.meta.env.CHROME) void sendUsage(action).catch((error) => console.warn('usermods usage', error));
}
