//#region src/card/tablet.ts
var e = [
	"screenOff",
	"screenOn",
	"onScreensaverStart",
	"onScreensaverStop"
], t = new class {
	_win;
	_screenOff = !1;
	_screensaver = !1;
	_fullyBound = !1;
	_sleepers = /* @__PURE__ */ new Set();
	constructor(e = window) {
		this._win = e;
	}
	get asleep() {
		return this._screenOff || this._screensaver;
	}
	get fully() {
		return this._win.fully;
	}
	listenToFully() {
		let t = this.fully;
		if (t?.bind && !this._fullyBound) {
			this._fullyBound = !0, this._win.__reolinkViewerFully = (e) => {
				this._fullyEvent(e);
			};
			for (let n of e) try {
				t.bind(n, `window.__reolinkViewerFully && window.__reolinkViewerFully(${JSON.stringify(n)})`);
			} catch {}
		}
	}
	onSleep(e) {
		return this._sleepers.add(e), () => this._sleepers.delete(e);
	}
	wake() {
		let e = this.fully;
		if (!e) return !1;
		try {
			e.stopScreensaver?.(), e.turnScreenOn?.();
		} catch {}
		return !0;
	}
	_fullyEvent(e) {
		let t = this.asleep;
		if (e === "screenOff" && (this._screenOff = !0), e === "screenOn" && (this._screenOff = !1), e === "onScreensaverStart" && (this._screensaver = !0), e === "onScreensaverStop" && (this._screensaver = !1), t !== this.asleep) for (let e of [...this._sleepers]) e();
	}
}();
//#endregion
export { t };
