import { LitElement, css, html, nothing, type TemplateResult } from "lit";

import { toError } from "../api";
import { copyText } from "../clipboard";
import { icon } from "../icons";
import {
  INTEGRITY_MINUTES,
  IntegrityRun,
  canCompareFlv,
  integrityText,
  saveIntegrityReport,
  streamProtocol,
  type IntegrityAgainst,
  type IntegrityReport,
} from "../live/integrity";
import { formatClock } from "../playback/time";
import { sharedStyles } from "../styles";
import type { HomeAssistant, LiveCamera, LiveStreamKind } from "../types";

const STREAM_NAMES: Record<LiveStreamKind, string> = { sub: "Low", ext: "Medium", main: "High" };

interface Choice {
  connectionId: string;
  label: string;
  streams: LiveStreamKind[];
  /** The connection serves HTTP-FLV (the server lists ext only then). */
  flv: boolean;
}

/** Each camera connection that serves a stream, as the check offers it. */
export function integrityChoices(cameras: LiveCamera[]): Choice[] {
  const choices: Choice[] = [];
  for (const camera of cameras) {
    for (const connection of camera.connections) {
      const streams = (["sub", "ext", "main"] as const).filter((s) => connection.streams[s]);
      if (!streams.length) continue;
      const via = camera.connections.length > 1 ? ` (${connection.via === "nvr" ? "through the NVR" : "direct"})` : "";
      choices.push({
        connectionId: connection.connection_id,
        label: `${camera.name}${via}`,
        streams,
        flv: Boolean(connection.streams.ext),
      });
    }
  }
  return choices;
}

/**
 * The picture integrity check (Phase 13 step 1), on the live check page for
 * admins: one camera stream's live picture against the recorder's recording
 * of the same minutes, or against the same stream over HTTP-FLV at the same
 * time, by decoder errors and frames side by side.
 */
export class RvIntegrityCheck extends LitElement {
  static override properties = {
    hass: { attribute: false },
    cameras: { attribute: false },
    _connection: { state: true },
    _stream: { state: true },
    _minutes: { state: true },
    _against: { state: true },
    _running: { state: true },
    _progress: { state: true },
    _report: { state: true },
    _error: { state: true },
    _copied: { state: true },
  };

  declare hass: HomeAssistant | undefined;
  declare cameras: LiveCamera[] | undefined;
  declare _connection: string;
  declare _stream: LiveStreamKind;
  declare _minutes: number;
  declare _against: IntegrityAgainst;
  declare _running: boolean;
  declare _progress: string;
  declare _report: IntegrityReport | undefined;
  declare _error: string | undefined;
  declare _copied: boolean;

  private _run: IntegrityRun | undefined;

  constructor() {
    super();
    this._connection = "";
    this._stream = "sub";
    this._minutes = 3;
    // Needs no recording (a camera recording on motion has none of the minutes).
    this._against = "flv";
    this._running = false;
    this._progress = "";
    this._copied = false;
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._run?.stop();
  }

  private get _choices(): Choice[] {
    return integrityChoices(this.cameras ?? []);
  }

  private get _choice(): Choice | undefined {
    const choices = this._choices;
    return choices.find((c) => c.connectionId === this._connection) ?? choices[0];
  }

  private _streamOf(choice: Choice): LiveStreamKind {
    return choice.streams.includes(this._stream) ? this._stream : (choice.streams[0] ?? "sub");
  }

  /** What the stream can be compared with, the first as offered. */
  private _againstChoices(choice: Choice | undefined): IntegrityAgainst[] {
    if (!choice) return [];
    return choice.flv && canCompareFlv(this._streamOf(choice)) ? ["flv", "recording"] : ["recording"];
  }

  private _againstOf(choice: Choice | undefined): IntegrityAgainst {
    const offered = this._againstChoices(choice);
    return offered.includes(this._against) ? this._against : (offered[0] ?? "recording");
  }

  /** Run the check of the chosen stream; resolves with its report. */
  async run(): Promise<IntegrityReport | undefined> {
    const hass = this.hass;
    const choice = this._choice;
    if (!hass || !choice || this._running) return undefined;
    const stream = this._streamOf(choice);
    const against = this._againstOf(choice);
    const run = new IntegrityRun(hass, (message) => {
      this._progress = message;
    });
    this._run = run;
    this._running = true;
    this._report = undefined;
    this._error = undefined;
    this._copied = false;
    this._progress = "starting";
    try {
      const report = await run.run(choice.connectionId, stream, this._minutes, against);
      this._report = report;
      await saveIntegrityReport(hass, report).catch(() => undefined);
      this.dispatchEvent(new CustomEvent("rv-integrity-saved", { bubbles: true, composed: true }));
      return report;
    } catch (err) {
      this._error = toError(err).message;
      return undefined;
    } finally {
      this._running = false;
      this._run = undefined;
    }
  }

  override render(): TemplateResult {
    const choices = this._choices;
    const choice = this._choice;
    const against = this._againstOf(choice);
    return html`<h3>Picture integrity</h3>
      <p class="muted">
        Whether a camera's live picture arrives intact: a few minutes of one of its streams, as live view plays it,
        compared with the same stream read over HTTP-FLV at the same time, or with the recorder's recording of the same
        minutes (decoder errors, and frames side by side). It takes the minutes chosen and up to about two more.
      </p>
      <div class="form">
        <span class="label" id="integrity-camera">Camera</span>
        <div class="field">
          <select
            aria-labelledby="integrity-camera"
            ?disabled=${this._running || !choices.length}
            @change=${(e: Event) => {
              this._connection = (e.target as HTMLSelectElement).value;
            }}
          >
            ${choices.map(
              (c) =>
                html`<option value=${c.connectionId} ?selected=${c.connectionId === choice?.connectionId}>
                  ${c.label}
                </option>`,
            )}
          </select>
        </div>
        <span class="label" id="integrity-stream">Stream</span>
        <div class="field">
          <select
            aria-labelledby="integrity-stream"
            ?disabled=${this._running || !choice}
            @change=${(e: Event) => {
              this._stream = (e.target as HTMLSelectElement).value as LiveStreamKind;
            }}
          >
            ${(choice?.streams ?? []).map(
              (s) =>
                html`<option value=${s} ?selected=${s === this._stream}>
                  ${STREAM_NAMES[s]} (${s}, ${streamProtocol(s)})
                </option>`,
            )}
          </select>
        </div>
        <span class="label" id="integrity-minutes">Minutes</span>
        <div class="field">
          <select
            aria-labelledby="integrity-minutes"
            ?disabled=${this._running}
            @change=${(e: Event) => {
              this._minutes = Number((e.target as HTMLSelectElement).value);
            }}
          >
            ${INTEGRITY_MINUTES.map(
              (m) => html`<option value=${String(m)} ?selected=${m === this._minutes}>${String(m)}</option>`,
            )}
          </select>
        </div>
        <span class="label" id="integrity-against">Compare with</span>
        <div class="field">
          <select
            aria-labelledby="integrity-against"
            ?disabled=${this._running || !choice}
            @change=${(e: Event) => {
              this._against = (e.target as HTMLSelectElement).value as IntegrityAgainst;
            }}
          >
            ${this._againstChoices(choice).map(
              (a) =>
                html`<option value=${a} ?selected=${a === against}>
                  ${a === "flv" ? "The same stream over HTTP-FLV, at the same time" : "The recording of the same minutes"}
                </option>`,
            )}
          </select>
        </div>
      </div>
      <div class="actions">
        ${this._running
          ? html`<button @click=${() => this._run?.stop()}>Stop</button>`
          : html`<button
              class="primary"
              ?disabled=${!choice}
              @click=${() => {
                void this.run();
              }}
            >
              Check the picture
            </button>`}
      </div>
      ${this._running ? html`<p class="progress" aria-live="polite">${this._progress}…</p>` : nothing}
      ${this._error ? html`<div class="banner error" role="alert">${this._error}</div>` : nothing}
      ${this._report ? this._renderReport(this._report) : nothing}`;
  }

  private _renderReport(report: IntegrityReport): TemplateResult {
    const zone = this.hass?.config?.time_zone;
    const text = integrityText(report);
    const flv = report.against === "flv";
    const [top, bottom] = flv ? ["RTSP", "HTTP-FLV"] : ["live", "recording"];
    return html`<div class="result">
      <p class="verdict">${report.verdict}</p>
      <pre class="report">${text}</pre>
      <div class="actions">
        <button
          @click=${async () => {
            this._copied = await copyText(text);
          }}
        >
          ${this._copied ? "Copied" : "Copy report"}
        </button>
      </div>
      <div class="strips">
        ${report.strips.map(
          (strip) =>
            html`<figure>
              ${strip.image
                ? html`<img
                    src=${strip.image}
                    alt=${`${report.camera} at ${formatClock(Date.parse(strip.at), zone, true)}: ${strip.with_reference ? `${top} above, ${bottom} below` : top}`}
                  />`
                : html`<p class="muted">${strip.error ?? "no frame"}</p>`}
              <figcaption class="small">
                ${formatClock(Date.parse(strip.at), zone, true)}${strip.with_reference
                  ? ` · ${top} (top), ${bottom} (bottom)`
                  : ` · ${top}`}
              </figcaption>
            </figure>`,
        )}
      </div>
      <p class="muted small">
        Look for smears, grey or green blocks, or frozen parts in the ${top} frames that the ${bottom} ones do not have.
        ${icon("info")} The decoder can count no error on visibly broken video.
      </p>
    </div>`;
  }

  static override styles = [
    sharedStyles,
    css`
      :host {
        display: flex;
        flex-direction: column;
        gap: 10px;
        border-top: 2px solid var(--rv-rule-strong);
        padding-top: 10px;
      }
      h3,
      p {
        margin: 0;
      }
      .progress {
        font-family: var(--rv-font-cond);
        font-size: 19px;
        font-weight: 600;
      }
      .verdict {
        font-size: 17px;
        font-weight: 600;
      }
      .result {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .strips {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
        gap: 10px;
      }
      figure {
        margin: 0;
      }
      figure img {
        display: block;
        width: 100%;
        height: auto;
        background: var(--rv-board);
      }
      .small svg {
        width: 14px;
        height: 14px;
        vertical-align: -2px;
      }
    `,
  ];
}

if (!customElements.get("rv-integrity-check")) {
  customElements.define("rv-integrity-check", RvIntegrityCheck);
}

declare global {
  interface HTMLElementTagNameMap {
    "rv-integrity-check": RvIntegrityCheck;
  }
}
