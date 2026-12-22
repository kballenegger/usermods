import { useEffect, useState } from 'react';
import { sharingUsage, USAGE_KEY } from '@/lib/usage';

export function UsageSetting() {
  const [enabled, setEnabled] = useState<boolean>();
  const [error, setError] = useState(false);
  useEffect(() => {
    const changed = (changes: Record<string, chrome.storage.StorageChange>) => {
      if (changes[USAGE_KEY]) setEnabled(changes[USAGE_KEY].newValue === true);
    };
    chrome.storage.local.onChanged.addListener(changed);
    void sharingUsage().then(setEnabled).catch(() => setError(true));
    return () => chrome.storage.local.onChanged.removeListener(changed);
  }, []);

  async function change(value: boolean) {
    try {
      await chrome.storage.local.set({ [USAGE_KEY]: value });
      setError(false);
    } catch {
      setError(true);
    }
  }

  return (
    <label className="field">
      <span className="toggle">
        <input type="checkbox" checked={enabled === true} disabled={enabled === undefined}
          onChange={(event) => void change(event.target.checked)} />
        Share usage counts
      </span>
      <span>
        Send an event to the developer's Umami server at analytics.elusic.com when you open the panel,
        send a message, save a mod from chat or install a script. No page addresses, messages, code or
        account IDs. The server sees your IP address and browser. Change this anytime in Settings.
      </span>
      {error && <span role="alert">Could not access the usage setting.</span>}
    </label>
  );
}
