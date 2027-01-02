export type ActiveAudioOwner = 'primary' | 'external';

let activeOwner: ActiveAudioOwner = 'primary';
const pauseCallbacks: Partial<Record<ActiveAudioOwner, () => void>> = {};
const commandHandlers: Partial<Record<ActiveAudioOwner, (command: string) => void>> = {};

let globalListenerAttached = false;

function ensureCommandListener(): void {
  if (globalListenerAttached || typeof window === 'undefined') return;
  globalListenerAttached = true;
  window.addEventListener('fareed:media-command', (evt) => {
    const detail = (evt as CustomEvent<string | { command?: string }>).detail;
    const cmd = typeof detail === 'string' ? detail : detail?.command;
    if (!cmd) return;
    const handler = commandHandlers[activeOwner];
    if (handler) handler(cmd);
  });
}

export function registerAudioOwner(
  owner: ActiveAudioOwner,
  handlers: {
    pause: () => void;
    onMediaCommand: (command: string) => void;
  }
): void {
  ensureCommandListener();
  pauseCallbacks[owner] = handlers.pause;
  commandHandlers[owner] = handlers.onMediaCommand;
}

/**
 * Marks the given audio engine as active and pauses the other engine so two
 * streams never play simultaneously.
 */
export function claimActiveAudioOwner(owner: ActiveAudioOwner): void {
  ensureCommandListener();
  activeOwner = owner;
  const other: ActiveAudioOwner = owner === 'primary' ? 'external' : 'primary';
  pauseCallbacks[other]?.();
}

export function getActiveAudioOwner(): ActiveAudioOwner {
  return activeOwner;
}
