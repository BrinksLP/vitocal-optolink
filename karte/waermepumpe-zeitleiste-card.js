/*!
 * Waermepumpe-Zeitleiste: wann lief was in den letzten 24 Stunden (Vitocal 222-S, ESPHome/Optolink).
 * Gestaltet nach dem Skill "ha-lovelace-taste" (HA-Tokens, dunkel, Handy-Breite). NUR LESEN.
 */
const ZL_TYPE = "waermepumpe-zeitleiste-card";
const ZL_VERSION = "1.0.0";
const ZL_B = "binary_sensor.waermepumpe_optolink_";
const ZL_ROWS = [
  { entity: ZL_B + "verdichter", name: "Verdichter", icon: "mdi:heat-pump", color: "deep-orange" },
  { entity: ZL_B + "umschaltventil_warmwasser", name: "Warmwasser laden", icon: "mdi:water-boiler", color: "amber" },
  { entity: ZL_B + "heizstab_stufe_1", name: "Heizstab 1", icon: "mdi:heating-coil", color: "red" },
  { entity: ZL_B + "heizstab_stufe_2", name: "Heizstab 2", icon: "mdi:heating-coil", color: "red" },
];
const ZL_SPAN_H = 24;

const zlEsc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

class WaermepumpeZeitleisteCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._hist = null;
    this._loading = false;
  }

  setConfig(config) {
    this._config = { ...(config || {}) };
    this._rows = this._config.rows || ZL_ROWS;
  }

  set hass(hass) {
    const old = this._hass;
    this._hass = hass;
    const changed = !old || this._rows.some((r) => old.states[r.entity] !== hass.states[r.entity]);
    if (!this._hist || changed) this._load();
  }

  connectedCallback() {
    this._timer = setInterval(() => this._load(), 5 * 60 * 1000);
    if (this._hass) this._load();
  }

  disconnectedCallback() {
    clearInterval(this._timer);
  }

  getCardSize() { return 6; }
  getGridOptions() { return { columns: 12, min_columns: 6 }; }

  async _load() {
    if (!this._hass || this._loading) return;
    this._loading = true;
    const end = new Date();
    const start = new Date(end.getTime() - ZL_SPAN_H * 3600 * 1000);
    try {
      const res = await this._hass.callWS({
        type: "history/history_during_period",
        start_time: start.toISOString(), end_time: end.toISOString(),
        entity_ids: this._rows.map((r) => r.entity),
        minimal_response: true, no_attributes: true, significant_changes_only: false,
      });
      this._hist = { start: start.getTime(), end: end.getTime(), data: res || {} };
    } catch (err) {
      this._hist = { start: start.getTime(), end: end.getTime(), data: {}, error: err?.message || String(err) };
    }
    this._loading = false;
    this._render();
  }

  // Liste [von, bis] in ms, in denen die Entitaet "on" war
  _intervals(entity) {
    const h = this._hist;
    const list = h.data[entity] || [];
    const out = [];
    let onSince = null;
    for (const e of list) {
      const t = Math.max(h.start, 1000 * (e.lc ?? e.lu));
      if (e.s === "on" && onSince === null) onSince = t;
      else if (e.s !== "on" && onSince !== null) { out.push([onSince, t]); onSince = null; }
    }
    if (onSince !== null) out.push([onSince, h.end]);
    return out;
  }

  _time(ms) {
    return new Intl.DateTimeFormat(this._hass.locale?.language || "de", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(ms));
  }

  _dur(min) {
    if (min < 1) return "< 1 min";
    if (min < 60) return `${Math.round(min)} min`;
    const h = Math.floor(min / 60), m = Math.round(min % 60);
    return m ? `${h} h ${m} min` : `${h} h`;
  }

  _render() {
    if (!this._hist) return;
    const h = this._hist, span = h.end - h.start;
    const pct = (t) => ((t - h.start) / span) * 100;

    const rows = this._rows.map((r) => {
      const iv = this._intervals(r.entity);
      const total = iv.reduce((a, [s, e]) => a + (e - s), 0) / 60000;
      const unavailable = !(h.data[r.entity] || []).length;
      const segs = iv.map(([s, e]) =>
        `<div class="seg" style="left:${pct(s).toFixed(2)}%;width:${Math.max(0.6, pct(e) - pct(s)).toFixed(2)}%" title="${zlEsc(this._time(s) + "–" + this._time(e))}"></div>`).join("");
      const times = iv.length
        ? iv.slice(-4).map(([s, e]) => `${this._time(s)}–${e >= h.end - 60000 ? "jetzt" : this._time(e)}`).join(" · ") + (iv.length > 4 ? ` · und ${iv.length - 4} weitere` : "")
        : (unavailable ? "keine Daten" : "lief nicht");
      return `<div class="row clickable" role="button" tabindex="0" data-entity="${zlEsc(r.entity)}" style="--tile-color: var(--${zlEsc(r.color)}-color)">
        <div class="head">
          <div class="tile-icon"><ha-icon icon="${zlEsc(r.icon)}"></ha-icon></div>
          <div class="name">${zlEsc(r.name)}</div>
          <div class="total ${total > 0 ? "on" : ""}">${total > 0 ? zlEsc(this._dur(total)) : "aus"}</div>
        </div>
        <div class="track">${segs}</div>
        <div class="times">${zlEsc(times)}</div>
      </div>`;
    }).join("");

    // Achse: volle Stunden alle 6 h
    const ticks = [];
    const first = new Date(h.start);
    first.setMinutes(0, 0, 0);
    for (let t = first.getTime() + 3600000; t < h.end; t += 3600000) {
      if (new Date(t).getHours() % 6 === 0) ticks.push(`<span class="tick" style="left:${pct(t).toFixed(2)}%">${zlEsc(this._time(t))}</span>`);
    }

    this.shadowRoot.innerHTML = `<style>${ZL_STYLE}</style><ha-card><div class="card">
      <div class="title">Was lief wann <span class="hint">letzte 24 Stunden · farbig = an</span></div>
      ${h.error ? `<div class="err">Verlauf nicht ladbar: ${zlEsc(h.error)}</div>` : ""}
      <div class="rows">${rows}</div>
      <div class="axis">${ticks.join("")}</div>
    </div></ha-card>`;
    this.shadowRoot.querySelectorAll(".clickable").forEach((el) => {
      const open = () => this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: el.dataset.entity }, bubbles: true, composed: true }));
      el.addEventListener("click", open);
      el.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); open(); } });
    });
  }
}

const ZL_STYLE = `
:host { display: block; }
ha-card { height: 100%; overflow: hidden; }
.card { display: flex; flex-direction: column; gap: var(--ha-space-3, 12px); padding: var(--ha-space-4, 16px);
  font-family: var(--ha-font-family-body, Roboto, Noto, sans-serif); color: var(--primary-text-color); -webkit-font-smoothing: antialiased; }
.title { font-size: var(--ha-font-size-l, 16px); font-weight: var(--ha-font-weight-medium, 500); display: flex; gap: 8px; align-items: baseline; flex-wrap: wrap; }
.hint { font-size: var(--ha-font-size-s, 12px); font-weight: 400; color: var(--secondary-text-color); }
.err { font-size: var(--ha-font-size-s, 12px); color: var(--error-color, #db4437); }
.rows { display: flex; flex-direction: column; gap: var(--ha-space-3, 12px); }
.clickable { cursor: pointer; outline: none; border-radius: var(--ha-border-radius-md, 8px); }
.clickable:focus-visible { box-shadow: 0 0 0 2px var(--tile-color); }
.head { display: flex; align-items: center; gap: 10px; margin-bottom: 6px; }
.tile-icon { position: relative; flex: none; width: 28px; height: 28px; overflow: hidden; display: flex; align-items: center; justify-content: center;
  border-radius: var(--ha-tile-icon-border-radius, 9999px); color: var(--tile-color); --mdc-icon-size: 16px; }
.tile-icon::before { content: ""; position: absolute; inset: 0; background: var(--tile-color); opacity: 0.2; }
.tile-icon > * { position: relative; }
.name { flex: 1; font-size: var(--ha-font-size-m, 14px); font-weight: var(--ha-font-weight-medium, 500); }
.total { font-size: var(--ha-font-size-m, 14px); color: var(--secondary-text-color); font-variant-numeric: tabular-nums; }
.total.on { color: var(--primary-text-color); font-weight: var(--ha-font-weight-medium, 500); }
.track { position: relative; height: 22px; border-radius: var(--ha-border-radius-sm, 4px); overflow: hidden; }
.track::before { content: ""; position: absolute; inset: 0; background: var(--disabled-color, #464646); opacity: 0.2; }
.seg { position: absolute; top: 0; bottom: 0; background: var(--tile-color); border-radius: 2px; }
.times { margin-top: 4px; font-size: var(--ha-font-size-s, 12px); color: var(--secondary-text-color); font-variant-numeric: tabular-nums; }
.axis { position: relative; height: 16px; border-top: 1px solid var(--divider-color, rgba(225,225,225,.12)); }
.tick { position: absolute; top: 2px; transform: translateX(-50%); font-size: var(--ha-font-size-xs, 10px); color: var(--secondary-text-color); }
`;

const zlDefine = () => {
  if (!window.customElements.get(ZL_TYPE)) window.customElements.define(ZL_TYPE, WaermepumpeZeitleisteCard);
};
if (window.customElements.get("home-assistant") || window.customElements.get("hc-main")) zlDefine();
else Promise.race([
  window.customElements.whenDefined("home-assistant"),
  window.customElements.whenDefined("hc-main"),
  new Promise((r) => setTimeout(r, 30000)),
]).then(zlDefine);

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === ZL_TYPE)) {
  window.customCards.push({ type: ZL_TYPE, name: "Wärmepumpe Zeitleiste", description: "Wann lief Verdichter, Warmwasser, Heizstab (24 h, nur lesen).", preview: true });
}
console.info(`%c WAERMEPUMPE-ZEITLEISTE %c ${ZL_VERSION} `, "color: #fff; background: #ff7043; font-weight: 500", "");
