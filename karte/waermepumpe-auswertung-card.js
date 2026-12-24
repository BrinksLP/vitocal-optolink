/*!
 * Waermepumpe-Auswertung: eigene Lovelace-Karte fuer die Vitocal 222-S (ESPHome/Optolink).
 * Gestaltet nach dem Skill "ha-lovelace-taste" (Home-Assistant-Design-Tokens, hell/dunkel,
 * Handy-Breite per Container-Query). NUR LESEN: keine Service-Aufrufe.
 */
const CARD_TYPE = "waermepumpe-auswertung-card";
const VERSION = "1.1.1";
const P = "sensor.waermepumpe_optolink_";

const E = {
  stromHeute: P + "wp_strom_live_heute",
  waermeHeute: P + "wp_waerme_live_heute",
  copHeute: "sensor.wp_cop_live_heute",
  leistung: P + "elektrische_leistung_test",
  vh: P + "verdichter_stunden", vs: P + "verdichter_starts", sp: P + "sekundaerpumpe_stunden",
  h1: P + "heizstab_stufe_1_stunden", h2: P + "heizstab_stufe_2_stunden",
  k1: P + "einst_leistung_heizstab_stufe_1", k2: P + "einst_leistung_heizstab_stufe_2",
  eh: P + "strom_heizen", ew: P + "strom_warmwasser", wh: P + "waerme_heizen", ww: P + "waerme_warmwasser",
  wwh: P + "umschaltventil_ww_stunden", vl: P + "vorlauf_heizung", rt: P + "raumtemperatur",
  rs: P + "raum_soll", mx: P + "max_vorlauf_heizen", hk: P + "heizkurve_neigung",
  jh: P + "jaz_heizen", jw: P + "jaz_warmwasser",
};

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function numberLocale(hass) {
  switch (hass.locale?.number_format) {
    case "comma_decimal": return "en-US";
    case "decimal_comma": return "de";
    case "space_comma": return "fr";
    case "quote_decimal": return "de-CH";
    case "system": return undefined;
    default: return hass.locale?.language || hass.language;
  }
}

class WaermepumpeAuswertungCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
  }

  setConfig(config) {
    this._config = { ...(config || {}) };
    this._last = "";
    this._render();
  }

  set hass(hass) {
    const old = this._hass;
    this._hass = hass;
    if (!old || old.locale !== hass.locale || old.themes !== hass.themes ||
        Object.values(E).some((id) => old.states[id] !== hass.states[id])) this._render();
  }

  getCardSize() { return 9; }
  getGridOptions() { return { columns: 12, min_columns: 6 }; }

  _n(id) {
    const s = this._hass?.states[id];
    if (!s || s.state === "" || s.state === "unknown" || s.state === "unavailable") return undefined;
    const v = Number(s.state);
    return Number.isFinite(v) ? v : undefined;
  }

  _f(v, d = 0) {
    if (v === undefined || !Number.isFinite(v)) return "–";
    return new Intl.NumberFormat(numberLocale(this._hass), { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
  }

  _today(id, label, icon, color, unit, d, zeroOk = false) {
    const v = this._n(id);
    const has = v !== undefined && (v > 0 || zeroOk);
    return `<div class="today clickable" role="button" tabindex="0" data-entity="${esc(id)}" style="--tile-color: var(--${color}-color)">
      <div class="tile-icon"><ha-icon icon="${esc(icon)}"></ha-icon></div>
      <div class="today-text">
        <div class="label">${esc(label)}</div>
        ${has ? `<div class="value"><span class="number">${esc(this._f(v, d))}</span>${unit ? `<span class="unit">${esc(unit)}</span>` : ""}</div>`
              : `<div class="value empty">noch keine Daten</div>`}
      </div></div>`;
  }

  _row(id, icon, color, label, sub, value, unit) {
    return `<div class="row clickable" role="button" tabindex="0" data-entity="${esc(id)}" style="--tile-color: var(--${color}-color)">
      <div class="tile-icon small"><ha-icon icon="${esc(icon)}"></ha-icon></div>
      <div class="row-text"><div class="primary">${esc(label)}</div><div class="secondary">${sub}</div></div>
      <div class="row-value">${esc(value)}${unit ? `<span class="unit">${esc(unit)}</span>` : ""}</div></div>`;
  }

  _alert(type, icon, title, text) {
    return `<div class="alert ${type}"><ha-icon icon="${esc(icon)}"></ha-icon><div class="text"><div class="title">${esc(title)}</div>${text}</div></div>`;
  }

  _render() {
    if (!this._hass || !this._config) return;
    const n = (k, d = 0) => this._n(E[k]) ?? d;
    const vh = n("vh"), vs = n("vs"), sp = n("sp"), h1 = n("h1"), h2 = n("h2"), k1 = n("k1", 3), k2 = n("k2", 6);
    const eh = n("eh"), ew = n("ew"), wh = n("wh"), ww = n("ww"), wwh = n("wwh");
    const vl = this._n(E.vl), rt = this._n(E.rt), rs = this._n(E.rs), mx = n("mx"), hk = this._n(E.hk);
    const ev = eh + ew, hs = h1 * k1 + h2 * k2, f = (v, d) => this._f(v, d);
    const wwAnteil = ev ? (100 * ew) / ev : 0, wwZeit = vh ? (100 * wwh) / vh : 0;

    const today = [
      this._today(E.stromHeute, "Strom", "mdi:flash", "amber", "kWh", 2),
      this._today(E.waermeHeute, "Wärme", "mdi:fire", "deep-orange", "kWh", 2),
      this._today(E.copHeute, "COP", "mdi:gauge", "green", "", 1),
      this._today(E.leistung, "Leistung jetzt", "mdi:flash-outline", "blue", "W", 0, true),
    ].join("");

    const rows = [
      this._row(E.ew, "mdi:flash", "amber", "Strom Verdichter", `Heizen ${esc(f(eh))} · Warmwasser ${esc(f(ew))} kWh`, f(ev), "kWh"),
      this._row(E.wh, "mdi:fire", "deep-orange", "Wärme erzeugt", `Arbeitszahl ${esc(f(ev ? (wh + ww) / ev : 0, 1))} · Heizen ${esc(f(this._n(E.jh), 1))} · Warmwasser ${esc(f(this._n(E.jw), 1))}`, f(wh + ww), "kWh"),
      this._row(E.h1, "mdi:heating-coil", hs > ev ? "red" : "grey", "Heizstab (geschätzt)", `${esc(f(h1))} h × ${esc(f(k1))} kW + ${esc(f(h2))} h × ${esc(f(k2))} kW`, "≈ " + f(hs), "kWh"),
      this._row(E.wwh, "mdi:water-boiler", "red", "Warmwasser-Anteil am Strom", `bei nur ${esc(f(wwZeit))} % der Laufzeit`, f(wwAnteil), "%"),
      this._row(E.vs, "mdi:restart", "blue", "Ø Laufzeit je Start", `${esc(f(vs))} Starts in ${esc(f(vh))} h`, f(vs ? (60 * vh) / vs : 0), "min"),
      this._row(E.sp, "mdi:pump", "teal", "Pumpe ohne Verdichter", `Pumpe ${esc(f(sp))} h · ${esc(f(vh ? sp / vh : 0, 1))}× so lange wie der Verdichter`, f(sp - vh), "h"),
      this._row(E.mx, "mdi:thermometer-high", "green", "Höchster Vorlauf Heizen", "sehr niedrig, gut für die Effizienz", f(mx, 1), "°C"),
    ].join("");

    const tips = [
      this._alert(hs > ev ? "warning" : "info", "mdi:heating-coil", "Heizstab im Blick behalten",
        `Er hat geschätzt ${hs > ev ? "mehr" : "weniger"} Strom gebraucht als der Verdichter. Läuft er im Winter regelmäßig, lohnt ein Blick auf Zeitprogramm und Bivalenztemperatur.`),
      this._alert("info", "mdi:water-boiler", "Warmwasser ist der größte Verbraucher",
        `Rund ${esc(f(wwAnteil))} % des Verdichterstroms gehen ins Warmwasser. Kürzere Zirkulationszeiten sparen hier am meisten; die 55 °C bleiben.`),
      this._alert("info", "mdi:pump", "Pumpe läuft fast immer",
        `Sie läuft ${esc(f(vh ? sp / vh : 0, 1))}× so lange wie der Verdichter.${vl !== undefined && rt !== undefined && Math.abs(vl - rt) < 1.5 ? ` Gerade ist der Vorlauf (${esc(f(vl, 1))} °C) fast so warm wie der Raum: Sie wälzt nur um.` : ""}`),
      rt !== undefined && rs !== undefined && rt - rs > 2 ? this._alert("success", "mdi:home-thermometer", "Raum deutlich über Soll",
        `Raum ${esc(f(rt, 1))} °C bei Soll ${esc(f(rs))} °C. Die Heizung muss kaum heizen; die Heizkurve (${esc(f(hk, 1))}) ist schon flach.`) : "",
    ].join("");

    const html = `<ha-card><div class="card">
      <div class="section-title">Heute <span class="hint">live aus der Leistung berechnet, ab 11.12. 23:20</span></div>
      <div class="today-grid">${today}</div>
      <div class="section-title">Seit Einbau <span class="hint">Zähler der Regelung, aktualisieren sich nur selten (Stand unklar)</span></div>
      <div class="rows">${rows}</div>
      <div class="section-title">Empfehlungen <span class="hint">nur Einschätzungen, an der Regelung ist nichts geändert</span></div>
      <div class="alerts">${tips}</div>
    </div></ha-card>`;
    if (html === this._last) return;
    this._last = html;
    this.shadowRoot.innerHTML = `<style>${STYLE}</style>${html}`;
    this.shadowRoot.querySelectorAll(".clickable").forEach((el) => {
      const open = () => this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: el.dataset.entity }, bubbles: true, composed: true }));
      el.addEventListener("click", open);
      el.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); open(); } });
    });
  }
}

const STYLE = `
:host { display: block; }
ha-card { height: 100%; overflow: hidden; }
.card {
  display: flex; flex-direction: column; gap: var(--ha-space-3, 12px);
  padding: var(--ha-space-4, 16px); container-type: inline-size;
  font-family: var(--ha-font-family-body, Roboto, Noto, sans-serif); color: var(--primary-text-color);
  -webkit-font-smoothing: antialiased;
}
.section-title {
  font-size: var(--ha-font-size-l, 16px); font-weight: var(--ha-font-weight-medium, 500);
  margin-top: var(--ha-space-1, 4px); display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap;
}
.section-title:first-child { margin-top: 0; }
.hint { font-size: var(--ha-font-size-s, 12px); font-weight: var(--ha-font-weight-normal, 400); color: var(--secondary-text-color); }
.clickable { cursor: pointer; outline: none; border-radius: var(--ha-border-radius-lg, 12px); }
.clickable:focus-visible { box-shadow: 0 0 0 2px var(--tile-color); }

.tile-icon {
  position: relative; flex: none; width: 36px; height: 36px; overflow: hidden;
  display: flex; align-items: center; justify-content: center;
  border-radius: var(--ha-tile-icon-border-radius, var(--ha-border-radius-pill, 9999px));
  color: var(--tile-color); --mdc-icon-size: 22px;
}
.tile-icon::before { content: ""; position: absolute; inset: 0; background: var(--tile-color); opacity: 0.2; transition: opacity 180ms ease-in-out; }
.clickable:hover .tile-icon::before { opacity: 0.35; }
.tile-icon > * { position: relative; }
.tile-icon.small { width: 32px; height: 32px; --mdc-icon-size: 18px; }

.today-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: var(--ha-space-2, 8px); }
@container (min-width: 620px) { .today-grid { grid-template-columns: repeat(4, 1fr); } }
.today {
  position: relative; display: flex; align-items: center; gap: 10px; min-height: 64px;
  padding: var(--ha-space-2, 8px) var(--ha-space-3, 12px); box-sizing: border-box; overflow: hidden;
}
.today::before { content: ""; position: absolute; inset: 0; border-radius: inherit; background: var(--disabled-color, #bdbdbd); opacity: 0.2; pointer-events: none; }
.today > * { position: relative; }
.today-text { min-width: 0; }
.label { font-size: var(--ha-font-size-s, 12px); letter-spacing: 0.4px; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.value { display: flex; align-items: baseline; gap: 4px; line-height: var(--ha-line-height-condensed, 1.2); }
.value .number { font-size: var(--ha-font-size-xl, 20px); font-weight: var(--ha-font-weight-medium, 500); font-variant-numeric: tabular-nums; }
.unit { font-size: var(--ha-font-size-s, 12px); color: var(--secondary-text-color); margin-inline-start: 3px; }
.value.empty { font-size: var(--ha-font-size-s, 12px); color: var(--disabled-text-color, #bdbdbd); }

.rows { display: flex; flex-direction: column; }
.row { display: flex; align-items: center; gap: 12px; min-height: 52px; padding: 6px 4px; }
.row + .row { border-top: 1px solid var(--divider-color, rgba(0,0,0,.12)); border-radius: 0; }
.row-text { flex: 1; min-width: 0; }
.primary { font-size: var(--ha-font-size-m, 14px); font-weight: var(--ha-font-weight-medium, 500); line-height: 20px; }
.secondary { font-size: var(--ha-font-size-s, 12px); line-height: 16px; color: var(--secondary-text-color); }
.row-value { flex: none; font-size: var(--ha-font-size-l, 16px); font-weight: var(--ha-font-weight-medium, 500); font-variant-numeric: tabular-nums; white-space: nowrap; }

.alerts { display: flex; flex-direction: column; gap: var(--ha-space-2, 8px); }
.alert { position: relative; display: flex; padding: 12px; border-radius: var(--ha-border-radius-lg, 12px); overflow: hidden; }
.alert::before { content: ""; position: absolute; inset: 0; background: var(--alert-color); opacity: 0.12; }
.alert ha-icon { position: relative; flex: none; color: var(--alert-color); --mdc-icon-size: 22px; }
.alert .text { position: relative; margin-inline: 10px; line-height: 1.45; font-size: var(--ha-font-size-m, 14px); color: var(--primary-text-color); }
.alert .title { font-weight: var(--ha-font-weight-bold, 700); margin-bottom: 2px; }
.alert.info { --alert-color: var(--info-color, #039be5); }
.alert.warning { --alert-color: var(--warning-color, #ffa600); }
.alert.success { --alert-color: var(--success-color, #43a047); }
@media (prefers-reduced-motion: reduce) { * { transition-duration: 1ms !important; } }
`;

const define = () => {
  if (!window.customElements.get(CARD_TYPE)) window.customElements.define(CARD_TYPE, WaermepumpeAuswertungCard);
};
if (window.customElements.get("home-assistant") || window.customElements.get("hc-main")) define();
else Promise.race([
  window.customElements.whenDefined("home-assistant"),
  window.customElements.whenDefined("hc-main"),
  new Promise((r) => setTimeout(r, 30000)),
]).then(define);

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === CARD_TYPE)) {
  window.customCards.push({ type: CARD_TYPE, name: "Wärmepumpe Auswertung", description: "Heute, Zähler seit Einbau und Empfehlungen (nur lesen).", preview: true });
}
console.info(`%c WAERMEPUMPE-AUSWERTUNG %c ${VERSION} `, "color: #fff; background: #ff7043; font-weight: 500", "");
