// Fully Kiosk on a wall tablet. Where its JavaScript interface is on, its
// screen and screensaver events put the cards and the Wall to sleep (no stream
// while nobody can see it, so the tablet stays cool), and a doorbell ring can
// wake the screen.

/** Fully Kiosk's JavaScript interface (Settings → Advanced Web Settings), as far as the cards use it. */
interface Fully {
  bind?(event: string, code: string): void;
  turnScreenOn?(): void;
  stopScreensaver?(): void;
}

declare global {
  interface Window {
    fully?: Fully;
    __reolinkViewerFully?: (event: string) => void;
  }
}

/** The Fully Kiosk events the cards follow. */
const FULLY_EVENTS = ["screenOff", "screenOn", "onScreensaverStart", "onScreensaverStop"];

export class Tablet {
  private _screenOff = false;
  private _screensaver = false;
  private _fullyBound = false;
  private readonly _sleepers = new Set<() => void>();

  constructor(private readonly _win: Window = window) {}

  /** Fully Kiosk's screen is off or its screensaver on: nobody sees the cards. */
  get asleep(): boolean {
    return this._screenOff || this._screensaver;
  }

  get fully(): Fully | undefined {
    return this._win.fully;
  }

  /** Follow Fully Kiosk's screen and screensaver (once per page). */
  listenToFully(): void {
    const fully = this.fully;
    if (!fully?.bind || this._fullyBound) return;
    this._fullyBound = true;
    this._win.__reolinkViewerFully = (event) => {
      this._fullyEvent(event);
    };
    for (const event of FULLY_EVENTS) {
      try {
        fully.bind(event, `window.__reolinkViewerFully && window.__reolinkViewerFully(${JSON.stringify(event)})`);
      } catch {
        // An event this Fully does not have.
      }
    }
  }

  /** Called when the cards should sleep or wake (Fully Kiosk's screen). */
  onSleep(callback: () => void): () => void {
    this._sleepers.add(callback);
    return () => this._sleepers.delete(callback);
  }

  /** Wake Fully Kiosk's screen (a doorbell ring); false where there is no Fully. */
  wake(): boolean {
    const fully = this.fully;
    if (!fully) return false;
    try {
      fully.stopScreensaver?.();
      fully.turnScreenOn?.();
    } catch {
      // An older Fully without them: the screen stays as it is.
    }
    return true;
  }

  private _fullyEvent(event: string): void {
    const asleep = this.asleep;
    if (event === "screenOff") this._screenOff = true;
    if (event === "screenOn") this._screenOff = false;
    if (event === "onScreensaverStart") this._screensaver = true;
    if (event === "onScreensaverStop") this._screensaver = false;
    if (asleep !== this.asleep) for (const callback of [...this._sleepers]) callback();
  }
}

/** The page's tablet, shared by its cards and the Wall. */
export const tablet = new Tablet();
