import { LitElement, css, html, nothing, type PropertyValues, type TemplateResult } from "lit";

import { icon } from "../icons";
import { openCameraDialog, talkEntity } from "../live/talk";
import { sharedStyles } from "../styles";
import type { HomeAssistant, LiveCamera } from "../types";

/**
 * Talk through a camera (Phase 12c): opens Home Assistant's own dialog of the
 * camera, whose live view has "Start talking" (Home Assistant's two-way audio,
 * a Labs preview since 2026.11). Shown only for a camera Home Assistant offers
 * talk on: the Labs feature on, the camera and its integration taking talk
 * (a Reolink camera on the RTSP protocol), its stream over WebRTC.
 */
export class RvTalk extends LitElement {
  static override properties = {
    hass: { attribute: false },
    camera: { attribute: false },
    cameraName: { attribute: false },
    _entityId: { state: true },
  };

  declare hass: HomeAssistant | undefined;
  declare camera: LiveCamera | undefined;
  declare cameraName: string;
  declare _entityId: string | undefined;

  /** The camera whose entity was looked up (asked once per camera). */
  private _askedFor: string | undefined;

  constructor() {
    super();
    this.cameraName = "Camera";
  }

  override willUpdate(changed: PropertyValues<this>): void {
    const camera = this.camera;
    const hass = this.hass;
    if (!hass || !camera || (!changed.has("camera") && !changed.has("hass")) || this._askedFor === camera.id) return;
    this._askedFor = camera.id;
    this._entityId = undefined;
    void talkEntity(hass, camera).then((entityId) => {
      if (this.camera?.id === camera.id) this._entityId = entityId;
    });
  }

  override render(): TemplateResult | typeof nothing {
    const entityId = this._entityId;
    if (!entityId) return nothing;
    return html`<button
      class="talk"
      aria-label=${`Talk through ${this.cameraName}`}
      title="Talk through the camera: opens Home Assistant's view of it, with Start talking"
      @click=${() => {
        openCameraDialog(this, entityId);
      }}
    >
      ${icon("mic")}<span>Talk</span>
    </button>`;
  }

  static override styles = [
    sharedStyles,
    css`
      :host {
        position: absolute;
        left: 50%;
        bottom: 8px;
        transform: translateX(-50%);
        pointer-events: none;
        color: var(--rv-on-board);
      }
      .talk {
        pointer-events: auto;
        display: flex;
        gap: 6px;
        align-items: center;
        min-height: 40px;
        padding: 6px 16px;
        border: none;
        border-radius: 20px;
        background: rgba(17, 20, 24, 0.72);
        color: var(--rv-on-board);
      }
      .talk svg {
        width: 20px;
        height: 20px;
      }
    `,
  ];
}

if (!customElements.get("rv-talk")) {
  customElements.define("rv-talk", RvTalk);
}

declare global {
  interface HTMLElementTagNameMap {
    "rv-talk": RvTalk;
  }
}
