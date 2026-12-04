// Authentic iPhone-style Notification Chime (iOS Tri-tone / Note inspired)
// Synthesized via Web Audio API so it works reliably offline with zero external audio assets.

const SOUND_PREF_KEY = 'minishop_iphone_notif_sound_v1';

let sharedAudioCtx: AudioContext | null = null;
let hasUserGestureUnlocked = false;

function canStartAudioContext(): boolean {
  if (hasUserGestureUnlocked) return true;
  if (typeof navigator !== 'undefined') {
    const activation = (
      navigator as Navigator & { userActivation?: { hasBeenActive?: boolean } }
    ).userActivation;
    if (activation && activation.hasBeenActive) {
      hasUserGestureUnlocked = true;
      return true;
    }
  }
  return false;
}

function getAudioContext(allowCreate = true): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    if (!allowCreate || !canStartAudioContext()) return null;
    sharedAudioCtx = new Ctx();
  }
  return sharedAudioCtx;
}

export function isNotificationSoundEnabled(): boolean {
  try {
    const raw = localStorage.getItem(SOUND_PREF_KEY);
    if (raw === null) return true;
    return raw === 'true';
  } catch {
    return true;
  }
}

export function setNotificationSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SOUND_PREF_KEY, String(enabled));
  } catch {
    // ignore storage errors
  }
}

export function unlockNotificationAudio(): void {
  hasUserGestureUnlocked = true;
  try {
    const ctx = getAudioContext(true);
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  } catch {
    // ignore audio unlock errors
  }
}

/**
 * Plays the custom two-note crystal notification chime (2400 Hz -> 3200 Hz with 2x overtone).
 */
export function playIphoneNotificationSound(force = false): void {
  if (!force && !isNotificationSoundEnabled()) return;

  try {
    if (force) {
      hasUserGestureUnlocked = true;
    }
    const ctx = getAudioContext(true);
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const playChimeNote = (
      frequency: number,
      startTime: number,
      duration: number,
      volume: number
    ) => {
      const oscMain = ctx.createOscillator();
      const oscOver = ctx.createOscillator();
      const gainMain = ctx.createGain();
      const gainOver = ctx.createGain();

      oscMain.type = 'sine';
      oscMain.frequency.setValueAtTime(frequency, startTime);

      oscOver.type = 'sine';
      oscOver.frequency.setValueAtTime(frequency * 2, startTime);

      gainMain.gain.setValueAtTime(0.001, startTime);
      gainMain.gain.exponentialRampToValueAtTime(volume, startTime + 0.01);
      gainMain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      gainOver.gain.setValueAtTime(0.001, startTime);
      gainOver.gain.exponentialRampToValueAtTime(volume * 0.6, startTime + 0.008);
      gainOver.gain.exponentialRampToValueAtTime(
        0.001,
        startTime + duration * 0.4
      );

      oscMain.connect(gainMain);
      oscOver.connect(gainOver);
      gainMain.connect(ctx.destination);
      gainOver.connect(ctx.destination);

      oscMain.start(startTime);
      oscOver.start(startTime);
      oscMain.stop(startTime + duration);
      oscOver.stop(startTime + duration);
    };

    const now = ctx.currentTime;
    playChimeNote(2400.0, now, 0.16, 0.35);
    playChimeNote(3200.0, now + 0.25, 0.35, 0.4);
  } catch {
    // Ignore playback errors when autoplay policy blocks before interaction
  }
}
