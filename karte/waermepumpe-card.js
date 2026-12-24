/*!
 * Waermepumpe-Karte: angepasste Kopie der "Vitocal Card" v1.7.1 von Flost42600
 * (https://github.com/Flost42600/vitocal-card), MIT-Lizenz, Originalhinweis unten.
 * Anpassungen: Vitocal 222-S ueber ESPHome/Optolink, deutsche Texte, Heizstab-Anzeige,
 * NUR LESEN (alle Service-Aufrufe entfernt).
 *
 * MIT License
 * 
 * Copyright (c) 2026 Flost42600
 * 
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 * 
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 * 
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

const VC_VERSION = "1.7.1";

/* ------------------------------------------------------------------------------------------ */
/*  Entités : valeurs par défaut (ton installation) + clés de traduction ViCare pour l'auto-détection */
/* ------------------------------------------------------------------------------------------ */
const VC_DEFAULTS = {
  climate: null, water_heater: null,
  compressor: "binary_sensor.waermepumpe_optolink_verdichter",
  compressor_phase: "sensor.waermepumpe_optolink_zustand_waermepumpe",
  circulation_pump: "binary_sensor.waermepumpe_optolink_sekundaerpumpe",
  frost_protection: null, one_time_charge: null,
  outside_temp: "sensor.waermepumpe_optolink_aussentemperatur",
  primary_supply: "sensor.waermepumpe_optolink_luft_eintritt",
  secondary_supply: null,
  supply_temp: "sensor.waermepumpe_optolink_vorlauf_heizung",
  return_temp: "sensor.waermepumpe_optolink_ruecklauf_heizung",
  dhw_temp: "sensor.waermepumpe_optolink_warmwasser_oben",
  dhw_target: "sensor.waermepumpe_optolink_warmwasser_soll",
  dhw_mode: null, flow: null, pressure: null, power: null,
  thermal_power: null,
  cop: "sensor.wp_cop_live_heute",
  spf_total: "sensor.waermepumpe_optolink_jaz_gesamt",
  spf_heating: "sensor.waermepumpe_optolink_jaz_heizen",
  spf_dhw: "sensor.waermepumpe_optolink_jaz_warmwasser",
  energy_today: "sensor.waermepumpe_optolink_wp_strom_live_heute",
  energy_heating_today: null,
  energy_dhw_today: null,
  energy_cooling_today: null,
  heat_heating_today: "sensor.waermepumpe_optolink_wp_waerme_live_heute",
  heat_dhw_today: null,
  compressor_hours: "sensor.waermepumpe_optolink_verdichter_stunden",
  compressor_starts: "sensor.waermepumpe_optolink_verdichter_starts",
  heating_rod_hours: "sensor.waermepumpe_optolink_heizstab_stufe_1_stunden",
  heater1: "binary_sensor.waermepumpe_optolink_heizstab_stufe_1",
  heater2: "binary_sensor.waermepumpe_optolink_heizstab_stufe_2",
  heater1_hours: "sensor.waermepumpe_optolink_heizstab_stufe_1_stunden",
  heater2_hours: "sensor.waermepumpe_optolink_heizstab_stufe_2_stunden",
  fault: "binary_sensor.waermepumpe_optolink_sammelstoerung",
  link: "binary_sensor.waermepumpe_optolink_optolink_verbindung",
  room_temp: "sensor.waermepumpe_optolink_raumtemperatur", condensation_protection: null,
  room_target_normal: "number.waermepumpe_optolink_raum_soll_normal", room_target_reduced: "number.waermepumpe_optolink_raum_soll_reduziert",
  flow_target: "sensor.waermepumpe_optolink_vorlauf_soll_hk1",
  heating_curve_slope: "sensor.waermepumpe_optolink_heizkurve_neigung", heating_curve_shift: "sensor.waermepumpe_optolink_heizkurve_niveau",
  normal_temp: "sensor.waermepumpe_optolink_raum_soll",
  pv_power: null, price: null, curve_automation: null, humidity: null, dew_point: null, normal_cooling_temp: null,
  auto_cond_switch: null, auto_cond_text: null, auto_cond_timer: null, auto_cond_count: null, auto_cond_margin: null,
  auto_cond_threshold: null, auto_cond_duration: null, auto_ant_switch: null, auto_ant_text: null, auto_ant_bonus: null,
  auto_ant_threshold: null, auto_ant_horizon: null,
  compressor_modulation: null, compressor_inlet_temp: null, compressor_outlet_temp: null, compressor_outlet_pressure: null,
  compressor_inlet_pressure: null, liquid_temp: null, evaporator_liquid_temp: null, overheat: null, subcooling: null,
  pump_rotation: null, dhw_charging: null,
  dhw_active: "binary_sensor.waermepumpe_optolink_umschaltventil_warmwasser",
};

// clé carte -> [domaine, [translation_key ViCare par ordre de préférence]]
const VC_DISCOVERY = {};

// pièces supplémentaires pour le point de rosée de la maison : [nom, température, humidité]
const VC_DEW_ROOMS = [];
// point de rosée (formule de Magnus, a = 17,62 ; b = 243,12 °C)
function vcDew(t, rh) {
  if (t == null || rh == null || !(rh > 0)) return null;
  const g = Math.log(Math.min(rh, 100) / 100) + (17.62 * t) / (243.12 + t);
  return (243.12 * g) / (17.62 - g);
}

const VC_PHASES = {
  off: "Arrêt", ready: "Prêt", preparing: "Préparation", heating: "Chauffage", cooling: "Refroidissement",
  defrost: "Dégivrage", passive_defrost: "Dégivrage passif", preparing_defrost: "Prépa. dégivrage", pause: "Pause",
};
const VC_PROGRAMS = {
  normalHeating: "Normal", normalEnergySaving: "Normal · éco", reducedHeating: "Réduit", reducedEnergySaving: "Réduit · éco",
  comfortHeating: "Confort", comfortEnergySaving: "Confort · éco", normalCooling: "Froid normal", normalCoolingEnergySaving: "Froid normal · éco",
  reducedCooling: "Froid réduit", reducedCoolingEnergySaving: "Froid réduit · éco", comfortCooling: "Froid confort",
  comfortCoolingEnergySaving: "Froid confort · éco", fixed: "Fixe", forcedLastFromSchedule: "Prolongé", frostprotection: "Hors-gel", standby: "Veille",
};
const VC_DHW_MODES = { efficient: "Éco", efficient_with_min_comfort: "Éco + confort", off: "Arrêt", comfort: "Confort", eco: "Éco" };
const VC_LABELS = {
  fr: {
    phases: VC_PHASES, programs: VC_PROGRAMS, dhw: VC_DHW_MODES,
    modes: { heating: "Chauffage plancher", dhw: "Production ECS", cooling: "Rafraîchissement", defrost: "Dégivrage", circulation: "Circulation", standby: "Veille", off: "Arrêt" },
  },
  en: {
    phases: { off: "Off", ready: "Ready", preparing: "Preparing", heating: "Heating", cooling: "Cooling", defrost: "Defrost", passive_defrost: "Passive defrost", preparing_defrost: "Defrost prep.", pause: "Pause" },
    programs: {
      normalHeating: "Normal", normalEnergySaving: "Normal · eco", reducedHeating: "Reduced", reducedEnergySaving: "Reduced · eco",
      comfortHeating: "Comfort", comfortEnergySaving: "Comfort · eco", normalCooling: "Normal cooling", normalCoolingEnergySaving: "Normal cooling · eco",
      reducedCooling: "Reduced cooling", reducedCoolingEnergySaving: "Reduced cooling · eco", comfortCooling: "Comfort cooling",
      comfortCoolingEnergySaving: "Comfort cooling · eco", fixed: "Fixed", forcedLastFromSchedule: "Extended", frostprotection: "Frost protection", standby: "Standby",
    },
    dhw: { efficient: "Eco", efficient_with_min_comfort: "Eco + comfort", off: "Off", comfort: "Comfort", eco: "Eco" },
    modes: { heating: "Floor heating", dhw: "DHW heating", cooling: "Cooling", defrost: "Defrost", circulation: "Circulation", standby: "Standby", off: "Off" },
  },
  de: {
    phases: { off: "Aus", ready: "Bereit", preparing: "Vorbereitung", heating: "Heizen", cooling: "Kühlen", defrost: "❄️ Abtauen", passive_defrost: "❄️ Passives Abtauen", preparing_defrost: "❄️ Abtauen wird vorbereitet", pause: "Pause" },
    programs: {},
    dhw: { efficient: "Eco", off: "Aus", comfort: "Komfort", eco: "Eco" },
    modes: { heating: "🔥 Heizen", dhw: "🚿 Warmwasser wird erwärmt", cooling: "Kühlen", defrost: "❄️ Abtauen", circulation: "🔄 Nur Umwälzen", standby: "✅ Bereit", off: "Aus" },
  },
};

const VC_MODES = {
  heating:     { label: "Chauffage plancher", color: "#ff8a3d" },
  dhw:         { label: "Production ECS",     color: "#ff5252" },
  cooling:     { label: "Rafraîchissement",   color: "#3ddcff" },
  defrost:     { label: "Dégivrage",          color: "#cfe8ff" },
  circulation: { label: "Circulation",        color: "#8ea4bd" },
  standby:     { label: "Veille",             color: "#7d8794" },
  off:         { label: "Arrêt",              color: "#5d6570" },
};

const C = {
  suction: "#5ac8fa", hot: "#ff6b3d", liquid: "#ffad42", exp: "#3f8cff",
  floorSup: "#ff8a3d", floorRet: "#ffc46b", tankSup: "#ff4d4d", tankRet: "#ff9f80",
  coolSup: "#3ddcff", coolRet: "#8fd0ff", neuSup: "#93a9c2", neuRet: "#71859b", defSup: "#a9cdf2", defRet: "#7fa7d1",
  airCold: "#64b5f6", airWarm: "#ffa36b", airNeutral: "#c9d6e3",
};

/* ------------------------------------------------------------------------------------------ */
/*  Helpers SVG                                                                                */
/* ------------------------------------------------------------------------------------------ */
const pipe = (id, d, cls = "") =>
  `<g class="pipe ${cls}" id="${id}"><path class="pb" d="${d}"/><path class="pg" d="${d}"/><path class="pc" d="${d}"/><path class="pf" d="${d}"/></g>`;

function serpV(cx, x1, x2, y0, y1, n, topY, botY) {
  // serpentin vertical (runs horizontaux) pour échangeurs
  const sp = (y1 - y0) / n, r = sp / 2;
  let d = `M${cx} ${topY} V${y0} H${x2}`;
  let right = true;
  for (let i = 0; i < n; i++) {
    d += right ? ` a${r} ${r} 0 0 1 0 ${sp}` : ` a${r} ${r} 0 0 0 0 ${sp}`;
    d += i < n - 1 ? ` H${right ? x1 : x2}` : ` H${cx}`;
    right = !right;
  }
  return d + ` V${botY}`;
}

function flake(x, y, s = 1) {
  const l = 7 * s;
  let p = "";
  for (let a = 0; a < 180; a += 60) {
    const r = (a * Math.PI) / 180, dx = Math.cos(r) * l, dy = Math.sin(r) * l;
    p += `M${(x - dx).toFixed(1)} ${(y - dy).toFixed(1)}L${(x + dx).toFixed(1)} ${(y + dy).toFixed(1)}`;
  }
  return p;
}

function lerpColor(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) + ((((pb >> 16) & 255) - ((pa >> 16) & 255)) * t));
  const g = Math.round(((pa >> 8) & 255) + ((((pb >> 8) & 255) - ((pa >> 8) & 255)) * t));
  const bl = Math.round((pa & 255) + (((pb & 255) - (pa & 255)) * t));
  return "#" + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
}
function tempColor(t) {
  const st = [[15, "#3d7bff"], [30, "#8f6bff"], [40, "#e0609a"], [48, "#ff7a45"], [58, "#ff4b2b"]];
  if (t == null || isNaN(t)) return "#8f6bff";
  if (t <= st[0][0]) return st[0][1];
  for (let i = 1; i < st.length; i++) {
    if (t <= st[i][0]) return lerpColor(st[i - 1][1], st[i][1], (t - st[i - 1][0]) / (st[i][0] - st[i - 1][0]));
  }
  return st[st.length - 1][1];
}
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* Courbes de saturation (pression absolue en bar) — CoolProp, pas de 5 K, interpolation en ln(P) */
const VC_REFRIGERANTS = {
  R290: [[-40, 1.111], [-35, 1.372], [-30, 1.678], [-25, 2.034], [-20, 2.445], [-15, 2.916], [-10, 3.453], [-5, 4.06], [0, 4.745],
    [5, 5.511], [10, 6.366], [15, 7.315], [20, 8.365], [25, 9.521], [30, 10.79], [35, 12.179], [40, 13.694], [45, 15.343],
    [50, 17.133], [55, 19.072], [60, 21.168], [65, 23.43], [70, 25.868], [75, 28.493], [80, 31.319]],
};
function satT(table, pAbs) { // pression absolue -> température de saturation
  if (pAbs == null || !(pAbs > 0)) return null;
  const lp = Math.log(pAbs);
  let i = 1;
  while (i < table.length - 1 && pAbs > table[i][1]) i++;
  const [t0, p0] = table[i - 1], [t1, p1] = table[i];
  return t0 + ((lp - Math.log(p0)) * (t1 - t0)) / (Math.log(p1) - Math.log(p0));
}
function satP(table, t) { // température -> pression absolue de saturation
  if (t == null || isNaN(t)) return null;
  let i = 1;
  while (i < table.length - 1 && t > table[i][0]) i++;
  const [t0, p0] = table[i - 1], [t1, p1] = table[i];
  return Math.exp(Math.log(p0) + ((t - t0) * (Math.log(p1) - Math.log(p0))) / (t1 - t0));
}

/* ------------------------------------------------------------------------------------------ */
/*  SVG statique                                                                               */
/* ------------------------------------------------------------------------------------------ */
function buildSVG(t = (k) => k) {
  const evapCoil = serpV(395, 384, 406, 216, 354, 10, 205, 365);
  const condCoil = serpV(640, 629, 651, 216, 354, 10, 205, 365);
  const tankCoil = "M990 195 H1085 a12.5 12.5 0 0 1 0 25 H1015 a12.5 12.5 0 0 0 0 25 H1085 a12.5 12.5 0 0 1 0 25 H1015 a12.5 12.5 0 0 0 0 25 H1085 a12.5 12.5 0 0 1 0 25 H990";
  const floorCoil = "M985 540 H1130 a10 10 0 0 1 0 20 H1010 a10 10 0 0 0 0 20 H1130 a10 10 0 0 1 0 20 H985";

  let blades = "";
  for (let i = 0; i < 5; i++) {
    blades += `<path transform="rotate(${i * 72})" d="M0 -6 C10 -14 22 -40 8 -52 C-6 -58 -14 -34 -6 -10 Z"/>`;
  }
  let grille = "";
  for (let y = 222; y <= 350; y += 8) grille += `<line x1="241" y1="${y}" x2="255" y2="${y}"/>`;

  const bubbles = [[1025, 0], [1048, 0.7], [1072, 1.3], [1092, 0.4], [1036, 1.9], [1082, 2.4], [1058, 1.6]]
    .map(([x, d], i) => `<circle class="bub" cx="${x}" cy="${330 - (i % 3) * 6}" r="${2.2 + (i % 3) * 0.8}" style="animation-delay:${d}s"/>`).join("");

  const waves = [0, 1, 2].map((i) =>
    `<path class="wave" style="animation-delay:${i * 0.8}s" d="M1012 ${512} q10 -7 20 0 t20 0 t20 0 t20 0 t20 0 t20 0"/>`).join("");

  const flakesFloor = [[1030, 0], [1070, 1.1], [1110, 0.5], [1050, 1.7], [1095, 2.2]]
    .map(([x, d]) => `<path class="cf" style="animation-delay:${d}s" d="${flake(x, 488, 0.7)}"/>`).join("");

  const ice = [[115, 218, 1], [250, 226, 0.8], [118, 352, 0.9], [246, 350, 1.1], [180, 212, 0.7], [210, 360, 0.6], [140, 286, 0.6]]
    .map(([x, y, s], i) => `<path class="ice" style="animation-delay:${i * 0.35}s" d="${flake(x, y, s)}"/>`).join("");

  const arrows = [255, 285, 315].map((y, i) =>
    `<g class="arr"><path d="M46 ${y} H78"/><path d="M70 ${y - 7} L80 ${y} L70 ${y + 7}"/></g>`).join("");

  return `
<svg viewBox="0 0 1240 660" xmlns="http://www.w3.org/2000/svg" id="svg" role="img" aria-label="${t("aria")}">
  <defs>
    <linearGradient id="gUnit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4b5462"/><stop offset="1" stop-color="#2a3039"/></linearGradient>
    <radialGradient id="gFan" cx="0.5" cy="0.5" r="0.5"><stop offset="0.55" stop-color="#14171c"/><stop offset="1" stop-color="#232830"/></radialGradient>
    <linearGradient id="gTank" x1="0" y1="0" x2="0" y2="1">
      <stop id="ts1" offset="0" stop-color="#ff5a3c"/><stop id="ts2" offset="0.45" stop-color="#ff7a45"/>
      <stop id="ts3" offset="0.72" stop-color="#9a5cff"/><stop id="ts4" offset="1" stop-color="#3d7bff"/>
    </linearGradient>
    <linearGradient id="gGloss" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.18" stop-color="#fff" stop-opacity="0.22"/>
      <stop offset="0.32" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.25"/>
    </linearGradient>
    <linearGradient id="gHx" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#20252c"/><stop offset="1" stop-color="#2b313a"/></linearGradient>
    <clipPath id="cTank"><rect x="998" y="78" width="114" height="334" rx="57"/></clipPath>
  </defs>

  <!-- ===== Unité extérieure ===== -->
  <g id="air" class="clickable" data-e="outside_temp">
    <path class="thermo" d="M62 170 v22 a7 7 0 1 0 8 0 v-22 a4 4 0 0 0 -8 0z"/>
    <circle class="thermo-bulb" cx="66" cy="198" r="4"/>
    <text id="t_out" class="lbl" x="66" y="156" text-anchor="middle">—</text>
    <g id="arrows">${arrows}</g>
  </g>

  <g id="unit" class="clickable" data-e="power">
    <rect x="95" y="200" width="170" height="170" rx="16" fill="url(#gUnit)" stroke="#5d6775" stroke-width="2"/>
    <rect x="101" y="204" width="158" height="6" rx="3" fill="#ffffff" opacity=".08"/>
    <circle cx="166" cy="285" r="64" fill="url(#gFan)" stroke="#5d6775" stroke-width="2"/>
    <circle id="fanring" cx="166" cy="285" r="64" fill="none" stroke-width="3"/>
    <g transform="translate(166 285)">
      <g id="fan" class="fan">
        <circle r="58" fill="transparent"/>
        ${blades}
        <circle r="11" class="hub"/>
      </g>
    </g>
    <rect x="236" y="214" width="24" height="142" rx="5" fill="#1f242b" stroke="#5d6775" stroke-width="1.5"/>
    <g class="grille">${grille}</g>
    <rect x="112" y="370" width="30" height="8" rx="2" fill="#3a414b"/><rect x="218" y="370" width="30" height="8" rx="2" fill="#3a414b"/>
    <rect id="frost" x="95" y="200" width="170" height="170" rx="16" fill="#dff1ff"/>
    <g id="iceg">${ice}</g>
    <text id="t_power" class="lbl" x="180" y="410" text-anchor="middle">—</text>
    <text id="t_fan" class="sub" x="180" y="434" text-anchor="middle"></text>
  </g>

  <!-- ===== Circuit primaire (air / évaporateur) ===== -->
  ${pipe("a_in", "M265 265 H372")}
  ${pipe("a_out", "M372 305 H265")}
  <text id="t_prim" class="sub clickable" data-e="primary_supply" x="318" y="250" text-anchor="middle"></text>

  <!-- ===== Circuit frigorifique ===== -->
  ${pipe("r_suc", "M395 205 V130 H489")}
  ${pipe("r_hot", "M545 130 H640 V205")}
  ${pipe("r_liq", "M640 365 V440 H532")}
  ${pipe("r_exp", "M502 440 H395 V365")}

  <g id="evap" class="hx clickable" data-e="primary_supply">
    <rect x="372" y="205" width="46" height="160" rx="12" fill="url(#gHx)" stroke="#3f8cff" stroke-width="2.5" class="hxr"/>
    ${pipe("c_evap", evapCoil, "coil")}
  </g>
  <g id="cond" class="hx clickable" data-e="secondary_supply">
    <rect x="617" y="205" width="46" height="160" rx="12" fill="url(#gHx)" stroke="#ff6b3d" stroke-width="2.5" class="hxr"/>
    ${pipe("c_cond", condCoil, "coil")}
  </g>

  <g id="comp" class="clickable" data-e="compressor_phase">
    <circle id="compglow" cx="517" cy="130" r="34"/>
    <circle cx="517" cy="130" r="28" fill="#1d2228" stroke="#68727f" stroke-width="2.5" id="compring"/>
    <g id="compbody">
      <rect x="504" y="114" width="26" height="32" rx="8" fill="#3b434e" stroke="#9aa5b1" stroke-width="1.6"/>
      <path d="M504 124 H530 M504 136 H530" stroke="#9aa5b1" stroke-width="1.4"/>
    </g>
  </g>
  <text id="t_cin" class="sub" x="470" y="112" text-anchor="end"></text>
  <text id="t_cout" class="sub" x="566" y="112" text-anchor="start"></text>
  <text id="t_cp" class="sub" x="566" y="90" text-anchor="start"></text>
  <text id="t_mod" class="lbl" x="517" y="194" text-anchor="middle"></text>
  <text id="t_phase" class="sub" x="517" y="216" text-anchor="middle"></text>

  <g id="expv">
    <rect id="expbox" x="502" y="425" width="30" height="30" rx="5" fill="#1d2228" stroke="#68727f" stroke-width="2.2"/>
    <path d="M508 431 L526 449 M526 431 L508 449" stroke="#9aa5b1" stroke-width="2.2" stroke-linecap="round"/>
  </g>
  <text id="t_liq" class="sub" x="517" y="484" text-anchor="middle"></text>
  <g class="xp">${["suc", "dis", "liq", "exp"].map((k) => `
    <g id="tag_${k}" class="tag clickable"><path class="ld"/><circle class="ldot" r="4.5"/><rect class="tb" rx="9"/>
      <text class="tt"></text><text class="tv1"></text><text class="tv2"></text><text class="tv3"></text></g>`).join("")}
  </g>

  <!-- ===== Circuit eau ===== -->
  ${pipe("w_ret", "M740 320 H663")}
  ${pipe("w_tret", "M990 320 H740")}
  ${pipe("w_fret", "M985 600 H740 V320")}
  ${pipe("w_out", "M663 250 H738")}
  ${pipe("w_pv", "M782 250 H836")}
  ${pipe("w_tsup", "M850 236 V195 H990")}
  ${pipe("w_fsup", "M850 264 V540 H985")}

  <text id="t_sec" class="sub clickable" data-e="secondary_supply" x="701" y="285" text-anchor="middle"></text>
  <text id="t_dt" class="sub" x="701" y="350" text-anchor="middle"></text>

  <g id="pump" class="clickable" data-e="circulation_pump">
    <rect x="752" y="219" width="16" height="9" rx="2" fill="#3b434e" stroke="#68727f" stroke-width="1.5"/>
    <circle cx="760" cy="250" r="22" fill="#1d2228" stroke="#68727f" stroke-width="2.5" id="pumpring"/>
    <g transform="translate(760 250)"><g id="imp" class="fan"><circle r="17" fill="transparent"/><circle r="17" fill="none" class="impring"/></g></g>
    <path d="M753 240 L771 250 L753 260 Z" id="pumptri"/>
  </g>
  <text id="t_flow" class="sub clickable" data-e="flow" x="760" y="206" text-anchor="middle"></text>

  <g id="valve">
    <path id="v_top" d="M838 236 H862 L850 250 Z"/>
    <path id="v_bot" d="M838 264 H862 L850 250 Z"/>
    <path id="v_in" d="M836 239 V261 L850 250 Z"/>
    <path d="M850 250 H872" stroke="#68727f" stroke-width="2"/>
    <rect x="872" y="240" width="20" height="20" rx="4" fill="#1d2228" stroke="#68727f" stroke-width="2"/>
    <circle id="v_led" cx="882" cy="250" r="4"/>
  </g>

  <!-- ===== Ballon ECS ===== -->
  <g id="tank" class="clickable" data-e="water_heater">
    <path d="M1055 70 V48" stroke="#5d6775" stroke-width="5"/>
    <rect x="1043" y="12" width="24" height="38" rx="12" fill="#3f8cff" stroke="#8fb8ff" stroke-width="1.5" id="vessel"/>
    <path d="M1120 140 H1180" class="dhwpipe hotp"/><path d="M1168 133 L1178 140 L1168 147" class="dhwarrow hotp"/>
    <path d="M1180 380 H1120" class="dhwpipe coldp"/><path d="M1132 373 L1122 380 L1132 387" class="dhwarrow coldp"/>
    <rect x="990" y="70" width="130" height="350" rx="65" fill="#20252c" stroke="#76808d" stroke-width="4" id="tankshell"/>
    <rect x="998" y="78" width="114" height="334" rx="57" fill="url(#gTank)" id="tankfill"/>
    <g clip-path="url(#cTank)" id="bubbles">${bubbles}</g>
    ${pipe("c_tank", tankCoil, "coil tankcoil")}
    <rect x="998" y="78" width="114" height="334" rx="57" fill="url(#gGloss)" pointer-events="none"/>
    <rect x="1012" y="420" width="16" height="12" rx="2" fill="#3a414b"/><rect x="1082" y="420" width="16" height="12" rx="2" fill="#3a414b"/>
    <circle cx="1120" cy="258" r="5" fill="#e6e9ee"/><path d="M1125 258 H1142" stroke="#9aa3ad" stroke-width="1.5"/>
  </g>
  <text id="t_press" class="sub clickable" data-e="pressure" x="1076" y="37" text-anchor="start"></text>
  <text id="t_dhw" class="big clickable" data-e="dhw_temp" x="1190" y="264" text-anchor="middle">—</text>
  <text id="t_dhwt" class="sub clickable" data-e="dhw_target" x="1190" y="288" text-anchor="middle"></text>
  <text id="t_dhwm" class="sub clickable" data-e="dhw_mode" x="1055" y="454" text-anchor="middle"></text>

  <!-- ===== Plancher chauffant ===== -->
  <g id="floor" class="clickable" data-e="climate">
    <g id="waves">${waves}</g>
    <g id="cflakes">${flakesFloor}</g>
    <rect x="985" y="522" width="165" height="96" rx="14" fill="#1b1f25" stroke="#5d6775" stroke-width="2" id="floorbox"/>
    ${pipe("c_floor", floorCoil, "coil floorcoil")}
  </g>
  <text id="t_sup" class="sub clickable" data-e="supply_temp" x="918" y="530" text-anchor="middle"></text>
  <text id="t_ret" class="sub clickable" data-e="return_temp" x="918" y="626" text-anchor="middle"></text>

  <g id="room" class="clickable" data-e="climate">
    <path id="house" class="house" d="M864 420 L921 374 L978 420 V482 H864 Z"/>
    <path class="chim" d="M952 395 V381 H962 V403"/>
    <text id="t_room" class="lbl" x="921" y="447" text-anchor="middle">—</text>
    <text id="t_roomt" class="sub" x="921" y="470" text-anchor="middle"></text>
    <text id="t_prog" class="sub" x="921" y="504" text-anchor="middle"></text>
  </g>
  <g id="dew" class="clickable" data-e="humidity">
    <rect id="dewbox" x="988" y="430" width="162" height="60" rx="12"/>
    <path class="drop" d="M1006 444 C1000 453 997 458 997 463 a9 9 0 0 0 18 0 C1015 458 1012 453 1006 444 Z"/>
    <text id="t_dew" class="dewv" x="1023" y="457"></text>
    <text id="t_dewm" class="dewm" x="1023" y="479"></text>
  </g>
  <text id="t_tsup" class="sub clickable" data-e="supply_temp" x="922" y="183" text-anchor="middle"></text>
  <text id="t_tret" class="sub clickable" data-e="return_temp" x="935" y="344" text-anchor="middle"></text>
</svg>`;
}

/* ------------------------------------------------------------------------------------------ */
/*  Styles                                                                                     */
/* ------------------------------------------------------------------------------------------ */
const VC_CSS = `
:host{display:block}
ha-card{display:block;overflow:hidden;background:var(--vc-bg,radial-gradient(120% 90% at 30% 0%,#1f232a 0%,#15181c 60%,#121417 100%));
  color:#e6e9ee;border-radius:var(--ha-card-border-radius,16px);border:1px solid rgba(255,255,255,.06);
  font-family:var(--ha-font-family-body,var(--paper-font-body1_-_font-family,Roboto,system-ui,sans-serif))}
.hdr{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 18px 4px;flex-wrap:wrap}
.name{font-size:17px;font-weight:600;letter-spacing:.2px}
.subt{font-size:12.5px;color:#9aa3ad;margin-top:2px}
.chips{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.pill{display:inline-flex;align-items:center;gap:8px;padding:6px 12px 6px 10px;border-radius:999px;font-size:13px;font-weight:600;
  background:color-mix(in srgb,var(--mc,#7d8794) 16%,transparent);color:var(--mc,#7d8794);border:1px solid color-mix(in srgb,var(--mc) 35%,transparent);transition:all .5s}
.pill .dot{width:8px;height:8px;border-radius:50%;background:var(--mc);box-shadow:0 0 0 0 var(--mc)}
.pill.live .dot{animation:ping 1.8s ease-out infinite}
@keyframes ping{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--mc) 70%,transparent)}100%{box-shadow:0 0 0 9px transparent}}
.badge{font-size:11.5px;font-weight:600;padding:4px 9px;border-radius:999px;background:rgba(255,255,255,.06);color:#c9d1da;border:1px solid rgba(255,255,255,.08);display:none}
.badge.show{display:inline-block}
.badge.rod{color:#ff8a80;border-color:rgba(255,82,82,.45);background:rgba(255,82,82,.14);font-weight:700}
.xbtn{font:600 11.5px inherit;font-family:inherit;padding:4px 10px;border-radius:999px;cursor:pointer;background:transparent;color:#9aa3ad;border:1px dashed rgba(255,255,255,.18);transition:all .2s}
.xbtn:hover{color:#e6e9ee}.xbtn[aria-pressed="true"]{color:#c9b3ff;border:1px solid rgba(201,179,255,.45);background:rgba(201,179,255,.1)}
.xbtn:focus-visible{outline:2px solid #c9b3ff;outline-offset:2px}
.opt #b_xp,.opt .badge{display:none!important}
.xp{display:none}.expert .xp{display:inline}

.expert:not(.narrow) #t_cin,.expert:not(.narrow) #t_cout,.expert:not(.narrow) #t_cp,.expert:not(.narrow) #t_liq{display:none}
.tag .tb{fill:rgba(20,22,28,.94);stroke:rgba(201,179,255,.42);stroke-width:1.3}
.tag .ld{stroke:#c9b3ff;stroke-width:1.6;stroke-dasharray:3 3;fill:none;opacity:.8}
.tag .ldot{fill:#16191d;stroke:#c9b3ff;stroke-width:2}
.tag text{stroke-width:0;paint-order:normal}
.tag .tt{fill:#c9b3ff;font-size:11.5px;font-weight:600;letter-spacing:1px}
.tag .tv1,.tag .tv2,.tag .tv3{fill:#e6e9ee;font-size:14.5px}
.tag .dim{fill:#9aa3ad}
.tag.hide{display:none}
.xpanel{display:none;padding:0 14px 14px}.expert .xpanel{display:block}
.xph{font-size:11.5px;color:#c9b3ff;text-transform:uppercase;letter-spacing:.8px;margin:2px 2px 8px;display:flex;align-items:center;gap:8px}
.xph::after{content:"";flex:1;height:1px;background:rgba(201,179,255,.18)}
.xpanel .tiles{padding:0}
.xpanel .ts{white-space:normal;line-height:1.3}
.xpanel .tile{border-color:rgba(201,179,255,.14);background:rgba(201,179,255,.04)}
.tile.hide{display:none}
.apanel{display:none;padding:0 14px 14px}.apanel.show{display:block}
.aph{font-size:11.5px;color:#9fd3c7;text-transform:uppercase;letter-spacing:.8px;margin:2px 2px 8px;display:flex;align-items:center;gap:8px}
.aph::after{content:"";flex:1;height:1px;background:rgba(159,211,199,.18)}
.arow{display:flex;align-items:flex-start;gap:12px;padding:11px 12px;margin-bottom:8px;border-radius:12px;background:rgba(255,255,255,.03);
  border:1px solid rgba(255,255,255,.06);border-left:3px solid var(--ac,#7d8794);transition:border-color .4s}
.arow.hide{display:none}
.aico{width:22px;height:22px;flex:none;margin-top:1px;fill:none;stroke:var(--ac,#7d8794);stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.amain{flex:1;min-width:0;cursor:pointer}
.at{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.an{font-size:14px;font-weight:600;color:#e6e9ee}
.ast{font-size:11.5px;font-weight:600;padding:2px 8px;border-radius:999px;color:var(--ac);background:color-mix(in srgb,var(--ac) 14%,transparent);
  border:1px solid color-mix(in srgb,var(--ac) 32%,transparent)}
.ast.off{color:#9aa3ad;background:rgba(255,255,255,.05);border-color:rgba(255,255,255,.1)}
.ast.idle{color:#7fb4d6;background:rgba(127,180,214,.1);border-color:rgba(127,180,214,.3)}
.ast.ok{color:#6fdc8c;background:rgba(111,220,140,.1);border-color:rgba(111,220,140,.3)}
.ast.warn{color:#ffcf70;background:rgba(255,207,112,.1);border-color:rgba(255,207,112,.3)}
.ast.stop{color:#ff9a4d;background:rgba(255,154,77,.12);border-color:rgba(255,154,77,.35)}
.ast.warm{color:#ffb36b;background:rgba(255,179,107,.1);border-color:rgba(255,179,107,.3)}
.ad{font-size:12.5px;color:#c9d1da;margin-top:4px;line-height:1.35}
.ax{font-size:12px;color:#9aa3ad;margin-top:3px;line-height:1.4}
.atog{flex:none;align-self:center;font:600 12px inherit;font-family:inherit;padding:6px 12px;border-radius:999px;cursor:pointer;color:#c9d1da;
  background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.14);transition:all .2s;min-width:84px}
.atog:hover{color:#fff;border-color:rgba(255,255,255,.3)}
.atog[aria-pressed="true"]{color:#9fd3c7;border-color:rgba(159,211,199,.4)}
.atog.confirm{color:#ffcf70;border-color:rgba(255,207,112,.6);background:rgba(255,207,112,.1)}
.atog:focus-visible{outline:2px solid #9fd3c7;outline-offset:2px}
.ahelp{font-size:11.5px;color:#7d8794;margin:2px 2px 0;line-height:1.4}
.narrow .arow{gap:10px;padding:10px}
.narrow .atog{min-width:0;padding:6px 10px}
.st-ok{color:#6fdc8c}.st-warn{color:#ffcf70}.st-bad{color:#ff7a6b}
.badge.warn{color:#ffcf70;border-color:rgba(255,207,112,.3);background:rgba(255,207,112,.08)}
.badge.ice{color:#bfe3ff;border-color:rgba(191,227,255,.3);background:rgba(191,227,255,.08)}
.badge.hot{color:#ff9f80;border-color:rgba(255,120,90,.3);background:rgba(255,120,90,.08)}
.wrap{padding:0 6px}
svg{width:100%;height:auto;display:block}
.lbl{fill:#e6e9ee;font-size:19px;font-weight:500}
.big{fill:#fff;font-size:23px;font-weight:600}
.sub{fill:#b4bcc5;font-size:14.5px}
.narrow .lbl{font-size:calc(12.5px * var(--k,2))}.narrow .big{font-size:calc(13px * var(--k,2))}.narrow .sub{font-size:calc(11.5px * var(--k,2));fill:#d0d6dc}
.narrow text{stroke-width:calc(1.6px * var(--k,2))}
.narrow #t_prim,.narrow #t_sec,.narrow #t_dt,.narrow #t_cin,.narrow #t_cout,.narrow #t_cp,.narrow #t_liq,.narrow #t_phase,.narrow #t_fan,
.narrow #t_dhwt,.narrow #t_dhwm,.narrow #t_press,.narrow #t_prog{visibility:hidden}
.narrow #t_room{font-size:calc(9.5px * var(--k,2))}
.narrow #t_room{font-size:calc(10.5px * var(--k,2))}.narrow #t_roomt{font-size:calc(8.5px * var(--k,2))}
.narrow .tag .tv1,.narrow .tag .tv2,.narrow .tag .tv3{font-size:calc(9.5px * var(--k,2))}.narrow .tag .tt{display:none}
.narrow .tag text{stroke-width:0}
.narrow #t_dhw{transform:translateX(-4px)}
.narrow #t_out{transform:translate(22px,-36px)}.narrow .thermo,.narrow .thermo-bulb{visibility:hidden}
.narrow .tiles{grid-template-columns:repeat(3,1fr);padding:4px 10px 12px}.narrow .tv{font-size:18px}.narrow .tile{padding:8px 10px}.narrow .ts{white-space:normal;line-height:1.3;font-size:11px}
.vnarrow .tiles{grid-template-columns:repeat(2,1fr)}
text{paint-order:stroke;stroke:#16191d;stroke-width:4px;stroke-linejoin:round;font-variant-numeric:tabular-nums}
.clickable{cursor:pointer}
.clickable:hover{filter:brightness(1.18)}

/* tuyaux */
.pipe path{fill:none;stroke-linecap:round;stroke-linejoin:round}
.pipe .pb{stroke:#0f1215;stroke-width:13}
.pipe .pg{stroke:var(--c,transparent);stroke-width:15;opacity:0;transition:opacity .6s,stroke .6s}
.pipe .pc{stroke:#4a525d;stroke-width:7;transition:stroke .6s}
.pipe .pf{stroke:rgba(255,255,255,.9);stroke-width:3;stroke-dasharray:2 18;opacity:0}
.pipe.on .pc{stroke:var(--c)}
.pipe.on .pg{opacity:.22}
.pipe.on .pf{opacity:1;animation:flow var(--spd,1.3s) linear infinite}
.pipe.rev .pf{animation-direction:reverse}
.coil .pb{stroke-width:8}.coil .pg{stroke-width:10}.coil .pc{stroke-width:4;stroke:var(--ci,#4a525d)}.coil .pf{stroke-width:2;stroke-dasharray:1.5 11}
.coil.on .pf{animation-name:flowc}
@keyframes flow{to{stroke-dashoffset:-20}}
@keyframes flowc{to{stroke-dashoffset:-12.5}}
#c_evap{--ci:#3f7fd6}#c_cond{--ci:#d6603b}#c_tank{--ci:#5b6470}#c_floor{--ci:#5b6470}
#c_tank .pb{stroke:#2b2f36}

/* échangeurs */
.hx .hxr{transition:stroke .6s,filter .6s}
.hx.on .hxr{filter:drop-shadow(0 0 6px var(--hc))}

/* unité ext */
.thermo{fill:none;stroke:#9aa3ad;stroke-width:1.8}.thermo-bulb{fill:var(--oc,#64b5f6)}
.arr path{fill:none;stroke:var(--ac,#64b5f6);stroke-width:3.5;stroke-linecap:round;stroke-linejoin:round}
.arr{opacity:.35}
#arrows.on .arr{animation:air 2.4s linear infinite;opacity:1}
#arrows.out{transform:scaleX(-1);transform-box:fill-box;transform-origin:center}
@keyframes air{0%{transform:translateX(-16px);opacity:0}25%{opacity:1}75%{opacity:1}100%{transform:translateX(16px);opacity:0}}
.fan{transform-box:fill-box;transform-origin:center}
#fan path{fill:#59636f;transition:fill .6s}
#fan .hub{fill:#7b8693;transition:fill .6s}
#fan.on{animation:spin var(--fspd,1.4s) linear infinite}
#fan.on path{fill:var(--fc,#6fbf73)}
#fan.on .hub{fill:#e8f5e9}
#fanring{stroke:var(--fc,transparent);opacity:0;transition:opacity .6s}
#unit.on #fanring{opacity:.55}
@keyframes spin{to{transform:rotate(360deg)}}
.grille line{stroke:#5d6775;stroke-width:2}
#frost,#iceg{opacity:0;transition:opacity .8s}
#unit.defrost #frost{opacity:.18}
#unit.defrost #iceg{opacity:1}
.ice{fill:none;stroke:#e8f6ff;stroke-width:2;stroke-linecap:round}
#unit.defrost .ice{animation:twinkle 2.4s ease-in-out infinite}
@keyframes twinkle{0%,100%{opacity:.35}50%{opacity:1}}

/* compresseur */
#compglow{fill:var(--cc,transparent);opacity:0;transform-box:fill-box;transform-origin:center}
#comp.on #compglow{animation:pulse 1.6s ease-in-out infinite}
#comp.on #compring{stroke:var(--cc)}
#comp.on #compbody{animation:vib .18s linear infinite}
@keyframes pulse{0%,100%{opacity:.12;transform:scale(.92)}50%{opacity:.38;transform:scale(1.12)}}
@keyframes vib{0%,100%{transform:translate(0,0)}25%{transform:translate(.7px,-.5px)}75%{transform:translate(-.7px,.5px)}}
#expv.on #expbox{stroke:var(--xc,#ffad42)}

/* pompe & vanne */
#pumptri{fill:#9aa5b1;transition:fill .6s}
#pump.on #pumptri{fill:#fff}
#pump.on #pumpring{stroke:var(--wc)}
.impring{stroke:var(--wc,#68727f);stroke-width:2.5;stroke-dasharray:6 7;opacity:0}
#pump.on .impring{opacity:.9}
#imp.on{animation:spin var(--pspd,1s) linear infinite}
#valve path[id]{fill:#3b434e;stroke:#68727f;stroke-width:1.5;transition:fill .5s,stroke .5s}
#valve.top #v_top,#valve.top #v_in,#valve.bot #v_bot,#valve.bot #v_in{fill:var(--wc);stroke:var(--wc)}
#v_led{fill:#4a525d}#valve.top #v_led,#valve.bot #v_led{fill:var(--wc)}

/* ballon */
#tankshell{transition:stroke .6s,filter .6s}
#tank.charging #tankshell{stroke:#ff8a65;filter:drop-shadow(0 0 10px rgba(255,90,60,.55))}
#tankfill{opacity:.92}
.bub{fill:#fff;opacity:0}
#tank.charging.live .bub{animation:bub 2.8s ease-in infinite}
@keyframes bub{0%{transform:translateY(0);opacity:0}15%{opacity:.7}100%{transform:translateY(-215px);opacity:0}}
.dhwpipe{fill:none;stroke-width:6;stroke-linecap:round}.dhwarrow{fill:none;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.hotp{stroke:#ff5b4a}.coldp{stroke:#4a8dff}
#vessel{transition:fill .5s}

/* point de rosée (mode froid) */
#dew{display:none}.coolmode #dew{display:inline}
.coolmode #t_dhwm{visibility:hidden!important}
#dewbox{fill:rgba(12,20,28,.94);stroke:var(--dc,#7fd6ff);stroke-width:1.8}
.drop{fill:var(--dc,#7fd6ff)}
#dew text{stroke-width:0;paint-order:normal}
.coolmode #cflakes{display:none}
.dewv{fill:#eef6ff;font-size:16px;font-weight:600}.dewm{fill:var(--dc,#7fd6ff);font-size:13px;font-weight:500}
.narrow .dewv{font-size:calc(8.5px * var(--k,2))}.narrow .dewm{font-size:calc(7.5px * var(--k,2))}
.badge.dew{color:var(--dc,#7fd6ff);border-color:color-mix(in srgb,var(--dc,#7fd6ff) 40%,transparent);background:color-mix(in srgb,var(--dc,#7fd6ff) 10%,transparent)}
/* plancher */
.house{fill:rgba(255,255,255,.035);stroke:var(--hc,#9aa3ad);stroke-width:2.2;stroke-linejoin:round;transition:stroke .6s}
.chim{fill:none;stroke:var(--hc,#9aa3ad);stroke-width:2.2;stroke-linejoin:round}
#floorbox{transition:stroke .6s,filter .6s}
#floor.on #floorbox{stroke:var(--flc);filter:drop-shadow(0 0 8px color-mix(in srgb,var(--flc) 55%,transparent))}
.wave{fill:none;stroke:var(--wvc,#ff8a3d);stroke-width:3;stroke-linecap:round;opacity:0}
#floor.heat .wave{animation:rise 2.4s ease-out infinite}
#floor.cool .wave{animation:sink 2.4s ease-in infinite}
@keyframes rise{0%{transform:translateY(0);opacity:0}25%{opacity:.85}100%{transform:translateY(-44px);opacity:0}}
@keyframes sink{0%{transform:translateY(-34px);opacity:0}70%{opacity:.85}100%{transform:translateY(0);opacity:0}}
.cf{fill:none;stroke:#bfefff;stroke-width:1.8;stroke-linecap:round;opacity:0}
#floor.cool .cf{animation:fall 3s linear infinite}
@keyframes fall{0%{transform:translateY(-6px);opacity:0}30%{opacity:.9}100%{transform:translateY(26px);opacity:0}}

/* tuiles */
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:8px;padding:4px 14px 14px}
.tile{background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.06);border-radius:12px;padding:10px 12px;cursor:pointer;transition:background .2s;min-width:0}
.tile:hover{background:rgba(255,255,255,.07)}
.tl{font-size:11.5px;color:#9aa3ad;text-transform:uppercase;letter-spacing:.6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tv{font-size:21px;font-weight:600;margin-top:3px;font-variant-numeric:tabular-nums;white-space:nowrap}
.tv small{font-size:12.5px;font-weight:500;color:#9aa3ad;margin-left:2px}
.ts{font-size:11.5px;color:#9aa3ad;margin-top:2px;white-space:normal;line-height:1.3}
.cop-bar{height:4px;border-radius:2px;background:rgba(255,255,255,.08);margin-top:6px;overflow:hidden}
.cop-bar i{display:block;height:100%;width:0;border-radius:2px;background:linear-gradient(90deg,#ff6b3d,#ffd54f,#6fdc8c);transition:width .8s}
@media (prefers-reduced-motion: reduce){*{animation-duration:0s!important;animation-iteration-count:1!important}}
`;

/* ------------------------------------------------------------------------------------------ */
/*  Carte                                                                                      */
/* ------------------------------------------------------------------------------------------ */
class VitocalCard extends HTMLElement {
  static getStubConfig() { return {}; }

  setConfig(config) {
    this._config = Object.assign(
      { dhw_threshold: 40, max_power: 4500, show_header: true, show_stats: true, entities: {} },
      config || {}
    );
    this._map = null;
    this._dhwLatch = false;
    if (this.shadowRoot) this._applyLayout();
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (!this.shadowRoot) this._build();
    if (first || hass.entities !== this._entsRef) { this._map = null; this._entsRef = hass.entities; }
    this._update();
  }

  getCardSize() { return 9; }
  getGridOptions() { return { columns: 12, min_columns: 6 }; }

  /* ---------- construction ---------- */
  _build() {
    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>${VC_CSS}${VC_OPT_CSS}</style>
      <ha-card>
        <div class="hdr" id="hdr">
          <div class="hname"><div><div class="name" id="h_name"></div><div class="subt" id="h_sub"></div></div>
            <div class="tabs" id="tabs" role="tablist"><button role="tab" data-tab="schema" id="tab_s"></button><button role="tab" data-tab="opt" id="tab_o"></button></div></div>
          <div class="chips">
            <span class="badge ice" id="b_frost">${this._t("b_frost")}</span>
            <span class="badge warn" id="b_cond">${this._t("b_cond")}</span>
            <span class="badge dew" id="b_dew"></span>
            <span class="badge hot" id="b_otc">${this._t("b_otc")}</span>
            <span class="badge rod" id="b_rod"></span>
            <span class="badge rod" id="b_fault">Störung</span>
            <span class="badge" id="b_link">Optolink getrennt</span>
            <button class="xbtn" id="b_xp" aria-pressed="false" title="${this._t("xp_title")}">Expert</button>
            <span class="pill" id="h_mode"><span class="dot"></span><span id="h_mode_t">—</span></span>
          </div>
        </div>
        <div id="v_schema">
        <div class="wrap">${buildSVG((k) => this._t(k))}</div>
        <div class="tiles" id="tiles">
          <div class="tile" data-e="room_temp"><div class="tl">Raum</div><div class="tv" id="k_room">—</div><div class="ts" id="k_room_s"></div></div>
          <div class="tile" data-e="supply_temp"><div class="tl">Vorlauf</div><div class="tv" id="k_vl">—</div><div class="ts" id="k_vl_s"></div></div>
          <div class="tile" data-e="heating_curve_slope"><div class="tl">Heizkurve</div><div class="tv" id="k_hk">—</div><div class="ts">Neigung / Niveau</div></div>
          <div class="tile" data-e="heater1"><div class="tl">${this._t("k_elec")}</div><div class="tv" id="k_pow">—</div><div class="ts" id="k_pow_s"></div></div>
          <div class="tile" data-e="heat_heating_today"><div class="tl">${this._t("k_th")}</div><div class="tv" id="k_th">—</div><div class="ts" id="k_th_s"></div></div>
          <div class="tile" data-e="cop"><div class="tl" id="k_cop_l">${this._t("k_cop")}</div><div class="tv" id="k_cop">—</div><div class="cop-bar"><i id="k_cop_b"></i></div><div class="ts" id="k_cop_s"></div></div>
          <div class="tile" data-e="spf_total"><div class="tl">SCOP</div><div class="tv" id="k_spf">—</div><div class="ts" id="k_spf_s"></div></div>
          <div class="tile" data-e="energy_today"><div class="tl">${this._t("k_today")}</div><div class="tv" id="k_en">—</div><div class="ts" id="k_en_s"></div></div>
          <div class="tile" data-e="compressor_hours"><div class="tl">${this._t("k_comp")}</div><div class="tv" id="k_comp">—</div><div class="ts" id="k_comp_s"></div></div>
          <div class="tile hide" data-e="humidity" id="k_dew_w"><div class="tl">${this._t("dew_title")}</div><div class="tv" id="k_dew">—</div><div class="ts" id="k_dew_s"></div></div>
        </div>
        <div class="xpanel">
          <div class="xph" id="x_head">${this._t("xp_head")}</div>
          <div class="tiles">
            <div class="tile" data-e="overheat" id="x_sh_w"><div class="tl">${this._t("x_sh")}</div><div class="tv" id="x_sh">—</div><div class="ts" id="x_sh_s"></div></div>
            <div class="tile" data-e="subcooling" id="x_sc_w"><div class="tl">${this._t("x_sc")}</div><div class="tv" id="x_sc">—</div><div class="ts" id="x_sc_s"></div></div>
            <div class="tile" data-e="compressor_inlet_pressure" id="x_te_w"><div class="tl">${this._t("x_te")}</div><div class="tv" id="x_te">—</div><div class="ts" id="x_te_s"></div></div>
            <div class="tile" data-e="compressor_outlet_pressure" id="x_tc_w"><div class="tl">${this._t("x_tc")}</div><div class="tv" id="x_tc">—</div><div class="ts" id="x_tc_s"></div></div>
          </div>
        </div>
        <div class="apanel" id="apanel">
          <div class="aph">${this._t("au_head")}</div>
          <div class="arow" id="a_cond">
            <svg class="aico" viewBox="0 0 24 24"><path d="M12 3c3 4.2 6 7.6 6 11.2a6 6 0 0 1-12 0C6 10.6 9 7.2 12 3z"/><path class="aic2" d="M9.2 14.6a2.9 2.9 0 0 0 2.8 2.9"/></svg>
            <div class="amain" data-e="auto_cond_text">
              <div class="at"><span class="an">${this._t("au_cond")}</span><span class="ast" id="a_cond_st"></span></div>
              <div class="ad" id="a_cond_d"></div>
              <div class="ax" id="a_cond_x"></div>
            </div>
            <button class="atog" id="a_cond_b" data-tog="auto_cond_switch"></button>
          </div>
          <div class="arow" id="a_ant">
            <svg class="aico" viewBox="0 0 24 24"><circle cx="12" cy="13" r="7.5"/><path class="aic2" d="M12 9v4l2.6 1.6M9 3h6"/></svg>
            <div class="amain" data-e="auto_ant_text">
              <div class="at"><span class="an">${this._t("au_ant")}</span><span class="ast" id="a_ant_st"></span></div>
              <div class="ad" id="a_ant_d"></div>
              <div class="ax" id="a_ant_x"></div>
            </div>
            <button class="atog" id="a_ant_b" data-tog="auto_ant_switch"></button>
          </div>
          <div class="ahelp">${this._t("au_help")}</div>
        </div>
        </div>
        <div id="v_opt"><div class="obar" id="o_bar"></div><div id="o_body"></div><div class="vtip" id="vtip"></div></div>
      </ha-card>`;
    const xbtn = root.getElementById("b_xp");
    let stored = null;
    try { stored = localStorage.getItem("waermepumpe-card-expert"); } catch (e) { /* stockage indisponible */ }
    this._expert = stored != null ? stored === "1" : !!this._config.expert_mode;
    xbtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      this._expert = !this._expert;
      try { localStorage.setItem("waermepumpe-card-expert", this._expert ? "1" : "0"); } catch (e) { /* ignore */ }
      this._applyLayout(); this._update();
    });
    root.querySelectorAll(".atog").forEach((b) => b.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const k = b.dataset.tog, id = this._eid(k);
      if (!id || !this._hass) return;
      const on = this._on(k);
      // Désactiver la protection condensation = action de sécurité : deuxième clic de confirmation
      if (on && k === "auto_cond_switch" && !b.classList.contains("confirm")) {
        b.classList.add("confirm"); b.textContent = this._t("au_confirm");
        clearTimeout(this._aConfirmT);
        this._aConfirmT = setTimeout(() => { b.classList.remove("confirm"); this._update(); }, 4000);
        return;
      }
      b.classList.remove("confirm"); clearTimeout(this._aConfirmT);
      ((..._a) => Promise.resolve())(id.split(".")[0], on ? "turn_off" : "turn_on", { entity_id: id });
    }));
    root.addEventListener("click", (ev) => {
      const el = ev.composedPath().find((n) => n.dataset && n.dataset.e);
      if (!el || el.closest && el.closest("#v_opt")) return;
      const id = this._eid(el.dataset.e);
      if (!id) return;
      this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: id }, bubbles: true, composed: true }));
    });
    this._applyLayout();
    if (!this._resolved) { this._map = null; }
    this._optInit();
    const card = root.querySelector("ha-card");
    if (window.ResizeObserver) {
      this._ro = new ResizeObserver((ent) => {
        const w = ent[0].contentRect.width;
        const narrow = w > 0 && w < 640;
        card.classList.toggle("narrow", narrow);
        card.classList.toggle("vnarrow", w > 0 && w < 360);
        this._k = 1240 / Math.max(w - 12, 200);
        card.style.setProperty("--k", this._k.toFixed(3));
        if (narrow !== this._narrow || (narrow && Math.abs((this._kPrev || 0) - this._k) > 0.15)) { this._narrow = narrow; this._kPrev = this._k; this._update(); }
      });
      this._ro.observe(card);
    }
  }

  _applyLayout() {
    const r = this.shadowRoot;
    r.getElementById("hdr").style.display = this._config.show_header === false ? "none" : "";
    r.getElementById("tiles").style.display = this._config.show_stats === false ? "none" : "";
    r.getElementById("h_name").textContent = this._config.title != null ? this._config.title : this._hass ? this._t("default_title") : "";
    const xb = r.getElementById("b_xp");
    if (xb) {
      xb.style.display = this._config.show_expert_toggle === false ? "none" : "";
      if (this._config.show_expert_toggle === false) this._expert = !!this._config.expert_mode;
      xb.setAttribute("aria-pressed", this._expert ? "true" : "false");
      r.querySelector("ha-card").classList.toggle("expert", !!this._expert);
    }
  }

  /* ---------- résolution des entités ---------- */
  _resolveAll() {
    const hass = this._hass, cfg = this._config.entities || {}, map = {};
    let disc = {};
    if (hass.entities) {
      const devFilter = this._config.device_id;
      for (const [eid, e] of Object.entries(hass.entities)) {
        if (e.platform !== "vicare") continue;
        if (devFilter && e.device_id !== devFilter) continue;
        const dom = eid.split(".")[0];
        if (dom === "climate" || dom === "water_heater") { (disc[dom] = disc[dom] || []).push(eid); continue; }
        if (e.translation_key) (disc[dom + ":" + e.translation_key] = disc[dom + ":" + e.translation_key] || []).push(eid);
      }
    }
    const exists = (id) => id && hass.states[id] !== undefined;
    const keys = new Set([...Object.keys(VC_DEFAULTS), ...Object.keys(cfg)]);
    for (const k of keys) {
      if (k in cfg) { map[k] = cfg[k] || null; continue; }           // surcharge explicite (null/false = masqué)
      const def = [].concat(VC_DEFAULTS[k] || []).find(exists); // une valeur par défaut peut être une liste : la première qui existe
      if (def) { map[k] = def; continue; }
      const d = VC_DISCOVERY[k];
      if (d) {
        let found = null;
        if (!d[1]) found = (disc[d[0]] || []).find(exists);
        else for (const tk of d[1]) { found = (disc[d[0] + ":" + tk] || []).find(exists); if (found) break; }
        map[k] = found || null;
      } else map[k] = null;
    }
    this._map = map;
  }
  _eid(k) { if (!this._map) this._resolveAll(); return this._map[k] || null; }
  _st(k) { const id = this._eid(k); return id ? this._hass.states[id] : undefined; }
  _s(k) { const s = this._st(k); return s && s.state !== "unavailable" && s.state !== "unknown" ? s.state : null; }
  _n(k) { const v = parseFloat(this._s(k)); return isNaN(v) ? null : v; }
  _on(k) { return this._s(k) === "on"; }
  _unit(k) { const s = this._st(k); return (s && s.attributes.unit_of_measurement) || ""; }
  _nId(id) { const s = id && this._hass.states[id]; const v = s ? parseFloat(s.state) : NaN; return isNaN(v) ? null : v; }
  // pièces utilisées pour le point de rosée : [{name, temp, hum}]
  _dewRooms() {
    const cfg = this._config, out = [];
    const rt = this._eid("room_temp"), rh = this._eid("humidity");
    if (rt && rh) out.push({ name: this._t("living"), temp: rt, hum: rh });
    let extra = cfg.dew_rooms;
    if (extra === false) extra = [];
    else if (Array.isArray(extra)) extra = extra.map((r) => ({ name: r.name || r.temperature, temp: r.temperature, hum: r.humidity }));
    else extra = VC_DEW_ROOMS.map(([name, temp, hum]) => ({ name, temp, hum }));
    for (const r of extra) if (r.temp && r.hum && r.temp !== rt) out.push(r);
    return out;
  }
  // point de rosée de la maison = moyenne des pièces, ou maximum (capteur direct prioritaire)
  _dewInfo() {
    const direct = this._n("dew_point");
    const rooms = this._dewRooms().map((r) => {
      const t = this._nId(r.temp), h = this._nId(r.hum);
      return t != null && h != null ? { name: r.name, t, rh: h, td: vcDew(t, h) } : null;
    }).filter((r) => r && r.td != null);
    if (direct != null) return { td: direct, rooms, direct: true };
    if (!rooms.length) return null;
    const w = rooms.reduce((a, b) => (b.td > a.td ? b : a));
    const avg = vcMean(rooms.map((r) => r.td)), rhAvg = vcMean(rooms.map((r) => r.rh));
    if (this._config.dew_method === "max") return { td: w.td, name: w.name, rh: w.rh, rooms, max: w };
    return { td: avg, name: rooms.length > 1 ? this._t("dew_avg", { n: rooms.length }) : w.name, rh: rhAvg, rooms, max: w };
  }

  _f(v, d = 1) {
    if (v == null || isNaN(v)) return null;
    const lang = "de-DE";
    const key = lang + d;
    this._fmts = this._fmts || {};
    if (!this._fmts[key]) this._fmts[key] = new Intl.NumberFormat(lang, { minimumFractionDigits: d, maximumFractionDigits: d });
    return this._fmts[key].format(v);
  }
  _deg() { return this._narrow ? "°" : " °C"; }
  _T(k, d = 1) { const v = this._n(k); return v == null ? null : `${this._f(v, d)}${this._deg()}`; }

  /* ---------- helpers DOM ---------- */
  _$(id) { return this.shadowRoot.getElementById(id); }
  _txt(id, t) { const el = this._$(id); if (!el) return; if (t == null || t === "") { el.style.display = "none"; } else { el.style.display = ""; if (el.textContent !== t) el.textContent = t; } }
  _html(id, h) { const el = this._$(id); if (el && el.innerHTML !== h) el.innerHTML = h; }
  _cls(id, cls, on) { const el = this._$(id); if (el) el.classList.toggle(cls, !!on); }
  _var(id, name, val) { const el = this._$(id); if (el) el.style.setProperty(name, val); }
  _pipe(id, on, color, rev = false, spd) {
    const el = this._$(id); if (!el) return;
    el.classList.toggle("on", !!on); el.classList.toggle("rev", !!rev);
    if (color) el.style.setProperty("--c", color);
    if (spd) el.style.setProperty("--spd", spd);
  }

  /* ---------- état calculé (partagé grande carte / mini) ---------- */
  _computeState() {
    const cfg = this._config;
    const phRaw = (this._s("compressor_phase") || "").toLowerCase();
    const phase = ({ "aus": "off", "vorbereiten": "preparing", "heizen": "heating", "abschaltpause": "pause", "kühlen": "cooling",
      "vorbereitung abtauen": "preparing_defrost", "abtauen": "defrost" })[phRaw] || phRaw;
    let power = this._n("power");
    if (power == null) { const cpw = this._n("compressor_power"); if (cpw != null) power = cpw * 1000; }
    const climate = this._st("climate");
    const ca = (climate && climate.attributes) || {};
    const hvacAction = ca.hvac_action, vMode = ca.active_vicare_mode, prog = ca.active_vicare_program;
    const flow = this._n("flow");
    const sup = this._n("supply_temp"), ret = this._n("return_temp");
    const mod = this._n("compressor_modulation");

    const defrostActive = phase === "defrost";
    const defrostPassive = phase === "passive_defrost";
    const defrostPrep = phase === "preparing_defrost";
    const defrost = defrostActive || defrostPassive || defrostPrep;

    const idlePhases = ["off", "ready", "pause", "passive_defrost", "preparing", "preparing_defrost"];
    const compOn = this._on("compressor") || ["heating", "cooling", "defrost"].includes(phase) ||
      (power != null && power > 150 && !idlePhases.includes(phase));

    const cooling = !defrost && (phase === "cooling" || hvacAction === "cooling" ||
      (compOn && phase !== "heating" && (vMode === "cooling" || (climate && climate.state === "cool"))));

    const pumpOn = this._on("circulation_pump") || (flow != null && flow > 0.02) || this._on("dhw_charging") ||
      compOn || phase === "preparing" || defrostActive;

    // --- détection production ECS (ViCare n'expose pas la vanne 3 voies) ---
    let dhw = false;
    if (this._eid("dhw_active") && this._st("dhw_active")) dhw = this._on("dhw_active");
    else if (this._eid("dhw_charging") && this._st("dhw_charging")) dhw = this._on("dhw_charging");
    else {
      const thr = Number(cfg.dhw_threshold) || 40;
      if (sup != null) this._dhwLatch = this._dhwLatch ? sup >= thr - 3 : sup >= thr;
      dhw = (this._on("one_time_charge") && (compOn || pumpOn)) || this._dhwLatch;
    }
    dhw = dhw && !cooling && !defrost && (compOn || pumpOn);

    const climateOff = climate && climate.state === "off";
    let mode;
    if (defrost) mode = "defrost";
    else if (compOn) mode = cooling ? "cooling" : dhw ? "dhw" : "heating";
    else if (pumpOn) mode = dhw ? "dhw" : "circulation";
    else mode = climateOff && this._s("water_heater") === "off" ? "off" : "standby";

    // --- couleurs eau ---
    const target = dhw ? "tank" : "floor";
    let wSup, wRet;
    if (defrost) { wSup = C.defSup; wRet = C.defRet; }
    else if (!compOn) { wSup = C.neuSup; wRet = C.neuRet; }
    else if (cooling) { wSup = C.coolSup; wRet = C.coolRet; }
    else if (dhw) { wSup = C.tankSup; wRet = C.tankRet; }
    else { wSup = C.floorSup; wRet = C.floorRet; }

    const wSpd = flow != null && flow > 0 ? `${clamp(2.4 - flow * 0.9, 0.55, 2.4).toFixed(2)}s` : compOn ? "1.2s" : "2s";

    let modeLabel = this._lbl("modes", mode);
    if (mode === "defrost") modeLabel = this._lbl("phases", phase);
    if (mode === "circulation" && phase === "preparing") modeLabel = this._t("prep");
    if (mode === "dhw" && !compOn) modeLabel = this._t("dhw_circ");
    if (!compOn && !defrost && (this._on("heater1") || this._on("heater2"))) modeLabel = "⚡ Heizstab heizt";
    let ratio = mod != null ? mod / 100 : power != null ? power / (Number(cfg.max_power) || 4500) : 0.5;
    ratio = clamp(ratio, 0.05, 1);
    const fanOn = (compOn && !defrostActive) || defrostPassive;
    let th = this._n("thermal_power"), thCalc = false;
    if (th != null && this._unit("thermal_power") === "W") th = th / 1000;
    if ((th == null || th <= 0) && compOn && flow != null && flow > 0 && sup != null && ret != null) { th = flow * 1.163 * Math.abs(sup - ret); thCalc = true; }
    let cop = null;
    if (power != null && power > 100 && th != null && th > 0) cop = clamp((th * 1000) / power, 0, 9.9);
    else { const c = this._n("cop"); if (c != null && c > 0) cop = c; }
    return { phase, power, climate, ca, hvacAction, vMode, prog, flow, sup, ret, mod, defrostActive, defrostPassive, defrostPrep, defrost,
      compOn, cooling, pumpOn, dhw, mode, modeLabel, target, wSup, wRet, wSpd, ratio, fanOn, th, thCalc, cop };
  }

  /* ---------- mise à jour ---------- */
  _update() {
    if (!this._hass || !this.shadowRoot) return;
    if (!this._map) this._resolveAll();
    const cfg = this._config;
    const S = this._computeState();
    const { phase, climate, ca, hvacAction, vMode, prog, flow, sup, ret, mod, defrostActive, defrostPassive, defrostPrep, defrost,
      compOn, cooling, pumpOn, dhw, mode, target, wSup, wRet, wSpd } = S;
    let power = S.power;

    // --- en-tête ---
    const m = VC_MODES[mode];
    const pill = this._$("h_mode");
    pill.style.setProperty("--mc", m.color);
    pill.classList.toggle("live", mode !== "standby" && mode !== "off");
    const modeLabel = S.modeLabel;
    this._txt("h_mode_t", modeLabel);
    const progTxt = prog ? this._lbl("programs", prog) : null;
    const tgt = ca.temperature;
    const subParts = [];
    if (vMode) subParts.push(["heating", "cooling", "heatingCooling", "standby"].includes(vMode) ? this._t("vm_" + vMode) : vMode);
    if (progTxt) subParts.push(progTxt);
    this._txt("h_sub", subParts.join(" · "));
    this._cls("b_frost", "show", this._on("frost_protection"));
    this._cls("b_cond", "show", this._on("condensation_protection") && (cooling || vMode === "cooling" || vMode === "heatingCooling"));
    this._cls("b_otc", "show", this._on("one_time_charge"));
    { const r1 = this._on("heater1"), r2 = this._on("heater2");
      this._txt("b_rod", r1 || r2 ? (r1 && r2 ? "Heizstab Stufe 1 + 2" : r1 ? "Heizstab Stufe 1" : "Heizstab Stufe 2") : "");
      this._cls("b_rod", "show", r1 || r2);
      this._cls("b_fault", "show", this._on("fault"));
      this._cls("b_link", "show", this._eid("link") && this._s("link") !== "on"); }

    // --- extérieur & ventilateur ---
    const tOut = this._n("outside_temp");
    this._txt("t_out", this._T("outside_temp"));
    this._var("air", "--oc", tOut != null && tOut < 3 ? "#9fd4ff" : tOut != null && tOut > 25 ? "#ff8a3d" : "#64b5f6");
    const fanOn = (compOn && !defrostActive) || defrostPassive;
    const airCol = defrostPassive ? C.airNeutral : cooling ? C.airWarm : C.airCold;
    const arrows = this._$("arrows");
    arrows.classList.toggle("on", fanOn);
    arrows.classList.toggle("out", cooling);
    arrows.style.setProperty("--ac", fanOn ? airCol : "#4f5b68");
    let ratio = mod != null ? mod / 100 : power != null ? power / (Number(cfg.max_power) || 4500) : 0.5;
    ratio = clamp(ratio, 0.05, 1);
    const fan = this._$("fan");
    fan.classList.toggle("on", fanOn);
    fan.style.setProperty("--fspd", `${defrostPassive ? 1.8 : (2.4 - 1.9 * ratio).toFixed(2)}s`);
    const fanCol = defrostPassive ? "#bfe3ff" : cooling ? "#ff9f6b" : "#6fdc8c";
    const unit = this._$("unit");
    unit.style.setProperty("--fc", fanCol);
    unit.classList.toggle("on", fanOn);
    unit.classList.toggle("defrost", defrost);
    if (power == null) { const cp = this._n("compressor_power"); if (cp != null) power = cp * 1000; }
    this._txt("t_power", power != null ? `${this._f(power, 0)}${this._narrow ? "" : " "}W` : null);
    this._txt("t_fan", mod != null ? this._t("fan_mod", { m: this._f(mod, 0) }) : fanOn ? this._t("fan_on") : this._t("fan_off"));

    // --- circuit primaire ---
    this._pipe("a_in", fanOn, airCol, false, `${(1.9 - 1.2 * ratio).toFixed(2)}s`);
    this._pipe("a_out", fanOn, airCol, false, `${(1.9 - 1.2 * ratio).toFixed(2)}s`);
    this._txt("t_prim", this._T("primary_supply"));

    // --- circuit frigorifique ---
    const rev = cooling || defrostActive;
    const rOn = compOn;
    const rSpd = `${(1.5 - 0.9 * ratio).toFixed(2)}s`;
    this._pipe("r_suc", rOn, rev ? C.hot : C.suction, rev, rSpd);
    this._pipe("r_hot", rOn, rev ? C.suction : C.hot, rev, rSpd);
    this._pipe("r_liq", rOn, rev ? C.exp : C.liquid, rev, rSpd);
    this._pipe("r_exp", rOn, rev ? C.liquid : C.exp, rev, rSpd);
    const evapCol = rev ? C.hot : C.exp, condCol = rev ? C.exp : C.hot;
    this._pipe("c_evap", rOn, evapCol, !rev, rSpd);
    this._pipe("c_cond", rOn, condCol, rev, rSpd);
    this._var("c_evap", "--ci", rev && rOn ? "#d6603b" : "#3f7fd6");
    this._var("c_cond", "--ci", rev && rOn ? "#3f7fd6" : "#d6603b");
    const evap = this._$("evap"), cond = this._$("cond");
    evap.classList.toggle("on", rOn); cond.classList.toggle("on", rOn);
    evap.style.setProperty("--hc", evapCol); cond.style.setProperty("--hc", condCol);
    evap.querySelector(".hxr").setAttribute("stroke", rOn ? evapCol : "#3f7fd6");
    cond.querySelector(".hxr").setAttribute("stroke", rOn ? condCol : "#d6603b");

    const comp = this._$("comp");
    comp.classList.toggle("on", compOn);
    comp.style.setProperty("--cc", cooling ? C.coolSup : defrost ? "#cfe8ff" : dhw ? C.tankSup : "#6fdc8c");
    this._cls("expv", "on", compOn);
    this._var("expv", "--xc", rev ? C.hot : C.liquid);

    this._txt("t_cin", this._T("compressor_inlet_temp"));
    this._txt("t_cout", this._T("compressor_outlet_temp"));
    const cp = this._n("compressor_outlet_pressure");
    this._txt("t_cp", cp != null ? `${this._f(cp, 2)} bar` : null);
    this._txt("t_mod", mod != null ? `${this._f(mod, 0)} %` : compOn && power != null ? `≈${this._f(clamp(ratio * 100, 0, 100), 0)} %` : null);
    this._txt("t_phase", phase ? this._lbl("phases", phase) : null);
    const xp = !!this._expert;
    this._txt("t_liq", this._T("liquid_temp"));

    // --- circuit eau ---
    const wOn = pumpOn;
    const toTank = target === "tank";
    this._pipe("w_out", wOn, wSup, false, wSpd);
    this._pipe("w_pv", wOn, wSup, false, wSpd);
    this._pipe("w_tsup", wOn && toTank, wSup, false, wSpd);
    this._pipe("w_fsup", wOn && !toTank, wSup, false, wSpd);
    this._pipe("w_tret", wOn && toTank, wRet, false, wSpd);
    this._pipe("w_fret", wOn && !toTank, wRet, false, wSpd);
    this._pipe("w_ret", wOn, wRet, false, wSpd);
    this._pipe("c_tank", wOn && toTank, wSup, false, wSpd);
    this._pipe("c_floor", wOn && !toTank, wSup, false, wSpd);
    this._var("c_floor", "--ci", "#5b6470");

    const pump = this._$("pump");
    pump.classList.toggle("on", wOn);
    pump.style.setProperty("--wc", wSup);
    const rot = this._n("pump_rotation");
    const imp = this._$("imp");
    imp.classList.toggle("on", wOn);
    imp.style.setProperty("--pspd", rot != null ? `${clamp(2.2 - rot / 55, 0.35, 2.2).toFixed(2)}s` : flow ? `${clamp(1.6 - flow * 0.6, 0.4, 1.6).toFixed(2)}s` : "1s");
    const fu = this._unit("flow") || "m³/h";
    const flowTxt = flow != null ? `${this._f(flow, flow < 10 ? 2 : 0)} ${fu}` : null;
    this._txt("t_flow", rot != null && flowTxt ? `${flowTxt} · ${this._f(rot, 0)} %` : flowTxt);

    const valve = this._$("valve");
    valve.classList.toggle("top", wOn && toTank);
    valve.classList.toggle("bot", wOn && !toTank);
    valve.style.setProperty("--wc", wSup);

    this._txt("t_sec", this._T("secondary_supply"));
    this._txt("t_dt", sup != null && ret != null && wOn ? `ΔT ${this._f(Math.abs(sup - ret), 1)} K` : null);

    // --- ballon ---
    const tDhw = this._n("dhw_temp");
    const tTgt = this._n("dhw_target") ?? (this._st("water_heater") ? parseFloat(this._st("water_heater").attributes.temperature) : null);
    this._txt("t_dhw", tDhw != null ? `${this._f(tDhw, 1)}${this._deg()}` : "—");
    this._txt("t_dhwt", tTgt != null && !isNaN(tTgt) ? this._t("target", { t: this._f(tTgt, 0) }) : null);
    const dm = this._s("dhw_mode");
    this._txt("t_dhwm", dm ? this._t("dhw_mode_l", { m: this._lbl("dhw", dm) }) : null);
    const hot = tempColor(tDhw);
    const frac = tDhw != null ? clamp((tDhw - 25) / ((tTgt || 55) - 25), 0, 1) : 0.5;
    this._$("ts1").setAttribute("stop-color", hot);
    this._$("ts2").setAttribute("stop-color", hot);
    this._$("ts2").setAttribute("offset", (0.12 + 0.42 * frac).toFixed(2));
    this._$("ts3").setAttribute("offset", (0.42 + 0.4 * frac).toFixed(2));
    this._$("ts3").setAttribute("stop-color", lerpColor("#9a5cff", hot, 0.25));
    const tank = this._$("tank");
    tank.classList.toggle("charging", wOn && toTank);
    tank.classList.toggle("live", compOn);
    const pr = this._n("pressure");
    this._txt("t_press", pr != null ? `${this._f(pr, 1)} bar` : null);
    this._$("vessel").setAttribute("fill", pr != null && (pr < 0.8 || pr > 2.5) ? "#ff9f43" : "#3f8cff");

    // --- plancher ---
    const floor = this._$("floor");
    const fOn = wOn && !toTank;
    floor.classList.toggle("on", fOn);
    floor.classList.toggle("heat", fOn && compOn && !cooling && !defrost);
    floor.classList.toggle("cool", fOn && compOn && cooling);
    floor.style.setProperty("--flc", wSup);
    floor.style.setProperty("--wvc", cooling ? "#7fe3ff" : "#ff9a4d");
    const supTxt = sup != null ? `${this._f(sup, 1)}${this._deg()}` : null, retTxt = ret != null ? `${this._f(ret, 1)}${this._deg()}` : null;
    const tankLbl = wOn && toTank;
    this._txt("t_sup", tankLbl ? null : supTxt);
    this._txt("t_ret", tankLbl ? null : retTxt);
    this._txt("t_tsup", tankLbl ? supTxt : null);
    this._txt("t_tret", tankLbl ? retTxt : null);

    const room = this._n("room_temp") ?? (ca.current_temperature != null ? Number(ca.current_temperature) : null);
    this._txt("t_room", room != null ? `${this._f(room, 1)}${this._deg()}` : "—");
    const tgtTxt = tgt != null ? this._f(Number(tgt), tgt % 1 ? 1 : 0) : null;
    this._txt("t_roomt", tgtTxt != null ? (this._narrow ? `→ ${tgtTxt}°` : this._t("setpoint", { t: tgtTxt })) : null);
    const dRoom = room != null && tgt != null ? room - Number(tgt) : null;
    this._var("room", "--hc", dRoom == null ? "#9aa3ad" : dRoom > 0.5 ? "#ff9a4d" : dRoom < -0.5 ? "#64b5f6" : "#6fdc8c");
    this._txt("t_prog", progTxt);

    // --- point de rosée (mode rafraîchissement) ---
    const coolMode = cooling || vMode === "cooling" || (climate && climate.state === "cool");
    this.shadowRoot.querySelector("ha-card").classList.toggle("coolmode", !!coolMode);
    const dew = coolMode ? this._dewInfo() : null;
    this._cls("b_dew", "show", !!dew);
    this._cls("k_dew_w", "hide", !dew);
    if (dew) {
      const mSafe = Number(cfg.dew_margin ?? 2);
      const margin = cooling && wOn && sup != null ? sup - dew.td : null;
      const st = margin == null ? "none" : margin < 0 ? "bad" : margin < mSafe ? "risk" : margin < mSafe + 1 ? "warn" : "ok";
      const dc = { none: "#7fd6ff", ok: "#6fdc8c", warn: "#ffcf70", risk: "#ff9a4d", bad: "#ff5c5c" }[st];
      const f1 = (v) => this._f(v, 1);
      ["dew", "b_dew", "k_dew_w"].forEach((id) => this._var(id, "--dc", dc));
      this._txt("t_dew", this._narrow ? `${f1(dew.td)}°` : `${this._t("dew_l")} ${f1(dew.td)} °C`);
      this._txt("t_dewm", margin != null
        ? (this._narrow ? `${margin >= 0 ? "+" : ""}${f1(margin)} K` : this._t("dew_margin", { m: f1(margin), s: this._t("dst_" + st) }))
        : dew.rh != null ? `${this._narrow ? "" : `${this._t("hr")} `}${this._f(dew.rh, 0)} %` : null);
      this._txt("b_dew", `${this._t("dew_l")} ${f1(dew.td)} °C${margin != null ? ` · ${this._t("margin_s", { m: f1(margin) })}` : ""}`);
      this._html("k_dew", `${f1(dew.td)}<small>°C</small>`);
      this._txt("k_dew_s", margin != null ? this._t("dew_sub_m", { m: f1(margin), s: f1(sup) })
        : dew.name ? this._t("dew_sub_r", { n: dew.name, h: dew.rh != null ? this._f(dew.rh, 0) : "—" }) : "");
      const tipRooms = (dew.rooms || []).map((r) => `${r.name} : ${f1(r.td)} °C (${this._f(r.t, 1)} °C · ${this._f(r.rh, 0)} %)`).join("\n");
      const dg = this._$("dew"); if (dg) { let tt = dg.querySelector("title"); if (!tt) { tt = document.createElementNS("http://www.w3.org/2000/svg", "title"); dg.prepend(tt); } tt.textContent = tipRooms; }
    }

    // --- tuiles ---
    if (this._config.show_stats !== false) {
      { const r1 = this._on("heater1"), r2 = this._on("heater2"), h1 = this._n("heater1_hours"), h2 = this._n("heater2_hours");
        this._html("k_pow", r1 || r2 ? `<span style="color:#ff6b6b">${r1 && r2 ? "Stufe 1+2" : r1 ? "Stufe 1" : "Stufe 2"}</span>` : "aus");
        this._txt("k_pow_s", h1 != null ? `${this._f(h1, 0)} h · ${this._f(h2, 0)} h` : ""); }

      let th = this._n("thermal_power"), thCalc = false;
      if (th != null) { const u = this._unit("thermal_power"); if (u === "W") th = th / 1000; }
      if ((th == null || th <= 0) && compOn && flow != null && flow > 0 && sup != null && ret != null) { th = flow * 1.163 * Math.abs(sup - ret); thCalc = true; }
      { const wh = this._n("heat_heating_today"), wd = this._n("heat_dhw_today");
        this._html("k_th", wh != null || wd != null ? `${this._f((wh || 0) + (wd || 0), 1)}<small>kWh</small>` : "—");
        this._txt("k_th_s", "live berechnet"); }

      let cop = null;
      if (power != null && power > 100 && th != null && th > 0) cop = clamp((th * 1000) / power, 0, 9.9);
      else { const c = this._n("cop"); if (c != null && c > 0) cop = c; }
      this._html("k_cop", cop != null ? this._f(cop, 1) : `—`);
      this._txt("k_cop_s", cop != null ? "" : "ab 0,3 kWh Strom");
      { const rt = this._n("room_temp"), ra = this._n("normal_temp"), rn = this._n("room_target_normal"), rr = this._n("room_target_reduced");
        this._html("k_room", rt != null ? `${this._f(rt, 1)}<small>°C</small>` : "—");
        const modeTxt = ra != null && rr != null && rn != null && rr !== rn ? (ra === rr ? " · reduziert" : ra === rn ? " · normal" : "") : "";
        this._txt("k_room_s", ra != null ? `Soll ${this._f(ra, 0)} °C${modeTxt}` : "");
        const vl = this._n("supply_temp"), vs = this._n("flow_target"), rl = this._n("return_temp");
        this._html("k_vl", vl != null ? `${this._f(vl, 1)}<small>°C</small>` : "—");
        this._txt("k_vl_s", [vs != null ? `Soll ${this._f(vs, 1)}` : null, rl != null ? `Rück ${this._f(rl, 1)}` : null].filter(Boolean).join(" · "));
        const sl = this._n("heating_curve_slope"), sh = this._n("heating_curve_shift");
        this._html("k_hk", sl != null ? `${this._f(sl, 1)} / ${this._f(sh ?? 0, 0)}` : "—"); }
      this._$("k_cop_b").style.width = cop != null ? `${clamp(cop / 6, 0, 1) * 100}%` : "0%";

      const spf = this._n("spf_total"), sh = this._n("spf_heating"), sd = this._n("spf_dhw");
      this._html("k_spf", spf != null ? this._f(spf, 1) : "—");
      this._txt("k_spf_s", [sh != null ? `${this._t("s_heat")} ${this._f(sh, 1)}` : null, sd != null ? `${this._t("s_dhw")} ${this._f(sd, 1)}` : null].filter(Boolean).join(" · "));

      const kwh = this._n("energy_today");
      const eh = this._n("energy_heating_today"), ed = this._n("energy_dhw_today"), ec = this._n("energy_cooling_today");
      this._html("k_en", kwh != null ? `${this._f(kwh, 1)}<small>kWh</small>` : "—");
      this._txt("k_en_s", "live berechnet");

      const hrs = this._n("compressor_hours"), starts = this._n("compressor_starts");
      this._html("k_comp", hrs != null ? `${this._f(hrs, 0)}<small>h</small>` : "—");
      this._txt("k_comp_s", starts != null ? `${this._t("starts_s", { n: this._f(starts, 0) })}${hrs && starts ? ` · ${this._t("h_per", { v: this._f(hrs / starts, 1) })}` : ""}` : "");
    }
    if (xp) this._updateExpert(compOn, cooling || defrostActive);
    this._txt("k_cop_l", coolMode ? this._t("y_eer") : this._t("k_cop"));
    this._updateAuto(!!coolMode, sup);
  }

  /* ---------- panneau « Automatismes » (package pac_vitocal.yaml) ---------- */
  _updateAuto(coolMode, sup) {
    const show = this._config.show_automations !== false;
    const hasC = show && !!this._st("auto_cond_switch"), hasA = show && !!this._st("auto_ant_switch");
    this._cls("apanel", "show", hasC || hasA);
    this._cls("a_cond", "hide", !hasC);
    this._cls("a_ant", "hide", !hasA);
    if (!hasC && !hasA) return;
    const f1 = (v) => this._f(v, 1);
    const txt = (k) => { const v = this._s(k); return v && v.trim() ? v.trim() : null; };
    const row = (p, st, cls, detail, expl, on) => {
      const s = this._$(`a_${p}_st`); if (s) { s.textContent = st; s.className = `ast ${cls}`; }
      this._var(`a_${p}`, "--ac", { off: "#7d8794", idle: "#7fb4d6", ok: "#6fdc8c", warn: "#ffcf70", stop: "#ff9a4d", warm: "#ffb36b" }[cls] || "#7d8794");
      this._cls(`a_${p}`, "on", on);
      this._txt(`a_${p}_d`, detail);
      this._txt(`a_${p}_x`, expl || (on ? this._t("au_none") : null));
      const b = this._$(`a_${p}_b`);
      if (b && !b.classList.contains("confirm")) { b.textContent = this._t(on ? "au_disable" : "au_enable"); b.setAttribute("aria-pressed", on ? "true" : "false"); }
    };
    if (hasC) {
      const on = this._on("auto_cond_switch");
      const tm = this._st("auto_cond_timer");
      const seuil = this._n("auto_cond_threshold") ?? Number(this._config.dew_margin ?? 2);
      const duree = this._n("auto_cond_duration") ?? 60;
      const cnt = this._n("auto_cond_count");
      const cntTxt = cnt ? this._t("au_c_count", { c: this._f(cnt, 0) }) : "";
      let st, cls, det;
      if (tm && (tm.state === "active" || tm.state === "paused")) {
        let rem = null, end = null;
        if (tm.state === "active" && tm.attributes.finishes_at) { end = new Date(tm.attributes.finishes_at); rem = Math.max(0, (end - Date.now()) / 60000); }
        else if (tm.attributes.remaining) { const [h, m, s2] = String(tm.attributes.remaining).split(":").map(Number); rem = h * 60 + m + (s2 || 0) / 60; }
        st = this._t("au_stop"); cls = "stop";
        det = rem != null ? this._t("au_c_stop", { r: this._f(Math.ceil(rem), 0), h: end ? end.toLocaleTimeString(this._lang() === "de" ? "de-DE" : this._lang() === "en" ? "en-GB" : "fr-FR", { hour: "2-digit", minute: "2-digit" }) : "—" }) + cntTxt : null;
      } else if (!on) {
        st = this._t("au_off"); cls = "off"; det = this._t("au_c_off");
      } else if (!coolMode) {
        st = this._t("au_idle"); cls = "idle"; det = this._t("au_c_idle", { d: this._f(duree, 0), s: f1(seuil) }) + cntTxt;
      } else {
        let m = this._n("auto_cond_margin");
        if (m == null) { const dw = this._dewInfo(); if (dw && sup != null) m = sup - dw.td; }
        st = this._t("au_watch"); cls = m != null && m < seuil + 1 ? "warn" : "ok";
        det = m != null ? this._t("au_c_watch", { m: f1(m), s: f1(seuil) }) + cntTxt : this._t("au_c_idle", { d: this._f(duree, 0), s: f1(seuil) });
      }
      row("cond", st, cls, det, txt("auto_cond_text"), on);
      // badge d'en-tête : la PAC est coupée par la protection
      if (cls === "stop") { this._cls("b_cond", "show", true); this._txt("b_cond", this._t("au_stop_b")); }
      else this._txt("b_cond", this._t("b_cond"));
    }
    if (hasA) {
      const on = this._on("auto_ant_switch");
      const bonus = this._n("auto_ant_bonus") || 0;
      const dec = this._n("heating_curve_shift");
      const d = dec != null ? this._f(dec, dec % 1 ? 1 : 0) : "—", base = dec != null ? this._f(dec - bonus, (dec - bonus) % 1 ? 1 : 0) : "—";
      const h = this._n("auto_ant_horizon") ?? 2, sl = this._n("auto_ant_threshold") ?? 2;
      let st, cls, det;
      if (!on) { st = this._t("au_off"); cls = "off"; det = this._t("au_a_off", { d }); }
      else if (bonus) { st = this._t("au_bonus", { b: (bonus > 0 ? "+" : "") + this._f(bonus, 0) }); cls = "warm"; det = this._t("au_a_bonus", { d, b: base, n: this._f(bonus, 0) }); }
      else { st = this._t("au_on"); cls = "ok"; det = this._t("au_a_on", { d, h: this._f(h, 0), s: f1(sl) }); }
      row("ant", st, cls, det, on ? txt("auto_ant_text") : null, on);
    }
  }

  /* ---------- calculs frigorifiques (R290 par défaut) ---------- */
  _refrig() {
    const cfg = this._config;
    const fluid = String(cfg.refrigerant || "R290").toUpperCase();
    const table = VC_REFRIGERANTS[fluid] || VC_REFRIGERANTS.R290;
    const off = cfg.pressure_type === "relative" ? 1.013 : 0; // capteurs en bar relatif -> +1 atm
    const hp = this._n("compressor_outlet_pressure"), bp = this._n("compressor_inlet_pressure");
    const tSucM = this._n("compressor_inlet_temp"), tDis = this._n("compressor_outlet_temp");
    const tLiq = this._n("liquid_temp"), tEl = this._n("evaporator_liquid_temp");
    const shS = this._n("overheat"), scS = this._n("subcooling");
    const R = { fluid, hp, bp, tDis, tLiq, tEl, shS, scS };
    // évaporation : depuis BP, sinon température liquide évaporateur (mélange diphasique après détente)
    if (bp != null) { R.tEvap = satT(table, bp + off); R.tEvapSrc = "bp"; }
    else if (tEl != null) { R.tEvap = tEl; R.tEvapSrc = "liq"; }
    R.bpCalc = bp == null && R.tEvap != null ? satP(table, R.tEvap) - off : null;
    // condensation : depuis HP, sinon liquide condenseur + sous-refroidissement ViCare
    if (hp != null) { R.tCond = satT(table, hp + off); R.tCondSrc = "hp"; }
    else if (tLiq != null && scS != null) { R.tCond = tLiq + scS; R.tCondSrc = "sc"; }
    R.hpCalc = hp == null && R.tCond != null ? satP(table, R.tCond) - off : null;
    // sans HP ni sous-refroidissement : le liquide condenseur donne une borne basse de la condensation
    R.hpMin = hp == null && R.tCond == null && tLiq != null ? satP(table, tLiq) - off : null;
    // aspiration
    R.tSuc = tSucM != null ? tSucM : R.tEvap != null && shS != null ? R.tEvap + shS : null;
    R.tSucCalc = tSucM == null && R.tSuc != null;
    R.shCalc = tSucM != null && R.tEvap != null ? tSucM - R.tEvap : null;
    R.sh = shS != null ? shS : R.shCalc;
    R.scCalc = R.tCond != null && R.tCondSrc === "hp" && tLiq != null ? R.tCond - tLiq : null;
    R.sc = scS != null ? scS : R.scCalc;
    return R;
  }

  _tag(key, slot, title, lines, entity) {
    const g = this._$("tag_" + key);
    if (!g) return;
    lines = lines.filter(Boolean);
    if (this._narrow) lines = lines.filter((l) => !l.long).slice(0, 2);
    if (!lines.length) { g.classList.add("hide"); return; }
    g.classList.remove("hide");
    const S = { TL: [282, 186, true, 440, 130], TR: [566, 186, true, 592, 130], BL: [284, 186, false, 440, 440], BR: [560, 172, false, 596, 440] }[slot];
    let [bx, w, top, lx, py] = S;
    let h = 26 + 19 * lines.length, by = top ? 112 - h : 458, lh = 19, tx = 11, ty0 = 38;
    if (this._narrow) {
      const fs = 9.5 * (this._k || 2.5);
      lh = fs * 1.22; tx = fs * 0.45; ty0 = fs * 1.15;
      w = Math.max(...lines.map((l) => (l.n || l.t).length)) * fs * 0.56 + 2 * tx;
      h = lh * lines.length + fs * 0.55;
      const left = slot === "TL" || slot === "BL";
      bx = left ? Math.max(4, (slot === "TL" ? 470 : 478) - w) : slot === "TR" ? 564 : 556;
      by = top ? Math.max(2, 116 - h) : 456;
      lx = left ? Math.min(lx, bx + w - 14) : Math.max(lx, bx + 14);
    }
    const r = g.querySelector(".tb");
    r.setAttribute("x", bx); r.setAttribute("y", by); r.setAttribute("width", w); r.setAttribute("height", h);
    g.querySelector(".ld").setAttribute("d", top ? `M${lx} ${by + h} V${py}` : `M${lx} ${py} V${by}`);
    const d = g.querySelector(".ldot"); d.setAttribute("cx", lx); d.setAttribute("cy", py);
    const tt = g.querySelector(".tt"); tt.setAttribute("x", bx + 11); tt.setAttribute("y", by + 18); tt.textContent = title;
    ["tv1", "tv2", "tv3"].forEach((c, i) => {
      const t = g.querySelector("." + c);
      const ln = lines[i];
      t.setAttribute("x", bx + tx); t.setAttribute("y", by + ty0 + lh * i);
      if (!ln) { t.textContent = ""; return; }
      t.textContent = this._narrow && ln.n ? ln.n : ln.t; t.classList.toggle("dim", !!ln.dim);
    });
    if (entity) g.dataset.e = entity; else delete g.dataset.e;
  }

  _updateExpert(compOn, rev) {
    const R = this._refrig();
    const f1 = (v) => this._f(v, 1);
    const L = (t, dim, n, long) => ({ t, dim, n, long });
    const has = (k) => this._eid(k) && this._st(k);
    const f0 = (v) => this._f(v, 1);

    // --- étiquettes positionnées sur le cycle ---
    const suc = [
      R.bp != null ? L(`${this._t("l_bp")} ${f1(R.bp)} bar`, false, `${this._t("l_bp")} ${f0(R.bp)} bar`) : R.bpCalc != null ? L(`${this._t("l_bp")} ≈ ${f1(R.bpCalc)} bar`, true, `${this._t("l_bp")} ≈${f0(R.bpCalc)} bar`) : null,
      R.tEvap != null ? L(`${this._t("l_tevap")} ${f1(R.tEvap)} °C`, R.tEvapSrc !== "bp", null, true) : null,
      R.tSuc != null || R.sh != null ? L([R.tSuc != null ? `${this._t("l_asp")} ${R.tSucCalc ? "≈ " : ""}${f1(R.tSuc)} °C` : null, R.sh != null ? `${this._t("l_sh")} ${f1(R.sh)} K` : null].filter(Boolean).join(" · "), false, R.sh != null ? `${this._t("l_sh")} ${f0(R.sh)} K` : null) : null,
    ];
    const dis = [
      R.hp != null ? L(`${this._t("l_hp")} ${f1(R.hp)} bar`, false, `${this._t("l_hp")} ${f0(R.hp)} bar`)
        : R.hpCalc != null ? L(`${this._t("l_hp")} ≈ ${f1(R.hpCalc)} bar`, true, `${this._t("l_hp")} ≈${f0(R.hpCalc)} bar`)
        : R.hpMin != null ? L(`${this._t("l_hp")} ≥ ${f1(R.hpMin)} bar`, true, `${this._t("l_hp")} ≥${f0(R.hpMin)} bar`) : null,
      R.tCond != null ? L(`${this._t("l_tcond")} ${f1(R.tCond)} °C`, R.tCondSrc !== "hp", `${f0(R.tCond)} °C`)
        : R.hpMin != null ? L(`${this._t("l_tcond")} ≥ ${f1(R.tLiq)} °C`, true, null, true) : null,
      R.tDis != null ? L(`${this._t("l_dis")} ${f1(R.tDis)} °C`, false, `${f0(R.tDis)} °C`) : null,
    ];
    const liq = [
      R.tLiq != null ? L(`${f1(R.tLiq)} °C`, false, `${f0(R.tLiq)} °C`) : null,
      R.sc != null ? L(`${this._t("l_sr")} ${f1(R.sc)} K${R.scS == null ? " (calc.)" : ""}`, false, `${this._t("l_sr")} ${f0(R.sc)} K`) : null,
    ];
    const outT = this._n("outside_temp");
    const expL = [
      R.tEl != null ? L(`${f1(R.tEl)} °C`, false, `${f0(R.tEl)} °C`) : null,
      !compOn || R.tEl == null || this._narrow ? null
        : rev ? (this._n("return_temp") != null ? L(this._t("below_ret", { d: f1(this._n("return_temp") - R.tEl) }), true) : null)
        : outT != null ? L(this._t("below_air", { d: f1(outT - R.tEl) }), true) : null,
    ];
    const sl = rev ? { suc: "TR", dis: "TL", liq: "BL", exp: "BR" } : { suc: "TL", dis: "TR", liq: "BR", exp: "BL" };
    this._tag("suc", sl.suc, this._t("tag_suc"), suc, has("compressor_inlet_pressure") ? this._eid("compressor_inlet_pressure") : this._eid("overheat"));
    this._tag("dis", sl.dis, this._t("tag_dis"), dis, this._eid("compressor_outlet_pressure") || this._eid("compressor_outlet_temp"));
    this._tag("liq", sl.liq, this._t("tag_liq"), liq, this._eid("liquid_temp"));
    this._tag("exp", sl.exp, this._t("tag_exp"), expL, this._eid("evaporator_liquid_temp"));

    // --- tuiles ---
    const show = (id, v) => this._cls(id, "hide", v == null);
    this._txt("x_head", `${this._t("xp_head")} · ${R.fluid}`);
    show("x_sh_w", R.sh); show("x_sc_w", R.sc); show("x_te_w", R.tEvap); show("x_tc_w", R.tCond);

    if (R.sh != null) {
      this._html("x_sh", `${f1(R.sh)}<small>K</small>`);
      let cls = "", txt = R.shS != null && R.shCalc != null ? this._t("sh_calc", { v: f1(R.shCalc) }) : R.shS == null ? this._t("sh_calced") : this._t("comp_off");
      if (compOn) {
        if (R.sh < 2) { cls = "st-bad"; txt = this._t("sh_low"); }
        else if (R.sh <= 10) { cls = "st-ok"; txt = this._t("sh_ok"); }
        else { cls = "st-warn"; txt = this._t("sh_high"); }
        if (R.shS != null && R.shCalc != null) txt += ` · ${this._t("sh_calc", { v: f1(R.shCalc) })}`;
      }
      const el = this._$("x_sh_s"); el.className = "ts " + cls; el.textContent = txt;
    }
    if (R.sc != null) {
      this._html("x_sc", `${f1(R.sc)}<small>K</small>`);
      this._txt("x_sc_s", R.scS != null ? (R.scCalc != null ? this._t("sh_calc", { v: f1(R.scCalc) }) : this._t("sc_out")) : this._t("sc_calc", { v: f1(R.tLiq) }));
    }
    if (R.tEvap != null) {
      this._html("x_te", `${f1(R.tEvap)}<small>°C</small>`);
      this._txt("x_te_s", R.tEvapSrc === "bp" ? this._t("sat_at", { p: f1(R.bp) }) : this._t("te_liq", { p: f1(R.bpCalc) }));
    }
    if (R.tCond != null) {
      this._html("x_tc", `${f1(R.tCond)}<small>°C</small>`);
      this._txt("x_tc_s", R.tCondSrc === "hp" ? this._t("sat_at", { p: f1(R.hp) }) : this._t("tc_sc", { p: f1(R.hpCalc) }));
    }
  }
}



/* ------------------------------------------------------------------------------------------ */
/*  Traductions                                                                                */
/* ------------------------------------------------------------------------------------------ */
const VC_I18N = {
  fr: {
    default_title: "Pompe à chaleur", aria: "Schéma pompe à chaleur",
    b_frost: "Hors-gel", b_cond: "Anti-condensation", b_otc: "Charge unique ECS", xp_title: "Afficher les données du circuit frigorifique",
    k_elec: "Électrique", k_inv: "Onduleur", k_th: "Thermique", k_cop: "COP instantané", k_today: "Aujourd'hui", k_comp: "Compresseur",
    xp_head: "Circuit frigorifique", x_sh: "Surchauffe", x_sc: "Sous-refroid.", x_te: "T. évaporation", x_tc: "T. condensation",
    prep: "Préparation", dhw_circ: "ECS · circulation",
    vm_heating: "Mode chauffage", vm_cooling: "Mode froid", vm_heatingCooling: "Chauffage + froid", vm_standby: "Veille",
    fan_mod: "Modulation {m} %", fan_on: "Ventilateur actif", fan_off: "Ventilateur arrêté",
    target: "cible {t} °C", setpoint: "Consigne {t} °C", dhw_mode_l: "ECS · {m}",
    comp_on: "Compresseur actif", comp_off: "Compresseur arrêté",
    th_calc: "débit × ΔT", th_tank: "vers ballon", th_cool: "froid plancher", th_floor: "vers plancher",
    s_heat: "Ch", s_dhw: "ECS", s_cool: "Froid", starts_s: "{n} dém.", h_per: "{v} h/dém.",
    tag_suc: "ASPIRATION", tag_dis: "REFOULEMENT", tag_liq: "LIQUIDE", tag_exp: "APRÈS DÉTENTE",
    l_bp: "BP", l_hp: "HP", l_tevap: "T. évap.", l_tcond: "T. cond.", l_asp: "Asp.", l_dis: "Refoulement", l_sh: "SH", l_sr: "SR",
    below_air: "{d} K sous l'air ext.", below_ret: "{d} K sous le retour eau",
    sh_calc: "calc. {v} K", sh_calced: "calculée", sh_low: "faible · risque retour liquide", sh_ok: "normale (2–10 K)", sh_high: "élevée · manque de fluide ?",
    sc_out: "sortie condenseur", sc_calc: "T. cond. − liquide {v} °C",
    sat_at: "saturation à {p} bar", te_liq: "≈ liquide évap. · BP ≈ {p} bar", tc_sc: "liquide + SR · HP ≈ {p} bar",
    m_out: "Ext.", m_sup: "Départ", m_dhw: "Ballon", m_pow: "Élec.", sh_heat: "Chauffage", sh_dhw: "ECS", sh_dhwc: "ECS · circ.", sh_cool: "Froid",
    sugg_head: "Suggestion",
    dew_avg: "moyenne {n} sondes", y_eer: "EER",
    au_head: "Automatismes", au_cond: "Protection condensation", au_ant: "Loi d'eau anticipée",
    au_off: "Désactivée", au_idle: "En veille", au_watch: "Surveillance", au_stop: "PAC arrêtée", au_on: "Active", au_bonus: "Bonus {b} K", au_stop_b: "PAC arrêtée · rosée",
    au_enable: "Activer", au_disable: "Désactiver", au_confirm: "Confirmer ?", au_none: "Aucune action pour l'instant.",
    au_c_off: "Le rafraîchissement n'est pas coupé si l'eau du plancher approche du point de rosée.",
    au_c_idle: "Agit seulement en rafraîchissement : coupe la PAC {d} min si départ − point de rosée passe sous {s} K.",
    au_c_watch: "Marge départ − point de rosée : {m} K (seuil {s} K)", au_c_count: " · {c} arrêt(s) aujourd'hui",
    au_c_stop: "Reprise automatique dans {r} min (vers {h})",
    au_a_off: "Désactivée par défaut : la loi d'eau suit seulement ta courbe (décalage {d}).",
    au_a_on: "Décalage {d}, aucun bonus. Bonus si la prévision à {h} h baisse d'au moins {s} °C.",
    au_a_bonus: "Décalage {d} = ta base {b} + bonus {n} K, pour charger le plancher avant le froid.",
    au_help: "Réglages : Paramètres › Appareils et services › Entrées (« PAC · … »). Chaque action est détaillée dans le Journal.",
    dew_l: "Rosée", dew_title: "Point de rosée", dew_margin: "marge {m} K · {s}", margin_s: "marge {m} K", hr: "HR",
    dst_ok: "OK", dst_warn: "limite", dst_risk: "faible", dst_bad: "condensation", dst_none: "",
    dew_sub_m: "marge {m} K · départ {s} °C", dew_sub_r: "{n} · HR {h} %", living: "Pièce de vie", m_dew: "Rosée",
    season_heat: "Chauffage", season_cool: "Rafraîchissement", d_season: "Été",
    cdew_title: "Départ froid et point de rosée", cdew_sub: "Heures de rafraîchissement (moyennes horaires) : départ, point de rosée de la maison et marge de sécurité",
    l_sup_c: "Départ froid", l_dew: "Point de rosée", l_safe: "Rosée + {m} K", y_c: "°C",
    c_nocool: "Aucune heure de rafraîchissement sur la période.", c_nodew: "Pas de données d'humidité : point de rosée indisponible.",
    c_bad: "Condensation probable : le départ est passé sous le point de rosée pendant {h} h.",
    c_risk: "Marge de rosée faible (mini {m} K) : remonte le départ froid d'au moins {d} K.",
    c_room: "Marge confortable (mini {m} K) : le départ froid peut descendre d'environ {d} K pour plus de fraîcheur.",
    c_over: "Pièce {d} K sous la consigne de rafraîchissement : remonte la consigne ou le départ froid pour économiser.",
    c_ok: "Rafraîchissement bien réglé : marge de rosée suffisante.",
    cr_dew: "Point de rosée moyen {d} °C · départ moyen {s} °C", cr_min: "Marge mini {m} K (5 % des heures) · moyenne {a} K",
    cr_below: "{h} h sous la marge de sécurité de {m} K", cr_room_hi: "Pièce {d} K au-dessus de la consigne de rafraîchissement ({c} °C)",
    cr_room_lo: "Pièce {d} K sous la consigne de rafraîchissement ({c} °C)",
    c_note: "Le départ froid se règle dans l'installation (température de départ en rafraîchissement) : la carte ne le modifie pas.",
    c_since: "{h} h de rafraîchissement analysées",
    csig_title: "Signature froid", csig_sub: "Électricité de rafraîchissement par jour selon la température extérieure moyenne",
    csig_stats: "{s} kWh par °C en plus · rafraîchissement dès {t} °C",
    eer_title: "EER selon la température extérieure", eer_sub: "EER journalier : froid produit (débit × ΔT) / électricité consommée",
    eer_stats: "EER moyen {c} sur {d} jours · {g} par °C",
    dly_title_c: "Consommation froid et température extérieure", dly_sub_c: "Électricité de rafraîchissement par jour et température extérieure moyenne du jour",
    sol_stats_c: "{c} % de l'électricité PAC consommée pendant la production PV (borne haute) : le froid suit bien le soleil",
    st_auto: "Courbe pilotée par une automatisation ({e} activé) : suggestion en pause.",
    raw_hist: "Historique brut utilisé pour : {e} (pas de statistiques long terme, {d} j max). Ajoute un state_class pour garder un historique complet.",
    dly_title: "Consommation et température extérieure", dly_sub: "Électricité PAC par jour et température extérieure moyenne du jour",
    t_mean: "T° ext. moyenne (°C)", t_mean_s: "T° moy.", y_kwh_d: "kWh/jour",
    dly_stats: "{k} kWh/jour en moyenne pour {t} °C de moyenne extérieure",
    tab_schema: "Schéma", tab_opt: "Optimisation", loading: "Chargement de l'historique…", refresh: "Actualiser",
    updated: "Mis à jour à {t}", d: "{n} j",
    curve_title: "Loi d'eau", curve_sub: "Température de départ selon l'extérieur, compresseur en chauffage (moyennes horaires)",
    cur_curve: "Courbe actuelle", sug_curve: "Courbe suggérée", measured: "Mesures", x_out: "Température extérieure (°C)", y_sup: "Départ (°C)",
    slope: "la pente", shift: "le décalage", slope_n: "pente", shift_n: "décalage",
    st_ok: "Réglage adapté : ne change rien.", st_wait: "Dernier réglage il y a {d} j. Attends encore {r} j que le plancher se stabilise.",
    st_wait0: "Courbe modifiée aujourd'hui. Attends {r} j que le plancher se stabilise.",
    st_insufficient: "Pas assez de données de chauffage depuis le dernier réglage ({h} h sur 48 nécessaires).",
    st_change: "Passer {param} de {from} à {to}", st_noentity: "Entités pente / décalage introuvables : suggestion impossible.",
    gain: "Gain estimé ≈ {g} % de COP, soit ≈ {k} kWh/mois", comfort: "Plus de confort, ≈ {k} kWh/mois en plus",
    conf: "Confiance {c}", conf_high: "élevée", conf_med: "moyenne", conf_low: "faible",
    apply: "Appliquer", confirm_q: "Modifier {param} de ta PAC de {from} à {to} via ViCare ?", cancel: "Annuler", confirm: "Confirmer",
    applied: "Réglage envoyé. Prochaine suggestion dans 4 jours.", apply_err: "Échec : {e}",
    r_warm_mild: "Pièce {d} K au-dessus de la consigne par temps doux ({t} °C)", r_cool_mild: "Pièce {d} K sous la consigne par temps doux ({t} °C)",
    r_warm_cold: "Pièce {d} K au-dessus de la consigne par temps froid ({t} °C)", r_cool_cold: "Pièce {d} K sous la consigne par temps froid ({t} °C)",
    r_ok: "Ambiance à ±0,3 K de la consigne", r_short: "Cycles courts par temps doux : {m} min en moyenne, {s} démarrages/jour",
    r_long: "Compresseur {h} h/jour par temps froid", r_spread: "Écart de températures extérieures trop faible pour juger la pente",
    r_one: "Un seul réglage à la fois, puis 4 à 5 jours d'observation.", since: "Analyse depuis le {d} · {h} h de chauffage",
    sig_title: "Signature énergétique", sig_sub: "Électricité de chauffage par jour selon la température extérieure moyenne",
    y_kwh_day: "kWh/jour", sig_stats: "{s} kWh par °C en moins · arrêt du chauffage vers {t} °C",
    cop_title: "COP selon la température extérieure", cop_sub: "COP journalier : chaleur produite / électricité consommée",
    y_cop: "COP", cop_stats: "COP moyen {c} sur {d} jours · {g} par °C", cop_calc: "chaleur calculée débit × ΔT",
    pth_title: "Chaleur produite par jour selon la température extérieure", pth_sub: "Énergie thermique totale de chaque jour (chauffage + ECS) selon la température extérieure moyenne du jour ; jour en cours exclu",
    pth_day: "Chaleur du jour", pth_trend: "Tendance (pointillé : prolongée)", y_kwhth_day: "kWh de chaleur / jour", x_out_mean: "Température extérieure moyenne du jour (°C)",
    pth_avg: "en moyenne", pth_base: "T. de base {t} °C", pth_nom: "PAC {p} kW = {k} kWh/jour",
    pth_stats: "≈ {b} kWh/jour à {tb} °C (température de base), soit {kw} kW en continu · {z} kWh/jour à 0 °C · {s} kWh/jour par °C en moins · plus de chauffage vers {x} °C",
    pth_dhw: "Dont ECS ≈ {d} kWh/jour en moyenne (comptée dans chaque point et dans la tendance)",
    pth_max: "Puissance horaire délivrée en chauffe jusqu'à {m} kW (95e centile)", pth_calc: "chaleur = débit × 1,163 × (départ − retour) quand c'est plus élevé que le capteur",
    pth_cov_ok: "La PAC ({p} kW) couvre le besoin à la température de base, avec {m} kW de marge.",
    pth_cov_bad: "Sous ≈ {t} °C, le besoin dépasse la puissance de la PAC ({p} kW) : l'appoint peut se déclencher.",
    pth_base_note: "Température de base −10 °C par défaut : règle base_temp (température extérieure minimale de ta commune) et heat_pump_power (puissance de ta PAC, kW) pour comparer.",
    pthc_title: "Froid produit par jour selon la température extérieure", pthc_sub: "Énergie frigorifique de chaque jour (débit × ΔT) selon la température extérieure moyenne du jour",
    pthc_day: "Froid du jour", y_kwhc_day: "kWh de froid / jour", pthc_base: "Forte chaleur {t} °C",
    pthc_stats: "≈ {b} kWh de froid par jour à {tb} °C · {s} kWh/jour par °C en plus · rafraîchissement à partir de ≈ {z} °C",
    cyc_title: "Démarrages et cycles", starts_day: "Démarrages par jour", cycle_min: "Durée moyenne d'un cycle (min)",
    cyc_stats: "{s} démarrages/jour · cycles de {m} min · {h} h de marche/jour", cyc_warn: "Cycles courts : moins de 20 min en moyenne",
    sol_title: "PAC et solaire", sol_sub: "Profil horaire moyen sur la période", pac: "PAC", pv: "Production PV", dhw_h: "Chauffe ECS",
    x_hour: "Heure", y_w: "Puissance moyenne (W)", sol_stats: "{c} % de l'électricité PAC consommée pendant la production PV (borne haute)",
    sol_tip: "ECS chauffée surtout vers {h} h ; pic PV moyen {a} h–{b} h : programmer l'ECS sur ce créneau (≈ {k} kWh/jour).",
    sol_ok: "L'ECS chauffe déjà pendant le pic solaire.",
    mon_title: "Bilan mensuel", mon_sub: "Électricité PAC par usage · coût au prix actuel ({p}/kWh)",
    heating: "Chauffage", dhw: "ECS", cooling: "Froid", total: "Total", kwh_dju: "kWh/DJU", y_kwh: "kWh",
    nodata: "Pas de statistiques pour : {e}", nodata_short: "Pas assez de données sur la période",
    days: "jours", day: "jour", h: "h",
  },
  de: {
    default_title: "Wärmepumpe", aria: "Schema Wärmepumpe",
    b_frost: "Frostschutz", b_cond: "Kondensationsschutz", b_otc: "Warmwasser Einmalladung", xp_title: "Kältekreis-Daten anzeigen",
    k_elec: "Heizstab", k_inv: "Inverter", k_th: "Wärme heute", k_cop: "COP heute", k_today: "Strom heute", k_comp: "Verdichter",
    xp_head: "Kältekreis", x_sh: "Überhitzung", x_sc: "Unterkühlung", x_te: "Verdampfung", x_tc: "Kondensation",
    prep: "⏳ Vorbereitung", dhw_circ: "🚿 Warmwasser · Umwälzung",
    vm_heating: "Heizbetrieb", vm_cooling: "Kühlbetrieb", vm_heatingCooling: "Heizen + Kühlen", vm_standby: "Bereitschaft",
    fan_mod: "Modulation {m}%", fan_on: "Ventilator läuft", fan_off: "Ventilator aus",
    target: "Soll {t} °C", setpoint: "Soll {t} °C", dhw_mode_l: "Warmwasser · {m}",
    comp_on: "Verdichter läuft", comp_off: "Verdichter aus",
    th_calc: "Durchfluss × ΔT", th_tank: "in den Speicher", th_cool: "Kühlung", th_floor: "Heizung",
    s_heat: "Heizen", s_dhw: "WW", s_cool: "Kühlen", starts_s: "{n} Starts", h_per: "{v} h/Start",
    tag_suc: "SAUGGAS", tag_dis: "HEISSGAS", tag_liq: "FLÜSSIGLEITUNG", tag_exp: "NACH EXPANSION",
    l_bp: "ND", l_hp: "HD", l_tevap: "Verd.", l_tcond: "Kond.", l_asp: "Sauggas", l_dis: "Heißgas", l_sh: "ÜH", l_sr: "UK",
    below_air: "{d} K unter Außenluft", below_ret: "{d} K unter Rücklauf",
    sh_calc: "ber. {v} K", sh_calced: "berechnet", sh_low: "niedrig · Gefahr Flüssigkeitsschlag", sh_ok: "normal (2–10 K)", sh_high: "hoch · zu wenig Kältemittel?",
    sc_out: "Kondensatoraustritt", sc_calc: "Kond. − Flüssig {v} °C",
    sat_at: "Sättigung bei {p} bar", te_liq: "≈ Verdampfer flüssig · ND ≈ {p} bar", tc_sc: "Flüssig + UK · HD ≈ {p} bar",
    m_out: "Außen", m_sup: "Vorlauf", m_dhw: "Speicher", m_pow: "Strom", sh_heat: "Heizen", sh_dhw: "Warmwasser", sh_dhwc: "WW · Umwälzung", sh_cool: "Kühlen",
    sugg_head: "Empfehlung",
    dew_avg: "Mittel aus {n} Fühlern", y_eer: "EER",
    au_head: "Automatik", au_cond: "Kondensationsschutz", au_ant: "Heizkurve mit Wettervorhersage",
    au_off: "Aus", au_idle: "Bereit", au_watch: "Überwachung", au_stop: "Wärmepumpe gestoppt", au_on: "Aktiv", au_bonus: "Bonus {b} K", au_stop_b: "Gestoppt · Taupunkt",
    au_enable: "Einschalten", au_disable: "Ausschalten", au_confirm: "Sicher?", au_none: "Noch keine Aktion.",
    au_c_off: "Kühlung wird nicht gestoppt, wenn der Vorlauf nahe am Taupunkt ist.",
    au_c_idle: "Nur beim Kühlen: stoppt die Wärmepumpe {d} min, wenn Vorlauf − Taupunkt unter {s} K fällt.",
    au_c_watch: "Abstand Vorlauf − Taupunkt: {m} K (Grenze {s} K)", au_c_count: " · {c} Stopp(s) heute",
    au_c_stop: "Automatischer Neustart in {r} min (ca. {h})",
    au_a_off: "Aus: die Heizkurve folgt nur deinen Einstellungen (Niveau {d}).",
    au_a_on: "Niveau {d}, kein Bonus.", au_a_bonus: "Niveau {d} = Basis {b} + {n} K Bonus.",
    au_help: "Einstellungen: Einstellungen › Geräte & Dienste › Helfer.",
    dew_l: "Taupunkt", dew_title: "Taupunkt", dew_margin: "Abstand {m} K · {s}", margin_s: "Abstand {m} K", hr: "rF",
    dst_ok: "OK", dst_warn: "knapp", dst_risk: "niedrig", dst_bad: "Kondensation", dst_none: "",
    dew_sub_m: "Abstand {m} K · Vorlauf {s} °C", dew_sub_r: "{n} · rF {h}%", living: "Wohnzimmer", m_dew: "Taup.",
    season_heat: "Heizen", season_cool: "Kühlen", d_season: "Sommer",
    cdew_title: "Kühlvorlauf und Taupunkt", cdew_sub: "Kühlstunden (Stundenmittel)",
    l_sup_c: "Kühlvorlauf", l_dew: "Taupunkt", l_safe: "Taupunkt + {m} K", y_c: "°C",
    c_nocool: "Keine Kühlstunden in diesem Zeitraum.", c_nodew: "Keine Feuchtedaten: Taupunkt nicht verfügbar.",
    c_bad: "Kondensation wahrscheinlich: Vorlauf {h} h unter dem Taupunkt.",
    c_risk: "Geringer Taupunktabstand (min. {m} K): Kühlvorlauf um mind. {d} K anheben.",
    c_room: "Großer Abstand (min. {m} K): Kühlvorlauf könnte ca. {d} K tiefer.",
    c_over: "Raum {d} K unter Kühl-Soll.", c_ok: "Kühlung gut eingestellt.",
    cr_dew: "Mittlerer Taupunkt {d} °C · mittlerer Vorlauf {s} °C", cr_min: "Minimaler Abstand {m} K · Mittel {a} K",
    cr_below: "{h} h unter {m} K Sicherheitsabstand", cr_room_hi: "Raum {d} K über Kühl-Soll ({c} °C)",
    cr_room_lo: "Raum {d} K unter Kühl-Soll ({c} °C)",
    c_note: "Die Karte ändert nichts an der Wärmepumpe.", c_since: "{h} h Kühlung ausgewertet",
    csig_title: "Kühl-Signatur", csig_sub: "Kühlstrom pro Tag gegen Außentemperatur",
    csig_stats: "{s} kWh pro °C wärmer · Kühlung ab ca. {t} °C",
    eer_title: "EER gegen Außentemperatur", eer_sub: "EER pro Tag", eer_stats: "Mittlere EER {c} über {d} Tage · {g} pro °C",
    dly_title_c: "Kühlverbrauch und Außentemperatur", dly_sub_c: "Kühlstrom pro Tag und mittlere Außentemperatur",
    sol_stats_c: "{c}% des WP-Stroms während PV-Erzeugung",
    st_auto: "Heizkurve wird von einer Automatik gesteuert ({e} ist an): Empfehlung pausiert.",
    raw_hist: "Rohdaten für: {e} (keine Langzeitstatistik, max. {d} Tage).",
    dly_title: "Verbrauch und Außentemperatur", dly_sub: "Wärmepumpen-Strom pro Tag und mittlere Außentemperatur des Tages",
    t_mean: "Mittlere Außentemp. (°C)", t_mean_s: "Mittl. Temp.", y_kwh_d: "kWh/Tag",
    dly_stats: "Im Mittel {k} kWh/Tag bei {t} °C mittlerer Außentemperatur",
    tab_schema: "Schema", tab_opt: "Auswertung", loading: "Lade Verlauf…", refresh: "Aktualisieren",
    updated: "Stand {t}", d: "{n} T",
    curve_title: "Heizkurve", curve_sub: "Vorlauf gegen Außentemperatur beim Heizen (Stundenmittel)",
    cur_curve: "Aktuelle Kurve", sug_curve: "Vorgeschlagene Kurve", measured: "Gemessen", x_out: "Außentemperatur (°C)", y_sup: "Vorlauf (°C)",
    slope: "die Neigung", shift: "das Niveau", slope_n: "Neigung", shift_n: "Niveau",
    st_ok: "Einstellung passt.", st_wait: "Letzte Änderung vor {d} Tagen. Noch {r} Tage abwarten.",
    st_wait0: "Kurve heute geändert. {r} Tage abwarten.",
    st_insufficient: "Zu wenig Heizdaten seit der letzten Änderung ({h} von 48 h).",
    st_change: "{param} von {from} auf {to} ändern (an der Regelung)", st_noentity: "Heizkurve wird nicht ausgelesen: keine Empfehlung.",
    gain: "Geschätzter Gewinn ≈ {g}% COP, ca. {k} kWh/Monat", comfort: "Mehr Komfort, ca. {k} kWh/Monat mehr",
    conf: "Sicherheit {c}", conf_high: "hoch", conf_med: "mittel", conf_low: "gering",
    apply: "Nur lesen", confirm_q: "Die Karte schreibt nichts an die Wärmepumpe.", cancel: "Abbrechen", confirm: "OK",
    applied: "Nichts gesendet (nur lesen).", apply_err: "Fehler: {e}",
    r_warm_mild: "Raum {d} K über Soll bei mildem Wetter ({t} °C)", r_cool_mild: "Raum {d} K unter Soll bei mildem Wetter ({t} °C)",
    r_warm_cold: "Raum {d} K über Soll bei Kälte ({t} °C)", r_cool_cold: "Raum {d} K unter Soll bei Kälte ({t} °C)",
    r_ok: "Raum innerhalb ±0,3 K vom Soll", r_short: "Kurze Takte bei mildem Wetter: im Mittel {m} min, {s} Starts/Tag",
    r_long: "Verdichter läuft {h} h/Tag bei Kälte", r_spread: "Außentemperatur-Spanne zu klein für eine Aussage zur Neigung",
    r_one: "Immer nur eine Änderung, dann 4–5 Tage beobachten.", since: "Auswertung seit {d} · {h} h Heizen",
    sig_title: "Energie-Signatur", sig_sub: "Heizstrom pro Tag gegen mittlere Außentemperatur",
    y_kwh_day: "kWh/Tag", sig_stats: "{s} kWh pro °C kälter · Heizgrenze ca. {t} °C",
    cop_title: "COP gegen Außentemperatur", cop_sub: "COP pro Tag: erzeugte Wärme / verbrauchter Strom",
    y_cop: "COP", cop_stats: "Mittlerer COP {c} über {d} Tage · {g} pro °C", cop_calc: "Wärme aus Durchfluss × ΔT",
    pth_title: "Wärme pro Tag gegen Außentemperatur", pth_sub: "Erzeugte Wärme pro Tag (Heizen + Warmwasser) gegen mittlere Außentemperatur; heute nicht enthalten",
    pth_day: "Wärme des Tages", pth_trend: "Trend (gestrichelt: verlängert)", y_kwhth_day: "kWh Wärme / Tag", x_out_mean: "Mittlere Außentemperatur des Tages (°C)",
    pth_avg: "im Mittel", pth_base: "Norm-Außentemp. {t} °C", pth_nom: "Wärmepumpe {p} kW = {k} kWh/Tag",
    pth_stats: "≈ {b} kWh/Tag bei {tb} °C (Norm-Außentemperatur), also {kw} kW dauerhaft · {z} kWh/Tag bei 0 °C · {s} kWh/Tag pro °C kälter · kein Heizen über {x} °C",
    pth_dhw: "Inkl. Warmwasser ≈ {d} kWh/Tag im Mittel",
    pth_max: "Stündliche Heizleistung bis {m} kW (95. Perzentil)", pth_calc: "Wärme = Durchfluss × 1,163 × (Vorlauf − Rücklauf)",
    pth_cov_ok: "Die Wärmepumpe ({p} kW) deckt den Bedarf bei Norm-Außentemperatur, {m} kW Reserve.",
    pth_cov_bad: "Unter ≈ {t} °C übersteigt der Bedarf die {p} kW der Wärmepumpe: der Heizstab kann anspringen.",
    pth_base_note: "Norm-Außentemperatur −10 °C als Standard: base_temp und heat_pump_power einstellen zum Vergleich.",
    pthc_title: "Kühlung pro Tag gegen Außentemperatur", pthc_sub: "Kühlenergie pro Tag gegen mittlere Außentemperatur",
    pthc_day: "Kühlung des Tages", y_kwhc_day: "kWh Kälte / Tag", pthc_base: "Hitzewelle {t} °C",
    pthc_stats: "≈ {b} kWh Kälte/Tag bei {tb} °C · {s} kWh/Tag pro °C wärmer · Kühlung ab ca. {z} °C",
    cyc_title: "Starts und Takte", starts_day: "Starts pro Tag", cycle_min: "Mittlere Laufzeit pro Start (min)",
    cyc_stats: "{s} Starts/Tag · {m} min pro Takt · {h} h Laufzeit/Tag", cyc_warn: "Kurztakten: im Mittel unter 20 min",
    sol_title: "Wärmepumpe und PV", sol_sub: "Mittleres Tagesprofil im Zeitraum", pac: "Wärmepumpe", pv: "PV-Erzeugung", dhw_h: "Warmwasser",
    x_hour: "Stunde", y_w: "Mittlere Leistung (W)", sol_stats: "{c}% des WP-Stroms während PV-Erzeugung",
    sol_tip: "Warmwasser meist um {h}:00; PV-Spitze {a}:00–{b}:00.", sol_ok: "Warmwasser läuft schon zur PV-Spitze.",
    mon_title: "Monatsübersicht", mon_sub: "Wärmepumpen-Strom nach Verwendung · Kosten zum aktuellen Preis ({p}/kWh)",
    heating: "Heizen", dhw: "Warmwasser", cooling: "Kühlen", total: "Gesamt", kwh_dju: "kWh/Gradtag", y_kwh: "kWh",
    nodata: "Keine Statistik für: {e}", nodata_short: "Noch zu wenig Daten für diesen Zeitraum",
    days: "Tage", day: "Tag", h: "h",
  },
  en: {
    default_title: "Heat pump", aria: "Heat pump diagram",
    b_frost: "Frost protection", b_cond: "Condensation guard", b_otc: "DHW one-time charge", xp_title: "Show refrigerant circuit data",
    k_elec: "Electric", k_inv: "Inverter", k_th: "Thermal", k_cop: "Live COP", k_today: "Today", k_comp: "Compressor",
    xp_head: "Refrigerant circuit", x_sh: "Superheat", x_sc: "Subcooling", x_te: "Evap. temp.", x_tc: "Cond. temp.",
    prep: "Preparing", dhw_circ: "DHW · circulation",
    vm_heating: "Heating mode", vm_cooling: "Cooling mode", vm_heatingCooling: "Heating + cooling", vm_standby: "Standby",
    fan_mod: "Modulation {m}%", fan_on: "Fan running", fan_off: "Fan stopped",
    target: "target {t} °C", setpoint: "Setpoint {t} °C", dhw_mode_l: "DHW · {m}",
    comp_on: "Compressor running", comp_off: "Compressor off",
    th_calc: "flow × ΔT", th_tank: "to tank", th_cool: "floor cooling", th_floor: "to floor",
    s_heat: "Heat", s_dhw: "DHW", s_cool: "Cool", starts_s: "{n} starts", h_per: "{v} h/start",
    tag_suc: "SUCTION", tag_dis: "DISCHARGE", tag_liq: "LIQUID LINE", tag_exp: "AFTER EXPANSION",
    l_bp: "LP", l_hp: "HP", l_tevap: "Evap.", l_tcond: "Cond.", l_asp: "Suction", l_dis: "Discharge", l_sh: "SH", l_sr: "SC",
    below_air: "{d} K below outdoor air", below_ret: "{d} K below water return",
    sh_calc: "calc. {v} K", sh_calced: "calculated", sh_low: "low · liquid floodback risk", sh_ok: "normal (2–10 K)", sh_high: "high · low refrigerant charge?",
    sc_out: "condenser outlet", sc_calc: "Cond. − liquid {v} °C",
    sat_at: "saturation at {p} bar", te_liq: "≈ evap. liquid · LP ≈ {p} bar", tc_sc: "liquid + SC · HP ≈ {p} bar",
    m_out: "Out", m_sup: "Flow", m_dhw: "Tank", m_pow: "Elec.", sh_heat: "Heating", sh_dhw: "DHW", sh_dhwc: "DHW · circ.", sh_cool: "Cooling",
    sugg_head: "Recommendation",
    dew_avg: "average of {n} sensors", y_eer: "EER",
    au_head: "Automations", au_cond: "Condensation protection", au_ant: "Forecast-anticipated heating curve",
    au_off: "Disabled", au_idle: "Standby", au_watch: "Monitoring", au_stop: "Heat pump stopped", au_on: "Active", au_bonus: "Bonus {b} K", au_stop_b: "Stopped · dew point",
    au_enable: "Enable", au_disable: "Disable", au_confirm: "Confirm?", au_none: "No action yet.",
    au_c_off: "Cooling is not stopped when the floor water gets close to the dew point.",
    au_c_idle: "Only acts in cooling: stops the heat pump for {d} min if flow − dew point drops below {s} K.",
    au_c_watch: "Flow − dew point margin: {m} K (threshold {s} K)", au_c_count: " · {c} stop(s) today",
    au_c_stop: "Automatic restart in {r} min (around {h})",
    au_a_off: "Disabled by default: the heating curve follows your settings only (shift {d}).",
    au_a_on: "Shift {d}, no bonus. Bonus when the {h} h forecast drops by {s} °C or more.",
    au_a_bonus: "Shift {d} = your base {b} + {n} K bonus, to charge the floor before the cold.",
    au_help: "Settings: Settings › Devices & services › Helpers (“PAC · …”). Every action is detailed in the Logbook.",
    dew_l: "Dew point", dew_title: "Dew point", dew_margin: "margin {m} K · {s}", margin_s: "margin {m} K", hr: "RH",
    dst_ok: "OK", dst_warn: "tight", dst_risk: "low", dst_bad: "condensation", dst_none: "",
    dew_sub_m: "margin {m} K · flow {s} °C", dew_sub_r: "{n} · RH {h}%", living: "Living room", m_dew: "Dew",
    season_heat: "Heating", season_cool: "Cooling", d_season: "Summer",
    cdew_title: "Cooling flow and dew point", cdew_sub: "Cooling hours (hourly means): flow temperature, house dew point and safety margin",
    l_sup_c: "Cooling flow", l_dew: "Dew point", l_safe: "Dew point + {m} K", y_c: "°C",
    c_nocool: "No cooling hours in this period.", c_nodew: "No humidity data: dew point unavailable.",
    c_bad: "Condensation likely: the flow went below the dew point for {h} h.",
    c_risk: "Low dew point margin (min {m} K): raise the cooling flow temperature by at least {d} K.",
    c_room: "Comfortable margin (min {m} K): the cooling flow could go about {d} K lower for more cooling.",
    c_over: "Room {d} K below the cooling setpoint: raise the setpoint or the cooling flow to save energy.",
    c_ok: "Cooling is well set: enough dew point margin.",
    cr_dew: "Average dew point {d} °C · average flow {s} °C", cr_min: "Minimum margin {m} K (5% of hours) · average {a} K",
    cr_below: "{h} h below the {m} K safety margin", cr_room_hi: "Room {d} K above the cooling setpoint ({c} °C)",
    cr_room_lo: "Room {d} K below the cooling setpoint ({c} °C)",
    c_note: "The cooling flow temperature is set in the heat pump installer menu: the card does not change it.",
    c_since: "{h} h of cooling analysed",
    csig_title: "Cooling signature", csig_sub: "Daily cooling electricity vs average outdoor temperature",
    csig_stats: "{s} kWh per °C hotter · cooling starts around {t} °C",
    eer_title: "EER vs outdoor temperature", eer_sub: "Daily EER: cooling produced (flow × ΔT) / electricity used",
    eer_stats: "Average EER {c} over {d} days · {g} per °C",
    dly_title_c: "Cooling consumption and outdoor temperature", dly_sub_c: "Cooling electricity per day and average outdoor temperature of the day",
    sol_stats_c: "{c}% of heat pump electricity used during PV production (upper bound): cooling follows the sun",
    st_auto: "Curve driven by an automation ({e} is on): recommendation paused.",
    raw_hist: "Raw history used for: {e} (no long-term statistics, {d} days max). Add a state_class to keep full history.",
    dly_title: "Consumption and outdoor temperature", dly_sub: "Heat pump electricity per day and average outdoor temperature of the day",
    t_mean: "Avg outdoor temp. (°C)", t_mean_s: "Avg temp.", y_kwh_d: "kWh/day",
    dly_stats: "{k} kWh/day on average for an average outdoor temperature of {t} °C",
    tab_schema: "Diagram", tab_opt: "Optimization", loading: "Loading history…", refresh: "Refresh",
    updated: "Updated at {t}", d: "{n} d",
    curve_title: "Heating curve", curve_sub: "Flow temperature vs outdoor temperature while heating (hourly means)",
    cur_curve: "Current curve", sug_curve: "Suggested curve", measured: "Measured", x_out: "Outdoor temperature (°C)", y_sup: "Flow (°C)",
    slope: "the slope", shift: "the shift", slope_n: "slope", shift_n: "shift",
    st_ok: "Setting is fine: leave it as is.", st_wait: "Last change {d} days ago. Wait {r} more days for the floor to settle.",
    st_wait0: "Curve changed today. Wait {r} days for the floor to settle.",
    st_insufficient: "Not enough heating data since the last change ({h} h of the 48 needed).",
    st_change: "Change {param} from {from} to {to}", st_noentity: "Heating curve slope / shift entities not found: no recommendation.",
    gain: "Estimated gain ≈ {g}% COP, about {k} kWh/month", comfort: "More comfort, about {k} kWh/month extra",
    conf: "{c} confidence", conf_high: "High", conf_med: "Medium", conf_low: "Low",
    apply: "Apply", confirm_q: "Change your heat pump's {param_n} from {from} to {to} via ViCare?", cancel: "Cancel", confirm: "Confirm",
    applied: "Setting sent. Next recommendation in 4 days.", apply_err: "Failed: {e}",
    r_warm_mild: "Room {d} K above setpoint in mild weather ({t} °C)", r_cool_mild: "Room {d} K below setpoint in mild weather ({t} °C)",
    r_warm_cold: "Room {d} K above setpoint in cold weather ({t} °C)", r_cool_cold: "Room {d} K below setpoint in cold weather ({t} °C)",
    r_ok: "Room within ±0.3 K of setpoint", r_short: "Short cycles in mild weather: {m} min on average, {s} starts/day",
    r_long: "Compressor running {h} h/day in cold weather", r_spread: "Outdoor temperature range too narrow to judge the slope",
    r_one: "One change at a time, then 4–5 days of observation.", since: "Analysis since {d} · {h} h of heating",
    sig_title: "Energy signature", sig_sub: "Daily heating electricity vs average outdoor temperature",
    y_kwh_day: "kWh/day", sig_stats: "{s} kWh per °C colder · heating stops around {t} °C",
    cop_title: "COP vs outdoor temperature", cop_sub: "Daily COP: heat produced / electricity used",
    y_cop: "COP", cop_stats: "Average COP {c} over {d} days · {g} per °C", cop_calc: "heat computed from flow × ΔT",
    pth_title: "Daily heat produced vs outdoor temperature", pth_sub: "Total heat produced each day (heating + DHW) vs the day's average outdoor temperature; today excluded",
    pth_day: "Heat of the day", pth_trend: "Trend (dashed: extended)", y_kwhth_day: "kWh of heat / day", x_out_mean: "Average outdoor temperature of the day (°C)",
    pth_avg: "on average", pth_base: "Design temp. {t} °C", pth_nom: "Heat pump {p} kW = {k} kWh/day",
    pth_stats: "≈ {b} kWh/day at {tb} °C (design temperature), i.e. {kw} kW continuously · {z} kWh/day at 0 °C · {s} kWh/day per °C colder · no heating above {x} °C",
    pth_dhw: "Including DHW ≈ {d} kWh/day on average (counted in each point and in the trend)",
    pth_max: "Hourly heating output up to {m} kW (95th percentile)", pth_calc: "heat = flow × 1.163 × (flow − return temp.) when higher than the sensor",
    pth_cov_ok: "The heat pump ({p} kW) covers the demand at the design temperature, {m} kW to spare.",
    pth_cov_bad: "Below ≈ {t} °C the demand exceeds the heat pump's {p} kW: the backup heater may run.",
    pth_base_note: "Design temperature −10 °C by default: set base_temp (your area's minimum outdoor temperature) and heat_pump_power (your heat pump's output, kW) to compare.",
    pthc_title: "Daily cooling produced vs outdoor temperature", pthc_sub: "Cooling energy produced each day (flow × ΔT) vs the day's average outdoor temperature",
    pthc_day: "Cooling of the day", y_kwhc_day: "kWh of cooling / day", pthc_base: "Heat wave {t} °C",
    pthc_stats: "≈ {b} kWh of cooling per day at {tb} °C · {s} kWh/day per °C hotter · cooling starts around {z} °C",
    cyc_title: "Starts and cycles", starts_day: "Starts per day", cycle_min: "Average cycle length (min)",
    cyc_stats: "{s} starts/day · {m} min cycles · {h} h runtime/day", cyc_warn: "Short cycling: under 20 min on average",
    sol_title: "Heat pump and solar", sol_sub: "Average hourly profile over the period", pac: "Heat pump", pv: "PV production", dhw_h: "DHW heating",
    x_hour: "Hour", y_w: "Average power (W)", sol_stats: "{c}% of heat pump electricity used during PV production (upper bound)",
    sol_tip: "DHW mostly heated around {h}:00; average PV peak {a}:00–{b}:00: schedule DHW in that window (≈ {k} kWh/day).",
    sol_ok: "DHW already heats during the solar peak.",
    mon_title: "Monthly summary", mon_sub: "Heat pump electricity by use · cost at current price ({p}/kWh)",
    heating: "Heating", dhw: "DHW", cooling: "Cooling", total: "Total", kwh_dju: "kWh/HDD", y_kwh: "kWh",
    nodata: "No statistics for: {e}", nodata_short: "Not enough data for this period",
    days: "days", day: "day", h: "h",
  },
};

/* ------------------------------------------------------------------------------------------ */
/*  Optimisation : calculs                                                                     */
/* ------------------------------------------------------------------------------------------ */
const VC_SERIES = { heating: "#d95926", dhw: "#3987e5", cooling: "#199e70", pv: "#9085e9", neutral: "#c3c2b7" };

// Courbe de chauffe Viessmann : départ = consigne + décalage − pente × DAR × (1,4347 + 0,021 DAR + 247,9e-6 DAR²), DAR = ext − consigne
function vcCurveG(tOut, room) { const d = tOut - room; return d * (1.4347 + 0.021 * d + 247.9e-6 * d * d); }
function vcCurve(tOut, slope, shift, room) { return room + shift - slope * vcCurveG(tOut, room); }

function vcLinReg(pts) {
  const n = pts.length;
  if (n < 3) return null;
  let sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (const [x, y] of pts) { sx += x; sy += y; sxx += x * x; sxy += x * y; }
  const den = n * sxx - sx * sx;
  if (Math.abs(den) < 1e-9) return null;
  const b = (n * sxy - sx * sy) / den, a = (sy - b * sx) / n;
  return { a, b, f: (x) => a + b * x };
}
function vcQuantile(arr, q) {
  if (!arr.length) return null;
  const s = [...arr].sort((a, b) => a - b);
  const i = (s.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i);
  return s[lo] + (s[hi] - s[lo]) * (i - lo);
}
const vcMean = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : null);
const vcTs = (v) => (typeof v === "number" ? (v < 1e11 ? v * 1000 : v) : new Date(v).getTime());

function vcTicks(min, max, n = 5) {
  if (min == null || max == null || !isFinite(min) || !isFinite(max)) { min = 0; max = 1; }
  if (min === max) { min -= 1; max += 1; }
  const step0 = (max - min) / n, mag = Math.pow(10, Math.floor(Math.log10(step0))), err = step0 / mag;
  const step = (err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1) * mag;
  const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step;
  const ticks = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(+v.toFixed(10));
  return { lo, hi, ticks, step };
}

/* Graphique SVG générique : axes, grille, couches */
function vcPlot(o) {
  const W = o.w || 520, H = o.h || 250, m = { l: 48, r: 14, t: 12, b: 40 };
  const pw = W - m.l - m.r, ph = H - m.t - m.b;
  const cats = o.x.cats;
  let xt = cats ? null : vcTicks(o.x.min, o.x.max, Math.max(2, Math.min(o.x.n || 6, Math.floor(pw / 48))));
  if (xt && o.x.exact) xt = { lo: o.x.min, hi: o.x.max, step: xt.step, ticks: xt.ticks.filter((v) => v >= o.x.min && v <= o.x.max) };
  const yt = vcTicks(o.y.min, o.y.max, o.y.n || 5);
  const sx = cats ? (i) => m.l + ((i + 0.5) * pw) / cats.length : (v) => m.l + ((v - xt.lo) / (xt.hi - xt.lo)) * pw;
  const sy = (v) => m.t + ph - ((v - yt.lo) / (yt.hi - yt.lo)) * ph;
  const fy = o.y.fmt || ((v) => String(v));
  let g = "";
  for (const t of yt.ticks) g += `<line class="gl" x1="${m.l}" x2="${m.l + pw}" y1="${sy(t)}" y2="${sy(t)}"/><text class="tk" x="${m.l - 7}" y="${sy(t) + 4}" text-anchor="end">${fy(t)}</text>`;
  if (cats) {
    const every = Math.max(1, Math.ceil(cats.length / Math.max(2, Math.min(o.x.maxLabels || 10, Math.floor(pw / (o.x.labelW || 46))))));
    cats.forEach((c, i) => { if (i % every === 0) g += `<text class="tk" x="${sx(i)}" y="${m.t + ph + 17}" text-anchor="middle">${c}</text>`; });
  } else {
    const fx = o.x.fmt || ((v) => String(v));
    for (const t of xt.ticks) g += `<line class="gl gx" x1="${sx(t)}" x2="${sx(t)}" y1="${m.t}" y2="${m.t + ph}"/><text class="tk" x="${sx(t)}" y="${m.t + ph + 17}" text-anchor="middle">${fx(t)}</text>`;
  }
  g += `<line class="ax" x1="${m.l}" x2="${m.l + pw}" y1="${m.t + ph}" y2="${m.t + ph}"/>`;
  if (o.x.label) g += `<text class="al" x="${m.l + pw / 2}" y="${H - 4}" text-anchor="middle">${o.x.label}</text>`;
  if (o.y.label) g += `<text class="al" x="12" y="${m.t + ph / 2}" text-anchor="middle" transform="rotate(-90 12 ${m.t + ph / 2})">${o.y.label}</text>`;
  const ctx = { sx, sy, m, pw, ph, bw: cats ? pw / cats.length : 0, y0: sy(Math.max(yt.lo, Math.min(0, yt.hi))), xt, yt };
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img"${o.aria ? ` aria-label="${o.aria}"` : ""}><g>${g}</g>${o.layers(ctx)}</svg>`;
}
/* historique brut -> moyennes horaires pondérées dans le temps */
function vcResampleHourly(rows, t0, t1) {
  const pts = (rows || []).map((r) => [vcTs(r.lu ?? r.last_updated ?? r.lc ?? r.last_changed), parseFloat(r.s ?? r.state)])
    .filter(([t, v]) => isFinite(t) && isFinite(v)).sort((a, b) => a[0] - b[0]);
  const out = [];
  if (!pts.length) return out;
  const H = 3600000;
  const acc = new Map();
  for (let i = 0; i < pts.length; i++) {
    let a = Math.max(pts[i][0], t0);
    const b = Math.min(i + 1 < pts.length ? pts[i + 1][0] : t1, t1);
    const v = pts[i][1];
    while (a < b) {
      const h0 = Math.floor(a / H) * H, e = Math.min(b, h0 + H);
      const c = acc.get(h0) || [0, 0];
      c[0] += v * (e - a); c[1] += e - a;
      acc.set(h0, c);
      a = e;
    }
  }
  for (const [h0, [sv, sw]] of [...acc.entries()].sort((x, y) => x[0] - y[0])) if (sw > 600000) out.push({ start: h0, mean: sv / sw });
  return out;
}
const vcPath = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("");
const vcEsc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function vcBar(x, y, w, h, color, tip, roundTop = true) {
  if (h <= 0.5) return "";
  const r = Math.min(4, w / 2, h);
  const d = roundTop
    ? `M${x} ${y + h} V${y + r} Q${x} ${y} ${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h} Z`
    : `M${x} ${y + h} V${y} H${x + w} V${y + h} Z`;
  return `<path d="${d}" fill="${color}"${tip ? ` data-tip="${vcEsc(tip)}"` : ""}/>`;
}

const VC_OPT_CSS = `
.tabs{display:inline-flex;gap:2px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);border-radius:999px;padding:3px}
.tabs button{font:600 12.5px inherit;font-family:inherit;color:#9aa3ad;background:transparent;border:0;border-radius:999px;padding:5px 12px;cursor:pointer}
.tabs button[aria-selected="true"]{background:rgba(255,255,255,.12);color:#e6e9ee}
.tabs button:focus-visible{outline:2px solid #c9b3ff;outline-offset:1px}
.hname{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
#v_opt{display:none;padding:6px 14px 16px;position:relative;container-type:inline-size}
.opt #v_opt{display:block}.opt #v_schema{display:none}
.obar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:4px 2px 12px}
.seg{display:inline-flex;border:1px solid rgba(255,255,255,.1);border-radius:999px;overflow:hidden}
.seg button{font:500 12px inherit;font-family:inherit;color:#9aa3ad;background:transparent;border:0;padding:5px 11px;cursor:pointer}
.seg button[aria-pressed="true"]{background:rgba(255,255,255,.12);color:#e6e9ee}
.obtn{font:500 12px inherit;font-family:inherit;color:#c9d1da;background:transparent;border:1px solid rgba(255,255,255,.12);border-radius:999px;padding:5px 11px;cursor:pointer}
.omuted{font-size:12px;color:#7f8994}
.ogrid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.opanel{background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);border-radius:14px;padding:14px 14px 10px;min-width:0}
.opanel.wide{grid-column:1/-1}
.ot{font-size:14.5px;font-weight:600;margin:0}.os{font-size:12px;color:#9aa3ad;margin:2px 0 8px}
.ostat{font-size:12.5px;color:#c9d1da;margin:6px 0 2px;font-variant-numeric:tabular-nums}
.ostat.warn{color:#ffcf70}
.leg{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12px;color:#c9d1da;margin:0 0 4px}
.leg span{display:inline-flex;align-items:center;gap:6px}
.leg i{display:inline-block;width:12px;height:12px;border-radius:3px}
.leg i.ln{height:3px;border-radius:2px}.leg i.dash{height:0;border-top:3px dashed;width:14px;background:none!important}
.leg i.dot{border-radius:50%;width:9px;height:9px}
.chart{width:100%;height:auto;display:block;overflow:visible}
.chart text{paint-order:normal;stroke:none}
.chart .gl{stroke:rgba(255,255,255,.07);stroke-width:1}.chart .gx{stroke:rgba(255,255,255,.04)}
.chart .ax{stroke:rgba(255,255,255,.22);stroke-width:1}
.chart .tk{fill:#8b95a0;font-size:11.5px}.chart .al{fill:#9aa3ad;font-size:11.5px}
.chart [data-tip]{cursor:default}
.chart .hit{fill:transparent}
.chart .hit:hover+.dotv,.chart .hit:hover{stroke:#fff}
.chart .dotv{stroke:#17191d;stroke-width:2}
.chart .col:hover{fill:rgba(255,255,255,.05)}
.osug{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:14px;align-items:start}
.sugbox{background:rgba(201,179,255,.06);border:1px solid rgba(201,179,255,.2);border-radius:12px;padding:12px 14px}
.sugh{font-size:11.5px;letter-spacing:.8px;text-transform:uppercase;color:#c9b3ff;margin-bottom:6px}
.sugv{font-size:18px;font-weight:600;line-height:1.3}
.sugv.ok{color:#6fdc8c}.sugv.wait{color:#ffcf70}
.sugg{font-size:13px;color:#c9d1da;margin-top:6px}
.sugr{margin:10px 0 0;padding-left:18px;font-size:12.5px;color:#aeb7c1;display:grid;gap:3px}
.sugc{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:12px}
.cbadge{font-size:11.5px;padding:3px 9px;border-radius:999px;background:rgba(255,255,255,.06);color:#c9d1da}
.abtn{font:600 13px inherit;font-family:inherit;border-radius:9px;padding:8px 14px;cursor:pointer;border:1px solid rgba(201,179,255,.5);background:rgba(201,179,255,.16);color:#efe7ff}
.abtn.sec{background:transparent;border-color:rgba(255,255,255,.18);color:#c9d1da}
.abtn:disabled{opacity:.45;cursor:not-allowed}
.abtn:focus-visible,.obtn:focus-visible,.seg button:focus-visible{outline:2px solid #c9b3ff;outline-offset:2px}
.cfm{margin-top:12px;padding:10px 12px;border-radius:10px;background:rgba(255,207,112,.08);border:1px solid rgba(255,207,112,.3);font-size:13px}
.cfm .sugc{margin-top:8px}
.omsg{font-size:12.5px;margin-top:8px}.omsg.ok{color:#6fdc8c}.omsg.err{color:#ff7a6b}
.onote{font-size:12px;color:#7f8994;padding:18px 4px;text-align:center}
.cur{font-size:12.5px;color:#9aa3ad;margin-top:8px}
.vtip{position:absolute;pointer-events:none;background:#0d0f12;border:1px solid rgba(255,255,255,.14);color:#e6e9ee;font-size:12px;
  padding:6px 9px;border-radius:8px;white-space:pre;z-index:5;box-shadow:0 6px 20px rgba(0,0,0,.4);display:none;line-height:1.4}
.ostack{display:grid;gap:4px}
.djurow{display:grid;font-size:11px;color:#8b95a0;text-align:center;margin:0 14px 0 48px;font-variant-numeric:tabular-nums}
@container (max-width:720px){.ogrid{grid-template-columns:1fr}.osug{grid-template-columns:1fr}}
@container (max-width:480px){.djurow,.djulab{display:none}.opanel{padding:12px 10px 8px}}
`;

/* Mélangé dans VitocalCard : chargement, analyse, rendu de l'onglet Optimisation */
const VcOptMixin = {
  _lang() { return vcLang(this._hass, this._config); },
  _lbl(group, key) { const L = VC_LABELS[this._lang()] || VC_LABELS.fr; return (L[group] && L[group][key]) || VC_LABELS.fr[group][key] || key; },

  _t(k, vars) {
    const lang = vcLang(this._hass, this._config);
    let s = (VC_I18N[lang] && VC_I18N[lang][k]) || VC_I18N.fr[k] || k;
    if (vars) for (const [a, b] of Object.entries(vars)) s = s.split(`{${a}}`).join(b);
    return s;
  },

  _optInit() {
    const r = this.shadowRoot;
    let tab = "schema";
    try { tab = localStorage.getItem("waermepumpe-card-tab") || "schema"; } catch (e) { /* ignore */ }
    if (this._config.show_optimization === false) tab = "schema";
    this._tab = tab;
    this._optDays = Number(this._config.optimization_days) || 30;
    this._optSeason = ["heat", "cool"].includes(this._config.optimization_season) ? this._config.optimization_season : null; // null = automatique au premier chargement
    r.getElementById("tabs").addEventListener("click", (ev) => {
      const b = ev.target.closest("button[data-tab]");
      if (!b) return;
      this._setTab(b.dataset.tab);
    });
    const opt = r.getElementById("v_opt");
    opt.addEventListener("click", (ev) => {
      const p = ev.target.closest("[data-days]");
      if (p) { this._optDays = p.dataset.days === "season" ? "season" : Number(p.dataset.days); this._optLoad(true); return; }
      const ss = ev.target.closest("[data-season]");
      if (ss) {
        this._optSeason = ss.dataset.season;
        const m = new Date().getMonth();
        if (this._optSeason === "cool" && this._optDays !== "season" && (m < 4 || m > 8)) { this._optDays = "season"; this._optLoad(true); }
        else if (this._optSeason === "heat" && this._optDays === "season") { this._optDays = 30; this._optLoad(true); }
        else this._optRender();
        return;
      }
      if (ev.target.closest("#o_refresh")) { this._optLoad(true); return; }
      if (ev.target.closest("#o_apply")) { this._optConfirm = true; this._optRender(); return; }
      if (ev.target.closest("#o_cancel")) { this._optConfirm = false; this._optRender(); return; }
      if (ev.target.closest("#o_confirm")) { this._optApply(); return; }
    });
    const tip = r.getElementById("vtip");
    opt.addEventListener("pointermove", (ev) => {
      const el = ev.target.closest && ev.target.closest("[data-tip]");
      if (!el) { tip.style.display = "none"; return; }
      tip.textContent = el.getAttribute("data-tip");
      tip.style.display = "block";
      const box = opt.getBoundingClientRect();
      let x = ev.clientX - box.left + 14, y = ev.clientY - box.top + 14;
      const tw = tip.offsetWidth, th = tip.offsetHeight;
      if (x + tw > box.width - 4) x = ev.clientX - box.left - tw - 12;
      if (y + th > box.height - 4) y = ev.clientY - box.top - th - 12;
      tip.style.left = `${Math.max(4, x)}px`; tip.style.top = `${Math.max(4, y)}px`;
    });
    opt.addEventListener("pointerleave", () => { tip.style.display = "none"; });
    if (window.ResizeObserver) {
      new ResizeObserver(() => {
        const w = r.getElementById("o_body").clientWidth;
        if (this._optData && this._tab === "opt" && w && Math.abs(w - (this._optCW || 0)) > 40) this._optRender();
      }).observe(r.getElementById("o_body"));
    }
    this._applyTab();
  },

  _setTab(tab) {
    this._tab = tab;
    try { localStorage.setItem("waermepumpe-card-tab", tab); } catch (e) { /* ignore */ }
    this._applyTab();
  },

  _applyTab() {
    const r = this.shadowRoot;
    const card = r.querySelector("ha-card");
    const isOpt = this._tab === "opt" && this._config.show_optimization !== false;
    card.classList.toggle("opt", isOpt);
    r.getElementById("tabs").style.display = this._config.show_optimization === false ? "none" : "";
    r.querySelectorAll("#tabs button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === (isOpt ? "opt" : "schema"))));
    r.getElementById("tab_s").textContent = this._t("tab_schema");
    r.getElementById("tab_o").textContent = this._t("tab_opt");
    if (isOpt) {
      const stale = !this._optData || Date.now() - this._optData.at > 30 * 60 * 1000;
      if (stale && !this._optLoading) this._optLoad(false);
      else this._optRender();
    }
  },

  async _optLoad(force) {
    if (this._optLoading) return;
    this._optLoading = true;
    this._optMsg = null; this._optConfirm = false;
    this._optRender();
    try {
      this._optData = await this._optFetch();
      this._optData.analysis = this._optAnalyze(this._optData);
    } catch (e) {
      this._optData = { at: Date.now(), error: String((e && e.message) || e) };
    }
    this._optLoading = false;
    this._optRender();
  },

  async _optFetch() {
    const hass = this._hass;
    if (!this._optSeasonInit) {
      this._optSeasonInit = true;
      const m = new Date().getMonth();
      if (!this._optSeason) { const S0 = this._computeState(); this._optSeason = S0.cooling || S0.vMode === "cooling" || (m >= 5 && m <= 7) ? "cool" : "heat"; }
      if (this._optSeason === "cool" && (m < 4 || m > 8)) this._optDays = "season"; // hors saison : dernier été
    }
    let now = new Date(), start, days;
    if (this._optDays === "season") {
      let y = now.getFullYear(); if (now.getMonth() < 4) y -= 1;
      start = new Date(y, 4, 1);
      now = new Date(Math.min(now.getTime(), new Date(y, 9, 1).getTime()));
      days = Math.round((now - start) / 86400000);
    } else { days = this._optDays; start = new Date(now.getTime() - days * 86400000); }
    this._optRangeDays = days;
    const yearStart = new Date(now.getFullYear() - 1, now.getMonth(), 1);
    const id = (k) => this._eid(k);
    const hourlyKeys = ["outside_temp", "supply_temp", "return_temp", "room_temp", "power", "thermal_power", "pv_power", "flow"];
    const dailyKeys = ["outside_temp", "energy_heating_today", "energy_dhw_today", "energy_cooling_today", "energy_today", "compressor_hours", "compressor_starts"];
    const monthKeys = ["energy_heating_today", "energy_dhw_today", "energy_cooling_today", "energy_today"];
    const dewIds = [this._eid("dew_point"), ...this._dewRooms().flatMap((r) => [r.temp, r.hum])].filter(Boolean);
    const ids = (keys) => [...new Set([...keys.map(id).filter(Boolean), ...(keys === hourlyKeys ? dewIds : [])])];
    const units = { energy: "kWh", power: "W", temperature: "°C" };
    const call = (msg) => hass.callWS(msg);
    const allIds = ids([...hourlyKeys, ...dailyKeys]);
    const [meta, hourly, daily, monthly, yearDaily, hist] = await Promise.all([
      call({ type: "recorder/get_statistics_metadata", statistic_ids: allIds }).catch(() => []),
      call({ type: "recorder/statistics_during_period", start_time: start.toISOString(), end_time: now.toISOString(), statistic_ids: ids(hourlyKeys), period: "hour", types: ["mean"], units }),
      call({ type: "recorder/statistics_during_period", start_time: start.toISOString(), end_time: now.toISOString(), statistic_ids: ids(dailyKeys), period: "day", types: ["mean", "change"], units }),
      call({ type: "recorder/statistics_during_period", start_time: yearStart.toISOString(), end_time: now.toISOString(), statistic_ids: ids(monthKeys), period: "month", types: ["change"], units }),
      id("outside_temp") ? call({ type: "recorder/statistics_during_period", start_time: yearStart.toISOString(), end_time: now.toISOString(), statistic_ids: [id("outside_temp")], period: "day", types: ["mean"], units }) : {},
      ids(["heating_curve_slope", "heating_curve_shift"]).length
        ? call({ type: "history/history_during_period", start_time: new Date(now.getTime() - 120 * 86400000).toISOString(), end_time: now.toISOString(), entity_ids: ids(["heating_curve_slope", "heating_curve_shift"]), minimal_response: true, no_attributes: true, significant_changes_only: false }).catch(() => ({}))
        : {},
    ]);
    const metaUnit = {};
    for (const mm of meta || []) metaUnit[mm.statistic_id] = mm.statistics_unit_of_measurement;
    // capteurs sans statistiques long terme : repli sur l'historique brut (rétention du recorder)
    const missing = ids(hourlyKeys).filter((sid) => !hourly[sid] || !hourly[sid].length);
    const rawHist = [];
    if (missing.length) {
      const raw = await call({ type: "history/history_during_period", start_time: start.toISOString(), end_time: now.toISOString(), entity_ids: missing, minimal_response: true, no_attributes: true, significant_changes_only: false }).catch(() => ({}));
      for (const sid of missing) {
        const rs = vcResampleHourly(raw[sid], start.getTime(), now.getTime());
        if (rs.length) { hourly[sid] = rs; rawHist.push({ sid, days: Math.round((now.getTime() - rs[0].start) / 86400000) }); }
      }
    }
    return { at: Date.now(), days, start: start.getTime(), end: now.getTime(), hourly, daily, monthly, yearDaily, hist, metaUnit, rawHist };
  },

  /* indexe des séries statistiques par horodatage */
  _optSeries(block, key, field) {
    const sid = this._eid(key);
    const out = new Map();
    if (!sid || !block || !block[sid]) return out;
    for (const row of block[sid]) {
      const v = row[field];
      if (v != null && isFinite(v)) out.set(vcTs(row.start), v);
    }
    return out;
  },

  _optSeriesId(block, sid, field) {
    const out = new Map();
    if (!sid || !block || !block[sid]) return out;
    for (const row of block[sid]) { const v = row[field]; if (v != null && isFinite(v)) out.set(vcTs(row.start), v); }
    return out;
  },

  _optAnalyze(D) {
    const cfg = this._config, A = { missing: [] };
    const H = (k) => this._optSeries(D.hourly, k, "mean");
    const out = H("outside_temp"), sup = H("supply_temp"), ret = H("return_temp"), room = H("room_temp");
    const pw = H("power"), pv = H("pv_power"), flow = H("flow");
    let th = H("thermal_power");
    const thUnit = D.metaUnit[this._eid("thermal_power")];
    const thIsW = ["W", "kW", "MW"].includes(thUnit); // converti en W par HA
    const dhwThr = Number(cfg.dhw_threshold) || 40;
    for (const [k, s] of [["outside_temp", out], ["supply_temp", sup], ["power", pw]]) if (!s.size && this._eid(k)) A.missing.push(this._eid(k));

    // ---- réglages actuels de la courbe ----
    const slopeId = this._eid("heating_curve_slope"), shiftId = this._eid("heating_curve_shift");
    const slope = this._n("heating_curve_slope"), shift = this._n("heating_curve_shift");
    const climate = this._st("climate");
    const setp = this._n("normal_temp") ?? (climate ? Number(climate.attributes.temperature) : 21) ?? 21;
    A.curve = { slope, shift, setp, slopeId, shiftId };
    if (slopeId) { const a = this._st("heating_curve_slope").attributes; A.curve.slopeStep = Number(a.step) || 0.1; A.curve.slopeMin = a.min ?? 0.2; A.curve.slopeMax = a.max ?? 3.5; }
    if (shiftId) { const a = this._st("heating_curve_shift").attributes; A.curve.shiftStep = Number(a.step) || 1; A.curve.shiftMin = a.min ?? -13; A.curve.shiftMax = a.max ?? 40; }

    // ---- date du dernier changement de courbe (historique) ----
    let lastChange = null;
    for (const eid of [slopeId, shiftId]) {
      const rows = (D.hist && D.hist[eid]) || [];
      let prev = null;
      for (const r of rows) {
        const v = r.s ?? r.state, t = vcTs(r.lu ?? r.last_updated ?? r.last_changed);
        if (v == null || v === "unavailable" || v === "unknown") continue;
        if (prev != null && v !== prev) lastChange = Math.max(lastChange || 0, t);
        prev = v;
      }
    }
    A.lastChange = lastChange;
    const from = Math.max(D.start, lastChange ? lastChange + 12 * 3600000 : 0);
    A.from = from;

    // ---- heures de chauffage (hors ECS) ----
    const heatPts = [], devPts = [];
    let heatHours = 0;
    for (const [t, to] of out) {
      const s = sup.get(t), p = pw.get(t);
      if (s != null && p != null && p > 250 && s < dhwThr && to < 16 && s > to + 3) {
        heatPts.push({ t, x: to, y: s, after: t >= from });
        if (t >= from) heatHours++;
      }
      const rm = room.get(t);
      if (rm != null && t >= from && to < 15) devPts.push([to, rm - setp]);
    }
    A.heatPts = heatPts; A.heatHours = heatHours;

    // ---- journalier ----
    const Dm = (k, f) => this._optSeries(D.daily, k, f);
    const dOut = Dm("outside_temp", "mean");
    let dHeat = Dm("energy_heating_today", "change");
    A.sigSrc = "heating";
    if (!dHeat.size) { dHeat = Dm("energy_today", "change"); A.sigSrc = "total"; }
    const dDhw = Dm("energy_dhw_today", "change"), dHrs = Dm("compressor_hours", "change"), dSt = Dm("compressor_starts", "change");
    const dayKeys = [...new Set([...dOut.keys(), ...dHeat.keys(), ...dSt.keys()])].sort((a, b) => a - b);
    // jour en cours exclu (incomplet)
    const today0 = new Date(Math.min(Date.now(), D.end || Date.now())); if (!D.end || D.end >= Date.now() - 3600000) today0.setHours(0, 0, 0, 0);
    const fullDays = dayKeys.filter((t) => t < today0.getTime());

    // consommation journalière et température moyenne
    A.daily = fullDays.filter((t) => dHeat.has(t) || dDhw.has(t) || dOut.has(t)).map((t) => ({
      t, out: dOut.get(t) ?? null, heat: Math.max(0, dHeat.get(t) || 0), dhw: A.sigSrc === "heating" ? Math.max(0, dDhw.get(t) || 0) : 0,
    }));
    A.rawHist = D.rawHist || [];
    // signature
    A.sig = fullDays.filter((t) => dOut.has(t) && dHeat.has(t)).map((t) => ({ t, x: dOut.get(t), y: Math.max(0, dHeat.get(t)) }));
    const sigFit = A.sig.filter((p) => p.x < 15 && p.y > 0.3).map((p) => [p.x, p.y]);
    A.sigReg = sigFit.length >= 5 ? vcLinReg(sigFit) : null;

    // cycles
    A.cyc = fullDays.filter((t) => dSt.has(t)).map((t) => {
      const st = Math.max(0, dSt.get(t)), hr = dHrs.has(t) ? Math.max(0, dHrs.get(t)) : null;
      return { t, starts: st, hours: hr, cycle: hr != null && st > 0 ? (hr * 60) / st : null, out: dOut.get(t) };
    });

    // ---- chaleur produite heure par heure ----
    // Pour chaque heure : capteur de puissance thermique s'il existe, et débit × 1,163 × (départ − retour).
    // On garde la plus grande des deux : un capteur template qui renvoie 0 sous condition (ex. pièce chaude)
    // sous-estimerait la chaleur réellement produite.
    const thMax = cfg.heat_pump_power != null ? Number(cfg.heat_pump_power) * 2.5 : 20; // kW, au-delà : pic de mesure
    let thCalc = false;
    const heatH = new Map(); // t -> { kw, dhw }
    for (const t of new Set([...th.keys(), ...flow.keys()])) {
      let tv = th.get(t);
      if (tv != null) tv = thIsW ? tv / 1000 : tv;
      const f = flow.get(t), s = sup.get(t), r = ret.get(t);
      // ΔT < 0,3 K : bruit de sonde quand la PAC ne chauffe pas (la pompe peut tourner seule)
      const calc = f != null && s != null && r != null && f > 0 && s - r >= 0.3 ? f * 1.163 * (s - r) : null;
      if (calc != null && (tv == null || calc > tv)) { if (calc > 0.05 && !(tv > 0)) thCalc = true; tv = calc; }
      if (tv == null || !(tv > 0) || tv > thMax) continue; // nul, froid ou pic aberrant
      heatH.set(t, { kw: tv, dhw: s != null && s >= dhwThr });
    }

    // COP journalier : chaleur / électricité
    const byDay = new Map();
    for (const [t, p] of pw) {
      const d0 = new Date(t); d0.setHours(0, 0, 0, 0);
      const k = d0.getTime();
      if (k >= today0.getTime()) continue;
      const e = byDay.get(k) || { el: 0, th: 0 };
      e.el += p / 1000;
      const h = heatH.get(t);
      if (h) e.th += h.kw;
      byDay.set(k, e);
    }
    A.copCalc = thCalc;
    A.cop = [...byDay.entries()].filter(([k, e]) => e.el > 1 && e.th > 0 && dOut.has(k)).map(([k, e]) => ({ t: k, x: dOut.get(k), y: clamp(e.th / e.el, 0, 9) }));
    A.copReg = A.cop.length >= 5 ? vcLinReg(A.cop.map((p) => [p.x, p.y])) : null;

    // ---- chaleur totale produite par jour (kWh) selon la température extérieure moyenne du jour ----
    const thDay = new Map(); // jour -> { heat, dhw, n }
    const hourKw = [];
    for (const [t, h] of heatH) {
      const d0 = new Date(t); d0.setHours(0, 0, 0, 0);
      const k = d0.getTime();
      if (k >= today0.getTime()) continue;
      const e = thDay.get(k) || { heat: 0, dhw: 0 };
      if (h.dhw) e.dhw += h.kw; else { e.heat += h.kw; hourKw.push(h.kw); }
      thDay.set(k, e);
    }
    // heures couvertes par jour (débit ou capteur thermique présent) : un jour incomplet fausserait le total
    const cover = new Map();
    for (const t of new Set([...th.keys(), ...flow.keys()])) { const d0 = new Date(t); d0.setHours(0, 0, 0, 0); cover.set(d0.getTime(), (cover.get(d0.getTime()) || 0) + 1); }
    A.pth = { days: [...thDay.entries()].filter(([k, e]) => (cover.get(k) || 0) >= 20 && dOut.has(k) && e.heat + e.dhw > 0)
      .map(([k, e]) => ({ t: k, x: dOut.get(k), y: e.heat + e.dhw, heat: e.heat, dhw: e.dhw })) };
    // tendance calculée sur le chauffage seul (l'ECS ne dépend presque pas de l'extérieur), puis décalée de l'ECS moyenne
    A.pth.dhwAvg = vcMean(A.pth.days.map((p) => p.dhw)) || 0;
    const fitH = A.pth.days.filter((p) => p.x < 15 && p.heat > 0.5);
    const rh = fitH.length >= 5 ? vcLinReg(fitH.map((p) => [p.x, p.heat])) : null;
    A.pth.reg = rh && rh.b < 0 ? { a: rh.a + A.pth.dhwAvg, b: rh.b, f: (x) => Math.max(0, rh.f(x)) + A.pth.dhwAvg, stop: -rh.a / rh.b } : null;
    A.pth.p95 = hourKw.length >= 10 ? vcQuantile(hourKw, 0.95) : null;

    // ---- rafraîchissement : point de rosée horaire, heures de froid, EER, signature froid ----
    const dewH = new Map();
    const dDirect = this._optSeriesId(D.hourly, this._eid("dew_point"), "mean");
    if (dDirect.size) for (const [t, v] of dDirect) dewH.set(t, v);
    else {
      const rs = this._dewRooms().map((r) => ({ t: this._optSeriesId(D.hourly, r.temp, "mean"), h: this._optSeriesId(D.hourly, r.hum, "mean") }));
      const keysT = new Set(); rs.forEach((r) => r.t.forEach((_, k) => keysT.add(k)));
      for (const t of keysT) {
        const v = rs.map((r) => { const a = r.t.get(t), b = r.h.get(t); return a != null && b != null ? vcDew(a, b) : null; }).filter((x) => x != null);
        if (v.length) dewH.set(t, cfg.dew_method === "max" ? Math.max(...v) : vcMean(v));
      }
    }
    const coolH = [];
    for (const [t, s] of sup) {
      const p = pw.get(t), o = out.get(t), rm = room.get(t);
      if (p != null && p > 150 && o != null && o > 15 && s < 22 && (rm == null || s < rm - 1)) {
        coolH.push({ t, sup: s, dew: dewH.has(t) ? dewH.get(t) : null, out: o, room: rm ?? null, p, f: flow.get(t), r: ret.get(t) });
      }
    }
    coolH.sort((a, b) => a.t - b.t);
    A.cool = { hours: coolH, hasDew: dewH.size > 0, safe: Number(cfg.dew_margin ?? 2) };
    const eerDay = new Map();
    for (const h of coolH) {
      const d0 = new Date(h.t); d0.setHours(0, 0, 0, 0);
      const e = eerDay.get(d0.getTime()) || { el: 0, th: 0 };
      e.el += h.p / 1000;
      if (h.f != null && h.r != null && h.f > 0) e.th += h.f * 1.163 * Math.abs(h.r - h.sup);
      eerDay.set(d0.getTime(), e);
    }
    const pcH = coolH.filter((h) => h.f != null && h.r != null && h.f > 0).map((h) => ({ t: h.t, x: h.out, y: h.f * 1.163 * Math.abs(h.r - h.sup) }));
    A.pthc = { days: [...eerDay.entries()].filter(([k, e]) => e.th > 0 && dOut.has(k)).map(([k, e]) => ({ t: k, x: dOut.get(k), y: e.th })) };
    const rc = A.pthc.days.length >= 5 ? vcLinReg(A.pthc.days.map((p) => [p.x, p.y])) : null;
    A.pthc.reg = rc && rc.b > 0 ? { a: rc.a, b: rc.b, f: (x) => Math.max(0, rc.f(x)), stop: -rc.a / rc.b } : null;
    A.pthc.p95 = pcH.length >= 10 ? vcQuantile(pcH.map((h) => h.y), 0.95) : null;
    A.eer = [...eerDay.entries()].filter(([k, e]) => e.el > 0.4 && e.th > 0 && dOut.has(k)).map(([k, e]) => ({ t: k, x: dOut.get(k), y: clamp(e.th / e.el, 0, 12) }));
    A.eerReg = A.eer.length >= 5 ? vcLinReg(A.eer.map((p) => [p.x, p.y])) : null;
    const dCool = Dm("energy_cooling_today", "change");
    A.coolDaily = fullDays.filter((t) => dCool.has(t) || dOut.has(t)).map((t) => ({ t, out: dOut.get(t) ?? null, cool: Math.max(0, dCool.get(t) || 0) }));
    A.csig = fullDays.filter((t) => dOut.has(t) && dCool.has(t)).map((t) => ({ t, x: dOut.get(t), y: Math.max(0, dCool.get(t)) }));
    const cfit = A.csig.filter((p) => p.x > 16 && p.y > 0.2).map((p) => [p.x, p.y]);
    A.csigReg = cfit.length >= 5 ? vcLinReg(cfit) : null;
    A.csug = this._optCoolSuggest(A);

    // profil horaire PAC / PV
    const prof = Array.from({ length: 24 }, () => ({ pac: [], pv: [], dhw: 0 }));
    let both = 0, pacTot = 0;
    for (const [t, p] of pw) {
      const h = new Date(t).getHours();
      prof[h].pac.push(p);
      const v = pv.get(t);
      if (v != null) { prof[h].pv.push(Math.max(0, v)); both += Math.min(p, Math.max(0, v)); }
      pacTot += p;
      const s = sup.get(t);
      if (s != null && s >= dhwThr && p > 250) prof[h].dhw++;
    }
    A.prof = prof.map((x) => ({ pac: vcMean(x.pac), pv: vcMean(x.pv), dhw: x.dhw }));
    A.hasPv = pv.size > 0;
    A.solarShare = A.hasPv && pacTot > 0 ? (both / pacTot) * 100 : null;
    if (A.hasPv) {
      let best = -1, bi = 0;
      for (let h = 0; h <= 21; h++) { const s = (A.prof[h].pv || 0) + (A.prof[h + 1].pv || 0) + (A.prof[h + 2].pv || 0); if (s > best) { best = s; bi = h; } }
      A.pvPeak = [bi, bi + 3];
      const dh = A.prof.map((x) => x.dhw);
      const mx = Math.max(...dh);
      A.dhwHour = mx > 0 ? dh.indexOf(mx) : null;
      A.dhwPerDay = vcMean([...dDhw.values()].filter((v) => v > 0));
    }

    // bilan mensuel
    const Mm = (k) => this._optSeries(D.monthly, k, "change");
    const mH = Mm("energy_heating_today"), mD = Mm("energy_dhw_today"), mC = Mm("energy_cooling_today"), mT = Mm("energy_today");
    const yOut = this._optSeries(D.yearDaily, "outside_temp", "mean");
    const months = [...new Set([...mH.keys(), ...mD.keys(), ...mC.keys(), ...mT.keys()])].sort((a, b) => a - b).slice(-12);
    const base = Number(cfg.hdd_base) || 17;
    A.months = months.map((t) => {
      const d = new Date(t);
      let dju = 0, ts = 0, tn = 0;
      for (const [k, v] of yOut) { const dd = new Date(k); if (dd.getFullYear() === d.getFullYear() && dd.getMonth() === d.getMonth()) { dju += Math.max(0, base - v); ts += v; tn++; } }
      const heat = Math.max(0, mH.get(t) || 0), dhw = Math.max(0, mD.get(t) || 0), cool = Math.max(0, mC.get(t) || 0);
      const split = mH.size || mD.size;
      return { t, heat: split ? heat : Math.max(0, mT.get(t) || 0), dhw, cool, dju, split, tmean: tn ? ts / tn : null };
    });

    // ---- moteur de suggestion ----
    A.sug = this._optSuggest(A, devPts, fullDays.map((t) => ({ out: dOut.get(t), st: dSt.get(t), hr: dHrs.get(t), t })).filter((d) => d.out != null && d.t >= from));
    return A;
  },

  _optSuggest(A, devPts, days) {
    const c = A.curve, S = { reasons: [], status: "insufficient" };
    if (c.slope == null || c.shift == null) { S.status = "noentity"; return S; }
    const autoK = ["auto_ant_switch", "curve_automation"].find((k) => this._eid(k) && this._on(k));
    if (autoK) {
      const st = this._st(autoK);
      S.status = "auto"; S.autoName = (st && st.attributes.friendly_name) || this._eid(autoK);
      return S;
    }
    const now = Date.now();
    if (A.lastChange) {
      const since = (now - A.lastChange) / 86400000;
      S.since = since;
      if (since < 4) { S.status = "wait"; S.waitDays = Math.ceil(4 - since); return S; }
    }
    if (A.heatHours < 48 || devPts.length < 48) { S.status = "insufficient"; return S; }
    const outs = devPts.map((p) => p[0]);
    const p10 = vcQuantile(outs, 0.1), p90 = vcQuantile(outs, 0.9);
    const tMild = Math.min(12, Math.max(p90, 5)), tCold = Math.max(-12, Math.min(p10, 2));
    const spread = p90 - p10;
    const reg = vcLinReg(devPts);
    const devMean = vcMean(devPts.map((p) => p[1]));
    let devMild = devMean, devCold = devMean;
    if (reg && spread >= 5) { devMild = reg.f(tMild); devCold = reg.f(tCold); }
    S.devMild = devMild; S.devCold = devCold; S.tMild = tMild; S.tCold = tCold; S.spread = spread;
    const f1 = (v) => this._f(Math.abs(v), 1);
    const dz = 0.3;
    if (Math.abs(devMild) >= dz) S.reasons.push(this._t(devMild > 0 ? "r_warm_mild" : "r_cool_mild", { d: f1(devMild), t: this._f(tMild, 0) }));
    if (spread >= 5 && Math.abs(devCold) >= dz) S.reasons.push(this._t(devCold > 0 ? "r_warm_cold" : "r_cool_cold", { d: f1(devCold), t: this._f(tCold, 0) }));
    if (spread < 5) S.reasons.push(this._t("r_spread"));

    // cycles par temps doux / froid
    const mild = days.filter((d) => d.out >= 7 && d.st != null && d.st > 0);
    const cold = days.filter((d) => d.out <= 3 && d.hr != null);
    const mStarts = vcMean(mild.map((d) => d.st));
    const mH = mild.filter((d) => d.hr != null);
    const mStH = mH.reduce((a, d) => a + d.st, 0);
    const mCycle = mStH > 0 ? (mH.reduce((a, d) => a + d.hr, 0) * 60) / mStH : null;
    const cRun = vcMean(cold.map((d) => d.hr));
    const shortCyc = mild.length >= 3 && mCycle != null && mCycle < 25 && mStarts > 10;
    const longRun = cold.length >= 2 && cRun != null && cRun > 21;
    if (shortCyc) S.reasons.push(this._t("r_short", { m: this._f(mCycle, 0), s: this._f(mStarts, 0) }));
    if (longRun) S.reasons.push(this._t("r_long", { h: this._f(cRun, 0) }));

    // courbe cible : corrige le départ de K × écart d'ambiance (amorti)
    const K = 1.5, R = c.setp;
    let slope2 = c.slope, shift2 = c.shift;
    if (spread >= 5) {
      const g1 = vcCurveG(tMild, R), g2 = vcCurveG(tCold, R);
      const s1 = vcCurve(tMild, c.slope, c.shift, R) - K * devMild;
      const s2 = vcCurve(tCold, c.slope, c.shift, R) - K * devCold;
      slope2 = (s1 - s2) / (g2 - g1);
      shift2 = s1 - R + slope2 * g1;
    } else shift2 = c.shift - K * devMean;
    if (shortCyc && devMild > -0.2) shift2 = Math.min(shift2, c.shift - 1);
    if (longRun && devCold < -dz) slope2 = Math.max(slope2, c.slope + c.slopeStep);

    // un seul paramètre à la fois : celui qui change le plus le départ moyen
    const tAvg = vcMean(A.heatPts.filter((p) => p.after).map((p) => p.x)) ?? 5;
    const gA = vcCurveG(tAvg, R);
    const effSlope = -(slope2 - c.slope) * gA, effShift = shift2 - c.shift;
    const roundTo = (v, st) => Math.round(v / st) * st;
    const okDead = Math.abs(devMild) < dz && Math.abs(devCold) < dz && !shortCyc && !longRun;
    if (okDead) { S.status = "ok"; S.reasons.unshift(this._t("r_ok")); return this._optConfidence(S, A, spread); }
    let param, to;
    if (Math.abs(effSlope) > Math.abs(effShift)) {
      param = "slope";
      const d = clamp(roundTo(slope2 - c.slope, c.slopeStep), -c.slopeStep, c.slopeStep);
      to = clamp(+(c.slope + d).toFixed(2), c.slopeMin, c.slopeMax);
    } else {
      param = "shift";
      const d = clamp(roundTo(shift2 - c.shift, c.shiftStep), -2 * c.shiftStep, 2 * c.shiftStep);
      to = clamp(+(c.shift + d).toFixed(1), c.shiftMin, c.shiftMax);
    }
    const fromV = param === "slope" ? c.slope : c.shift;
    if (Math.abs(to - fromV) < 1e-6) { S.status = "ok"; return this._optConfidence(S, A, spread); }
    S.status = "change"; S.param = param; S.from = fromV; S.to = to;
    S.slope2 = param === "slope" ? to : c.slope; S.shift2 = param === "shift" ? to : c.shift;
    // gain : variation moyenne du départ sur les heures de chauffage
    const pts = A.heatPts.filter((p) => p.after);
    const dS = vcMean(pts.map((p) => vcCurve(p.x, S.slope2, S.shift2, R) - vcCurve(p.x, c.slope, c.shift, R))) || 0;
    S.dSupply = dS;
    S.gainPct = -2.5 * dS;
    const heatKwh = vcMean(A.sig.filter((p) => p.t >= A.from).map((p) => p.y));
    S.kwhMonth = heatKwh != null ? (heatKwh * 30 * Math.abs(S.gainPct)) / 100 : null;
    return this._optConfidence(S, A, spread);
  },

  _optCoolSuggest(A) {
    const C = A.cool, S = { reasons: [] }, f1 = (v) => this._f(v, 1);
    if (!C.hours.length) { S.status = "nocool"; return S; }
    const withDew = C.hours.filter((h) => h.dew != null);
    if (!withDew.length) { S.status = "nodew"; return S; }
    const m = C.safe;
    const margins = withDew.map((h) => h.sup - h.dew);
    const p5 = vcQuantile(margins, 0.05), mAvg = vcMean(margins);
    const below = margins.filter((x) => x < m).length, under = margins.filter((x) => x < 0).length;
    const setC = this._n("normal_cooling_temp") ?? 25;
    const rooms = C.hours.filter((h) => h.room != null).map((h) => h.room - setC);
    const devC = rooms.length ? vcMean(rooms) : null;
    S.reasons.push(this._t("cr_dew", { d: f1(vcMean(withDew.map((h) => h.dew))), s: f1(vcMean(withDew.map((h) => h.sup))) }));
    S.reasons.push(this._t("cr_min", { m: f1(p5), a: f1(mAvg) }));
    if (below) S.reasons.push(this._t("cr_below", { h: below, m: f1(m) }));
    if (devC != null && Math.abs(devC) >= 0.3) S.reasons.push(this._t(devC > 0 ? "cr_room_hi" : "cr_room_lo", { d: f1(Math.abs(devC)), c: this._f(setC, 0) }));
    if (under > 0) { S.status = "bad"; S.head = this._t("c_bad", { h: under }); }
    else if (p5 < m) { S.status = "risk"; S.head = this._t("c_risk", { m: f1(p5), d: this._f(Math.max(0.5, m - p5), 1) }); }
    else if (devC != null && devC < -0.5) { S.status = "over"; S.head = this._t("c_over", { d: f1(-devC) }); }
    else if (devC != null && devC > 0.5 && p5 > m + 2) { S.status = "room"; S.head = this._t("c_room", { m: f1(p5), d: this._f(Math.floor(p5 - m - 1) || 1, 0) }); }
    else { S.status = "ok"; S.head = this._t("c_ok"); }
    S.hours = C.hours.length;
    return S;
  },

  _optConfidence(S, A, spread) {
    const days = A.heatHours / 24;
    S.conf = A.heatHours >= 240 && spread >= 6 ? "high" : A.heatHours >= 96 ? "med" : "low";
    S.days = days;
    return S;
  },

  async _optApply() {
    const S = this._optData && this._optData.analysis && this._optData.analysis.sug;
    if (!S || S.status !== "change") return;
    const eid = S.param === "slope" ? this._eid("heating_curve_slope") : this._eid("heating_curve_shift");
    this._optConfirm = false;
    try {
      await ((..._a) => Promise.resolve())("number", "set_value", { entity_id: eid, value: S.to });
      this._optMsg = { ok: true, text: this._t("applied") };
      this._optData.analysis.lastChange = Date.now();
      this._optData.analysis.sug = { status: "wait", waitDays: 4, since: 0, reasons: [] };
    } catch (e) {
      this._optMsg = { ok: false, text: this._t("apply_err", { e: (e && e.message) || e }) };
    }
    this._optRender();
  },

  /* ---------------------------------- rendu ---------------------------------- */
  _optRender() {
    const el = this.shadowRoot && this.shadowRoot.getElementById("o_body");
    if (!el) return;
    const t = (k, v) => this._t(k, v);
    const bar = this.shadowRoot.getElementById("o_bar");
    const D = this._optData;
    const time = D && D.at ? new Date(D.at).toLocaleTimeString(vcLang(this._hass, this._config), { hour: "2-digit", minute: "2-digit" }) : "";
    const seas = this._optSeason || "heat";
    bar.innerHTML = `
      <div style="display:flex;gap:8px;flex-wrap:wrap">
      <div class="seg" role="group">${["heat", "cool"].map((k) => `<button data-season="${k}" aria-pressed="${seas === k}">${t("season_" + k)}</button>`).join("")}</div>
      <div class="seg" role="group">${[14, 30, 90, ...(seas === "cool" ? ["season"] : [])].map((n) => `<button data-days="${n}" aria-pressed="${this._optDays === n}">${n === "season" ? t("d_season") : t("d", { n })}</button>`).join("")}</div>
      </div>
      <div style="display:flex;gap:10px;align-items:center"><span class="omuted">${this._optLoading ? t("loading") : time ? t("updated", { t: time }) : ""}</span>
      <button class="obtn" id="o_refresh">${t("refresh")}</button></div>`;
    if (this._optLoading && !D) { el.innerHTML = `<div class="onote">${t("loading")}</div>`; return; }
    if (!D) { el.innerHTML = ""; return; }
    if (D.error) { el.innerHTML = `<div class="onote">${vcEsc(D.error)}</div>`; return; }
    const A = D.analysis;
    const cw = Math.max(280, el.clientWidth || 900);
    this._optCW = cw;
    const twoCols = cw > 720;
    this._wWide = Math.round(cw - 30);
    this._wHalf = Math.round(twoCols ? (cw - 12) / 2 - 30 : cw - 22);
    this._wCurve = Math.round(twoCols ? (cw - 30) * 0.57 : cw - 22);
    el.innerHTML = `
      ${A.missing.length ? `<div class="onote" style="padding:4px 0 10px;text-align:left">${t("nodata", { e: A.missing.join(", ") })}</div>` : ""}
      ${A.rawHist.length ? `<div class="onote" style="padding:0 2px 10px;text-align:left">${t("raw_hist", { e: A.rawHist.map((r) => r.sid).join(", "), d: Math.max(...A.rawHist.map((r) => r.days)) })}</div>` : ""}
      ${seas === "cool" ? `
      <div class="opanel wide">${this._optCoolDewPanel(A)}</div>
      <div class="ogrid" style="margin-top:12px">
        <div class="opanel wide">${this._optDlyPanel(A, "cool")}</div>
        <div class="opanel">${this._optCsigPanel(A)}</div>
        <div class="opanel">${this._optEerPanel(A)}</div>
        <div class="opanel wide">${this._optPthPanel(A, "cool")}</div>
        <div class="opanel">${this._optCycPanel(A)}</div>
        <div class="opanel">${this._optSolPanel(A, "cool")}</div>
        <div class="opanel wide">${this._optMonPanel(A)}</div>
      </div>` : `
      <div class="opanel wide">${this._optCurvePanel(A)}</div>
      <div class="ogrid" style="margin-top:12px">
        <div class="opanel wide">${this._optDlyPanel(A)}</div>
        <div class="opanel">${this._optSigPanel(A)}</div>
        <div class="opanel">${this._optCopPanel(A)}</div>
        <div class="opanel wide">${this._optPthPanel(A)}</div>
        <div class="opanel">${this._optCycPanel(A)}</div>
        <div class="opanel">${this._optSolPanel(A)}</div>
        <div class="opanel wide">${this._optMonPanel(A)}</div>
      </div>`}`;
  },

  _optCurvePanel(A) {
    const t = (k, v) => this._t(k, v), c = A.curve, S = A.sug, f = (v, d = 1) => this._f(v, d);
    const pts = A.heatPts;
    let chart;
    if (!pts.length || c.slope == null) chart = `<div class="onote">${t("nodata_short")}</div>`;
    else {
      const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
      const xmin = Math.min(-10, ...xs), xmax = Math.max(16, ...xs);
      const cur = [], sug = [];
      for (let x = xmin; x <= xmax + 0.01; x += 0.5) {
        cur.push([x, vcCurve(x, c.slope, c.shift, c.setp)]);
        if (S.status === "change") sug.push([x, vcCurve(x, S.slope2, S.shift2, c.setp)]);
      }
      const yv = [...ys, ...cur.map((p) => p[1]), ...sug.map((p) => p[1])];
      chart = vcPlot({
        w: this._wCurve || 620, h: 270, aria: t("curve_title"),
        x: { min: xmin, max: xmax, label: t("x_out") },
        y: { min: Math.min(...yv) - 1, max: Math.max(...yv) + 1, label: t("y_sup") },
        layers: ({ sx, sy }) => {
          let s = "";
          const shown = pts.length > 700 ? pts.filter((_, i) => i % Math.ceil(pts.length / 700) === 0) : pts;
          for (const p of shown) {
            const d = new Date(p.t);
            const tip = `${d.toLocaleDateString()} ${d.getHours()}h\n${t("x_out")}: ${f(p.x)}\n${t("y_sup")}: ${f(p.y)}`;
            s += `<circle cx="${sx(p.x).toFixed(1)}" cy="${sy(p.y).toFixed(1)}" r="3.2" fill="${VC_SERIES.heating}" opacity="${p.after ? 0.75 : 0.25}" data-tip="${vcEsc(tip)}"/>`;
          }
          s += `<path d="${vcPath(cur.map(([x, y]) => [sx(x), sy(y)]))}" fill="none" stroke="${VC_SERIES.neutral}" stroke-width="2.2"/>`;
          if (sug.length) s += `<path d="${vcPath(sug.map(([x, y]) => [sx(x), sy(y)]))}" fill="none" stroke="${VC_SERIES.pv}" stroke-width="2.4" stroke-dasharray="7 5"/>`;
          return s;
        },
      });
    }
    const legend = `<div class="leg"><span><i class="dot" style="background:${VC_SERIES.heating}"></i>${t("measured")}</span>
      <span><i class="ln" style="background:${VC_SERIES.neutral}"></i>${t("cur_curve")} (${t("slope_n")} ${f(c.slope ?? 0, 1)} · ${t("shift_n")} ${f(c.shift ?? 0, 0)})</span>
      ${S.status === "change" ? `<span><i class="dash" style="border-color:${VC_SERIES.pv}"></i>${t("sug_curve")}</span>` : ""}</div>`;

    // boîte de suggestion
    let head = "", cls = "", extra = "";
    if (S.status === "noentity") { head = t("st_noentity"); cls = "wait"; }
    else if (S.status === "auto") { head = t("st_auto", { e: S.autoName }); cls = "wait"; }
    else if (S.status === "wait") { head = (S.since || 0) < 1 ? t("st_wait0", { r: S.waitDays }) : t("st_wait", { d: this._f(S.since, 0), r: S.waitDays }); cls = "wait"; }
    else if (S.status === "insufficient") { head = t("st_insufficient", { h: A.heatHours }); cls = "wait"; }
    else if (S.status === "ok") { head = t("st_ok"); cls = "ok"; }
    else {
      const fmt = (v) => (S.param === "slope" ? this._f(v, 2).replace(/0$/, "") : this._f(v, 0));
      head = t("st_change", { param: t(S.param), from: fmt(S.from), to: fmt(S.to) });
      if (S.gainPct > 0) extra = `<div class="sugg">${t("gain", { g: this._f(S.gainPct, 1), k: S.kwhMonth != null ? this._f(S.kwhMonth, 0) : "—" })}</div>`;
      else if (S.kwhMonth != null) extra = `<div class="sugg">${t("comfort", { k: this._f(S.kwhMonth, 0) })}</div>`;
    }
    const reasons = (S.reasons || []).map((r) => `<li>${vcEsc(r)}</li>`).join("");
    const canApply = S.status === "change";
    let actions = "";
    if (canApply && !this._optConfirm) {
      actions = `<div class="sugc"><button class="abtn" id="o_apply">${t("apply")}</button>${S.conf ? `<span class="cbadge">${t("conf", { c: t("conf_" + S.conf) })}</span>` : ""}</div>`;
    } else if (canApply && this._optConfirm) {
      const fmt = (v) => (S.param === "slope" ? this._f(v, 2).replace(/0$/, "") : this._f(v, 0));
      actions = `<div class="cfm">${t("confirm_q", { param: t(S.param), param_n: t(S.param + "_n"), from: fmt(S.from), to: fmt(S.to) })}
        <div class="sugc"><button class="abtn" id="o_confirm">${t("confirm")}</button><button class="abtn sec" id="o_cancel">${t("cancel")}</button></div></div>`;
    } else if (S.conf && S.status === "ok") actions = `<div class="sugc"><span class="cbadge">${t("conf", { c: t("conf_" + S.conf) })}</span></div>`;
    const msg = this._optMsg ? `<div class="omsg ${this._optMsg.ok ? "ok" : "err"}">${vcEsc(this._optMsg.text)}</div>` : "";
    const since = A.from ? `<div class="cur">${t("since", { d: new Date(A.from).toLocaleDateString(vcLang(this._hass, this._config)), h: A.heatHours })}</div>` : "";
    return `
      <div class="ot">${t("curve_title")}</div><div class="os">${t("curve_sub")}</div>
      <div class="osug">
        <div>${legend}${chart}</div>
        <div class="sugbox"><div class="sugh">${t("sugg_head")}</div>
          <div class="sugv ${cls}">${vcEsc(head)}</div>${extra}
          ${reasons ? `<ul class="sugr">${reasons}</ul>` : ""}
          ${actions}${msg}
          <div class="cur">${t("r_one")}</div>${since}
        </div>
      </div>`;
  },

  _optDlyPanel(A, season) {
    const t = (k, v) => this._t(k, v), f = (v, d = 1) => this._f(v, d);
    const cool = season === "cool";
    const Dl = (cool ? A.coolDaily.map((d) => ({ t: d.t, out: d.out, heat: d.cool, dhw: 0 })) : A.daily).slice(-(this._optRangeDays || 30));
    const T1 = cool ? t("dly_title_c") : t("dly_title"), T2 = cool ? t("dly_sub_c") : t("dly_sub");
    const C1 = cool ? VC_SERIES.cooling : VC_SERIES.heating, L1 = cool ? t("cooling") : t("heating");
    if (Dl.length < 2 || (cool && !Dl.some((d) => d.heat > 0))) return `<div class="ot">${T1}</div><div class="onote">${t("nodata_short")}</div>`;
    const lang = vcLang(this._hass, this._config);
    const cats = Dl.map((d) => new Date(d.t).toLocaleDateString(lang, { day: "numeric", month: "numeric" }));
    const hasDhw = Dl.some((d) => d.dhw > 0);
    const tipOf = (d, i) => `${cats[i]}${d.out != null ? ` · ${t("t_mean_s")} ${f(d.out)} °C` : ""}\n${L1}: ${f(d.heat)} kWh${hasDhw ? `\n${t("dhw")}: ${f(d.dhw)} kWh` : ""}\n${t("total")}: ${f(d.heat + d.dhw)} kWh`;
    const W = this._wWide || 900;
    const bars = vcPlot({
      w: W, h: 190, aria: t("dly_title"), x: { cats, maxLabels: 16 },
      y: { min: 0, max: Math.max(1, ...Dl.map((d) => d.heat + d.dhw)) * 1.12, label: t("y_kwh_d"), n: 4 },
      layers: ({ sx, sy, bw, y0, m, ph }) => Dl.map((d, i) => {
        const w = Math.max(3, Math.min(30, bw - 3)), x = sx(i) - w / 2, tip = tipOf(d, i);
        let s = `<rect class="col" x="${sx(i) - bw / 2}" y="${m.t}" width="${bw}" height="${ph}" fill="transparent" data-tip="${vcEsc(tip)}"/>`;
        const hTop = sy(d.heat);
        s += vcBar(x, hTop, w, y0 - hTop, C1, tip, !(hasDhw && d.dhw > 0));
        if (hasDhw && d.dhw > 0) { const top = sy(d.heat + d.dhw); s += vcBar(x, top, w, Math.max(0, hTop - top - (d.heat > 0 ? 2 : 0)), VC_SERIES.dhw, tip, true); }
        return s;
      }).join(""),
    });
    const outs = Dl.map((d) => d.out).filter((v) => v != null);
    const line = outs.length < 2 ? "" : vcPlot({
      w: W, h: 140, aria: t("t_mean"), x: { cats, maxLabels: 16 },
      y: { min: Math.min(0, ...outs) - 1, max: Math.max(...outs) + 1, label: "°C", n: 4 },
      layers: ({ sx, sy, bw, m, ph }) => {
        const pts = Dl.map((d, i) => (d.out == null ? null : [sx(i), sy(d.out)])).filter(Boolean);
        let s = `<path d="${vcPath(pts)}" fill="none" stroke="${VC_SERIES.neutral}" stroke-width="2"/>`;
        Dl.forEach((d, i) => {
          const tip = tipOf(d, i);
          s += `<rect class="col" x="${sx(i) - bw / 2}" y="${m.t}" width="${bw}" height="${ph}" fill="transparent" data-tip="${vcEsc(tip)}"/>`;
          if (d.out != null) s += `<circle class="dotv" cx="${sx(i)}" cy="${sy(d.out)}" r="4" fill="${VC_SERIES.neutral}" pointer-events="none"/>`;
        });
        return s;
      },
    });
    const kAvg = vcMean(Dl.map((d) => d.heat + d.dhw)), tAvg = vcMean(outs);
    const legend = `<div class="leg"><span><i style="background:${C1}"></i>${L1}</span>${hasDhw ? `<span><i style="background:${VC_SERIES.dhw}"></i>${t("dhw")}</span>` : ""}</div>`;
    return `<div class="ot">${T1}</div><div class="os">${T2}</div>${legend}${bars}
      ${line ? `<div class="os" style="margin:6px 0 0">${t("t_mean")}</div>${line}` : ""}
      ${kAvg != null && tAvg != null ? `<div class="ostat">${t("dly_stats", { k: f(kAvg), t: f(tAvg) })}</div>` : ""}`;
  },

  _optCoolDewPanel(A) {
    const t = (k, v) => this._t(k, v), f = (v, d = 1) => this._f(v, d), C = A.cool, S = A.csug;
    const H = C.hours.filter((h) => h.dew != null);
    let chart;
    if (!H.length) chart = `<div class="onote">${t(S.status === "nodew" ? "c_nodew" : "c_nocool")}</div>`;
    else {
      const step = Math.ceil(H.length / Math.max(60, Math.floor((this._wCurve || 600) / 3)));
      const P = H.filter((_, i) => i % step === 0);
      const lang = vcLang(this._hass, this._config);
      const cats = P.map((h) => new Date(h.t).toLocaleDateString(lang, { day: "numeric", month: "numeric" }));
      const ys = P.flatMap((h) => [h.sup, h.dew, h.dew + C.safe]);
      chart = vcPlot({
        w: this._wCurve || 620, h: 270, aria: t("cdew_title"), x: { cats, maxLabels: 8, labelW: 60 },
        y: { min: Math.min(...ys) - 1, max: Math.max(...ys) + 1, label: t("y_c"), n: 5 },
        layers: ({ sx, sy, bw, m, ph }) => {
          let s = `<path d="${vcPath(P.map((h, i) => [sx(i), sy(h.dew + C.safe)]))}" fill="none" stroke="${VC_SERIES.pv}" stroke-width="1.6" stroke-dasharray="5 4" opacity=".7"/>`;
          s += `<path d="${vcPath(P.map((h, i) => [sx(i), sy(h.dew)]))}" fill="none" stroke="${VC_SERIES.pv}" stroke-width="2.2"/>`;
          s += `<path d="${vcPath(P.map((h, i) => [sx(i), sy(h.sup)]))}" fill="none" stroke="${VC_SERIES.cooling}" stroke-width="2.2"/>`;
          P.forEach((h, i) => {
            const mg = h.sup - h.dew, d = new Date(h.t);
            if (mg < C.safe) s += `<circle cx="${sx(i)}" cy="${sy(h.sup)}" r="3.5" fill="${mg < 0 ? "#ff5c5c" : "#ff9a4d"}" pointer-events="none"/>`;
            const tip = `${d.toLocaleDateString(lang)} ${d.getHours()}h\n${t("l_sup_c")}: ${f(h.sup)} °C\n${t("l_dew")}: ${f(h.dew)} °C\n${t("margin_s", { m: f(mg) })}${h.room != null ? `\n${t("m_out") === "Out" ? "Room" : "Pièce"}: ${f(h.room)} °C` : ""}`;
            s += `<rect class="col" x="${sx(i) - bw / 2}" y="${m.t}" width="${bw}" height="${ph}" fill="transparent" data-tip="${vcEsc(tip)}"/>`;
          });
          return s;
        },
      });
    }
    const legend = `<div class="leg"><span><i class="ln" style="background:${VC_SERIES.cooling}"></i>${t("l_sup_c")}</span><span><i class="ln" style="background:${VC_SERIES.pv}"></i>${t("l_dew")}</span><span><i class="dash" style="border-color:${VC_SERIES.pv}"></i>${t("l_safe", { m: f(C.safe) })}</span></div>`;
    const cls = { ok: "ok", room: "ok", over: "wait", risk: "wait", bad: "wait", nocool: "wait", nodew: "wait" }[S.status] || "";
    const head = S.head || t(S.status === "nodew" ? "c_nodew" : "c_nocool");
    const reasons = (S.reasons || []).map((r) => `<li>${vcEsc(r)}</li>`).join("");
    return `<div class="ot">${t("cdew_title")}</div><div class="os">${t("cdew_sub")}</div>
      <div class="osug"><div>${legend}${chart}</div>
        <div class="sugbox"><div class="sugh">${t("sugg_head")}</div><div class="sugv ${cls}">${vcEsc(head)}</div>
          ${reasons ? `<ul class="sugr">${reasons}</ul>` : ""}
          <div class="cur">${t("c_note")}</div>${S.hours ? `<div class="cur">${t("c_since", { h: S.hours })}</div>` : ""}</div></div>`;
  },

  _optCsigPanel(A) {
    const t = (k, v) => this._t(k, v), reg = A.csigReg;
    const ok = reg && reg.b > 0;
    const stat = ok ? `<div class="ostat">${t("csig_stats", { s: this._f(reg.b, 2), t: this._f(clamp(-reg.a / reg.b, 10, 35), 0) })}</div>` : "";
    const pts = A.csig.filter((p) => p.y > 0 || p.x > 16);
    return `<div class="ot">${t("csig_title")}</div><div class="os">${t("csig_sub")}</div>${this._optScatter(pts, ok ? reg : null, { color: VC_SERIES.cooling, yLabel: t("y_kwh_day"), y0: 0, aria: t("csig_title"), regMin: ok ? -reg.a / reg.b : null })}${stat}`;
  },

  _optEerPanel(A) {
    const t = (k, v) => this._t(k, v);
    const avg = vcMean(A.eer.map((p) => p.y));
    const stat = A.eer.length >= 3 ? `<div class="ostat">${t("eer_stats", { c: this._f(avg, 1), d: A.eer.length, g: A.eerReg ? (Math.abs(A.eerReg.b) < 0.005 ? "±0" : `${A.eerReg.b > 0 ? "+" : ""}${this._f(A.eerReg.b, 2)}`) : "—" })}</div>` : "";
    return `<div class="ot">${t("eer_title")}</div><div class="os">${t("eer_sub")}</div>${this._optScatter(A.eer, A.eerReg, { color: VC_SERIES.cooling, yLabel: t("y_eer"), y0: 0, aria: t("eer_title") })}${stat}`;
  },

  _optScatter(pts, reg, o) {
    const f = (v, d = 1) => this._f(v, d);
    if (pts.length < 3) return `<div class="onote">${this._t("nodata_short")}</div>`;
    const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
    const xmin = Math.min(...xs), xmax = Math.max(...xs);
    return vcPlot({
      w: this._wHalf || 520, h: 240, aria: o.aria,
      x: { min: xmin - 1, max: xmax + 1, label: this._t("x_out") },
      y: { min: Math.min(o.y0 ?? Infinity, ...ys), max: Math.max(...ys) * 1.08, label: o.yLabel, fmt: o.yFmt },
      layers: ({ sx, sy, xt }) => {
        let s = "";
        if (reg) {
          const x1 = Math.max(xt.lo, o.regMin ?? xt.lo), x2 = Math.min(xt.hi, o.regMax ?? xt.hi);
          s += `<path d="${vcPath([[sx(x1), sy(reg.f(x1))], [sx(x2), sy(reg.f(x2))]])}" stroke="${VC_SERIES.neutral}" stroke-width="2" stroke-dasharray="5 4" fill="none"/>`;
        }
        for (const p of pts) {
          const tip = `${new Date(p.t).toLocaleDateString()}\n${this._t("x_out")}: ${f(p.x)}\n${o.yLabel}: ${f(p.y, o.dec ?? 1)}`;
          s += `<circle class="dotv" cx="${sx(p.x).toFixed(1)}" cy="${sy(p.y).toFixed(1)}" r="5" fill="${o.color}"/>`;
          s += `<circle class="hit" cx="${sx(p.x).toFixed(1)}" cy="${sy(p.y).toFixed(1)}" r="10" data-tip="${vcEsc(tip)}"/>`;
        }
        return s;
      },
    });
  },

  _optSigPanel(A) {
    const t = (k, v) => this._t(k, v), reg = A.sigReg;
    let stat = "";
    if (reg && reg.b < 0) stat = `<div class="ostat">${t("sig_stats", { s: this._f(-reg.b, 2), t: this._f(clamp(-reg.a / reg.b, -20, 30), 0) })}</div>`;
    const chart = this._optScatter(A.sig, reg && reg.b < 0 ? reg : null, { color: VC_SERIES.heating, yLabel: t("y_kwh_day"), y0: 0, aria: t("sig_title"), regMax: reg && reg.b < 0 ? -reg.a / reg.b : null });
    return `<div class="ot">${t("sig_title")}</div><div class="os">${t("sig_sub")}</div>${chart}${stat}`;
  },

  _optCopPanel(A) {
    const t = (k, v) => this._t(k, v);
    const avg = vcMean(A.cop.map((p) => p.y));
    const stat = A.cop.length >= 3 ? `<div class="ostat">${t("cop_stats", { c: this._f(avg, 1), d: A.cop.length, g: A.copReg ? `${A.copReg.b >= 0 ? "+" : ""}${this._f(A.copReg.b, 2)}` : "—" })}${A.copCalc ? ` · ${t("cop_calc")}` : ""}</div>` : "";
    return `<div class="ot">${t("cop_title")}</div><div class="os">${t("cop_sub")}</div>${this._optScatter(A.cop, A.copReg, { color: VC_SERIES.heating, yLabel: t("y_cop"), y0: 0, aria: t("cop_title") })}${stat}`;
  },

  /* Chaleur (ou froid) produite par jour selon la température extérieure moyenne du jour */
  _optPthPanel(A, mode) {
    const t = (k, v) => this._t(k, v), f = (v, d = 1) => this._f(v, d), cool = mode === "cool";
    const P = cool ? A.pthc : A.pth;
    const title = t(cool ? "pthc_title" : "pth_title"), sub = t(cool ? "pthc_sub" : "pth_sub");
    if (!P || P.days.length < 3) return `<div class="ot">${title}</div><div class="os">${sub}</div><div class="onote">${t("nodata_short")}</div>`;
    const col = cool ? VC_SERIES.cooling : VC_SERIES.heating;
    const cfg = this._config;
    const tb = cool ? Number(cfg.cooling_base_temp ?? 32) : Number(cfg.base_temp ?? -10);
    const nom = cfg.heat_pump_power != null && !cool ? Number(cfg.heat_pump_power) * 24 : null; // kWh/jour à pleine puissance
    const reg = P.reg;
    const lang = vcLang(this._hass, this._config);
    const xs = P.days.map((p) => p.x);
    const xmin = Math.min(...xs, reg && !cool ? tb : Infinity) - 1, xmax = Math.max(...xs, reg && cool ? tb : -Infinity) + 1;
    const ys = [...P.days.map((p) => p.y), reg ? reg.f(cool ? xmax : xmin) : 0, nom || 0];
    const chart = vcPlot({
      w: this._wWide || 900, h: 280, aria: title,
      x: { min: xmin, max: xmax, label: t("x_out_mean") },
      y: { min: 0, max: Math.max(1, ...ys) * 1.08, label: t(cool ? "y_kwhc_day" : "y_kwhth_day") },
      layers: ({ sx, sy, m, ph, pw }) => {
        let s = "";
        if (tb >= xmin && tb <= xmax) s += `<line x1="${sx(tb)}" x2="${sx(tb)}" y1="${m.t}" y2="${m.t + ph}" stroke="${VC_SERIES.neutral}" stroke-width="1.2" stroke-dasharray="3 4" opacity=".7"/><text class="tk" x="${sx(tb) + 5}" y="${m.t + 12}">${t(cool ? "pthc_base" : "pth_base", { t: f(tb, 0) })}</text>`;
        if (nom) s += `<line x1="${m.l}" x2="${m.l + pw}" y1="${sy(nom)}" y2="${sy(nom)}" stroke="${VC_SERIES.pv}" stroke-width="1.6" stroke-dasharray="6 4"/><text class="tk" x="${m.l + pw - 4}" y="${sy(nom) - 6}" text-anchor="end">${t("pth_nom", { p: f(nom / 24, 1), k: f(nom, 0) })}</text>`;
        if (reg) {
          const lo = cool ? Math.max(xmin, reg.stop) : xmin, hi = cool ? xmax : Math.min(xmax, Math.max(reg.stop, xmin));
          const dLo = Math.min(...xs), dHi = Math.max(...xs);
          const line = (a, b, extra) => { const pts = []; for (let i = 0; i <= 20; i++) { const x = a + ((b - a) * i) / 20; pts.push([sx(x), sy(reg.f(x))]); } return `<path d="${vcPath(pts)}" stroke="${VC_SERIES.neutral}" fill="none" ${extra}/>`; };
          if (hi > lo) s += line(lo, hi, `stroke-width="2" stroke-dasharray="5 4" opacity=".75"`);
          const a = Math.max(lo, dLo), b = Math.min(hi, dHi);
          if (b > a) s += line(a, b, `stroke-width="2.4"`);
          if (tb >= xmin && tb <= xmax) s += `<circle cx="${sx(tb)}" cy="${sy(reg.f(tb))}" r="5.5" fill="none" stroke="${VC_SERIES.neutral}" stroke-width="2"/>`;
        }
        for (const p of P.days) {
          const tip = `${new Date(p.t).toLocaleDateString(lang)}\n${t("x_out_mean")}: ${f(p.x)}\n${t(cool ? "pthc_day" : "pth_day")}: ${f(p.y, 1)} kWh` +
            (!cool && p.dhw > 0 ? `\n${t("heating")}: ${f(p.heat, 1)} kWh · ${t("dhw")}: ${f(p.dhw, 1)} kWh` : "") + `\n≈ ${f(p.y / 24, 2)} kW ${t("pth_avg")}`;
          s += `<circle class="dotv" cx="${sx(p.x).toFixed(1)}" cy="${sy(p.y).toFixed(1)}" r="5" fill="${col}"/>`;
          s += `<circle class="hit" cx="${sx(p.x).toFixed(1)}" cy="${sy(p.y).toFixed(1)}" r="10" data-tip="${vcEsc(tip)}"/>`;
        }
        return s;
      },
    });
    const legend = `<div class="leg"><span><i class="dot" style="background:${col}"></i>${t(cool ? "pthc_day" : "pth_day")}</span>${reg ? `<span><i class="ln" style="background:${VC_SERIES.neutral}"></i>${t("pth_trend")}</span>` : ""}${nom ? `<span><i class="dash" style="border-color:${VC_SERIES.pv}"></i>${t("pth_nom", { p: f(nom / 24, 1), k: f(nom, 0) })}</span>` : ""}</div>`;
    let stat = "";
    if (reg) {
      const atB = reg.f(tb);
      stat += `<div class="ostat">${cool
        ? t("pthc_stats", { b: f(atB, 0), tb: f(tb, 0), s: f(reg.b, 1), z: f(clamp(reg.stop, 10, 35), 0) })
        : t("pth_stats", { b: f(atB, 0), kw: f(atB / 24, 1), tb: f(tb, 0), z: f(reg.f(0), 0), s: f(-reg.b, 1), x: f(clamp(reg.stop, -20, 30), 0) })}</div>`;
      if (!cool && P.dhwAvg > 0.2) stat += `<div class="ostat">${t("pth_dhw", { d: f(P.dhwAvg, 1) })}</div>`;
      if (nom) {
        const need = atB / 24, p = nom / 24, tCross = (nom - reg.a) / reg.b;
        stat += need <= p ? `<div class="ostat">${t("pth_cov_ok", { p: f(p, 1), m: f(p - need, 1) })}</div>`
          : `<div class="ostat warn">${t("pth_cov_bad", { p: f(p, 1), t: f(tCross, 0) })}</div>`;
      }
    }
    if (!cool && P.p95 != null) stat += `<div class="ostat">${t("pth_max", { m: f(P.p95, 1) })}${A.copCalc ? ` · ${t("pth_calc")}` : ""}</div>`;
    if (!cool && cfg.base_temp == null) stat += `<div class="cur">${t("pth_base_note")}</div>`;
    return `<div class="ot">${title}</div><div class="os">${sub}</div>${legend}${chart}${stat}`;
  },

  _optCycPanel(A) {
    const t = (k, v) => this._t(k, v), f = (v, d = 0) => this._f(v, d);
    const C = A.cyc.slice(-Math.min(A.cyc.length, this._optRangeDays || 30));
    if (C.length < 2) return `<div class="ot">${t("cyc_title")}</div><div class="onote">${t("nodata_short")}</div>`;
    const lang = vcLang(this._hass, this._config);
    const cats = C.map((d) => new Date(d.t).toLocaleDateString(lang, { day: "numeric", month: "numeric" }));
    const mk = (vals, color, ylab, dec) => vcPlot({
      w: this._wHalf || 520, h: 150, aria: ylab,
      x: { cats, maxLabels: 8 },
      y: { min: 0, max: Math.max(1, ...vals.filter((v) => v != null)) * 1.1, label: "", n: 3 },
      layers: ({ sx, sy, bw, y0, m, ph }) => C.map((d, i) => {
        const v = vals[i];
        const w = Math.max(2, bw - 2), x = sx(i) - w / 2;
        const tip = `${cats[i]}${d.out != null ? ` · ${f(d.out, 1)} °C` : ""}\n${ylab}: ${v == null ? "—" : f(v, dec)}`;
        return `<rect class="col" x="${sx(i) - bw / 2}" y="${m.t}" width="${bw}" height="${ph}" data-tip="${vcEsc(tip)}" fill="transparent"/>` +
          (v == null ? "" : vcBar(x, sy(v), w, y0 - sy(v), color, tip));
      }).join(""),
    });
    const withH = C.filter((d) => d.hours != null);
    const ms = vcMean(C.map((d) => d.starts)), mh = vcMean(withH.map((d) => d.hours));
    const sSt = withH.reduce((a, d) => a + d.starts, 0), sH = withH.reduce((a, d) => a + d.hours, 0);
    const mc = sSt > 0 ? (sH * 60) / sSt : null;
    const warn = mc != null && mc < 20;
    return `<div class="ot">${t("cyc_title")}</div>
      <div class="ostack">
        <div class="os" style="margin:4px 0 0">${t("starts_day")}</div>${mk(C.map((d) => d.starts), VC_SERIES.heating, t("starts_day"), 0)}
        <div class="os" style="margin:4px 0 0">${t("cycle_min")}</div>${mk(C.map((d) => d.cycle), VC_SERIES.dhw, t("cycle_min"), 0)}
      </div>
      <div class="ostat${warn ? " warn" : ""}">${t("cyc_stats", { s: f(ms, 1), m: mc != null ? f(mc, 0) : "—", h: mh != null ? f(mh, 1) : "—" })}${warn ? ` · ${t("cyc_warn")}` : ""}</div>`;
  },

  _optSolPanel(A, season) {
    const t = (k, v) => this._t(k, v), f = (v, d = 0) => this._f(v, d);
    const P = A.prof;
    if (!P.some((x) => x.pac != null)) return `<div class="ot">${t("sol_title")}</div><div class="onote">${t("nodata_short")}</div>`;
    const maxV = Math.max(1, ...P.map((x) => Math.max(x.pac || 0, x.pv || 0)));
    const dhwMax = Math.max(0, ...P.map((x) => x.dhw));
    const chart = vcPlot({
      w: this._wHalf || 520, h: 240, aria: t("sol_title"),
      x: { min: 0, max: 23, label: t("x_hour"), n: 8, exact: true, fmt: (v) => `${v}h` },
      y: { min: 0, max: maxV * 1.1, label: t("y_w"), fmt: (v) => (v >= 1000 ? `${this._f(v / 1000, 1)}k` : `${v}`) },
      layers: ({ sx, sy, m, ph }) => {
        let s = "";
        if (A.hasPv) {
          const pts = P.map((x, h) => [sx(h), sy(x.pv || 0)]);
          s += `<path d="${vcPath(pts)} L${sx(23)} ${sy(0)} L${sx(0)} ${sy(0)} Z" fill="${VC_SERIES.pv}" opacity=".18"/>`;
          s += `<path d="${vcPath(pts)}" fill="none" stroke="${VC_SERIES.pv}" stroke-width="2"/>`;
        }
        if (dhwMax > 0) P.forEach((x, h) => { if (x.dhw > 0) s += `<rect x="${sx(h) - 6}" y="${m.t + ph - 6}" width="12" height="6" rx="2" fill="${VC_SERIES.dhw}" opacity="${0.35 + 0.65 * (x.dhw / dhwMax)}"/>`; });
        s += `<path d="${vcPath(P.map((x, h) => [sx(h), sy(x.pac || 0)]))}" fill="none" stroke="${VC_SERIES.heating}" stroke-width="2.2"/>`;
        const step = sx(1) - sx(0);
        P.forEach((x, h) => {
          const tip = `${h}h–${h + 1}h\n${t("pac")}: ${f(x.pac || 0)} W${A.hasPv ? `\n${t("pv")}: ${f(x.pv || 0)} W` : ""}${x.dhw ? `\n${t("dhw_h")}: ${x.dhw} ${t("h")}` : ""}`;
          s += `<rect class="col" x="${sx(h) - step / 2}" y="${m.t}" width="${step}" height="${ph}" fill="transparent" data-tip="${vcEsc(tip)}"/>`;
        });
        return s;
      },
    });
    const legend = `<div class="leg"><span><i class="ln" style="background:${VC_SERIES.heating}"></i>${t("pac")}</span>${A.hasPv ? `<span><i class="ln" style="background:${VC_SERIES.pv}"></i>${t("pv")}</span>` : ""}${dhwMax ? `<span><i style="background:${VC_SERIES.dhw}"></i>${t("dhw_h")}</span>` : ""}</div>`;
    let stat = "";
    if (A.solarShare != null) stat += `<div class="ostat">${t(season === "cool" ? "sol_stats_c" : "sol_stats", { c: f(A.solarShare, 0) })}</div>`;
    if (A.hasPv && A.dhwHour != null && season !== "cool") {
      const inPeak = A.dhwHour >= A.pvPeak[0] && A.dhwHour < A.pvPeak[1];
      stat += `<div class="ostat${inPeak ? "" : " warn"}">${inPeak ? t("sol_ok") : t("sol_tip", { h: A.dhwHour, a: A.pvPeak[0], b: A.pvPeak[1], k: A.dhwPerDay != null ? this._f(A.dhwPerDay, 1) : "—" })}</div>`;
    }
    return `<div class="ot">${t("sol_title")}</div><div class="os">${t("sol_sub")}</div>${legend}${chart}${stat}`;
  },

  _optMonPanel(A) {
    const t = (k, v) => this._t(k, v), f = (v, d = 0) => this._f(v, d);
    const M = A.months;
    if (!M.length) return `<div class="ot">${t("mon_title")}</div><div class="onote">${t("nodata_short")}</div>`;
    const price = this._n("price");
    const lang = vcLang(this._hass, this._config);
    const cats = M.map((m) => new Date(m.t).toLocaleDateString(lang, { month: "short" }));
    const tot = M.map((m) => m.heat + m.dhw + m.cool);
    const hasCool = M.some((m) => m.cool > 0), split = M.some((m) => m.split);
    const series = [["heat", "heating", VC_SERIES.heating], ...(split ? [["dhw", "dhw", VC_SERIES.dhw]] : []), ...(hasCool ? [["cool", "cooling", VC_SERIES.cooling]] : [])];
    const chart = vcPlot({
      w: this._wWide || 900, h: 250, aria: t("mon_title"),
      x: { cats, maxLabels: 12 },
      y: { min: 0, max: Math.max(1, ...tot) * 1.1, label: t("y_kwh") },
      layers: ({ sx, sy, bw, y0, m, ph }) => M.map((mm, i) => {
        const w = Math.min(46, bw * 0.62), x = sx(i) - w / 2;
        let acc = 0, s = "";
        const tip = `${cats[i]}\n${series.map(([k, n]) => `${t(n)}: ${f(mm[k])} kWh`).join("\n")}\n${t("total")}: ${f(tot[i])} kWh${price != null ? ` · ${this._f(tot[i] * price, 0)} €` : ""}${mm.dju >= 50 ? `\n${t("kwh_dju")}: ${this._f(tot[i] / mm.dju, 2)}` : ""}`;
        s += `<rect class="col" x="${sx(i) - bw / 2}" y="${m.t}" width="${bw}" height="${ph}" fill="transparent" data-tip="${vcEsc(tip)}"/>`;
        series.forEach(([k, n, col], si) => {
          const v = mm[k];
          if (v <= 0) return;
          const yTop = sy(acc + v), yBot = sy(acc);
          const top = si === series.length - 1 || series.slice(si + 1).every(([k2]) => mm[k2] <= 0);
          s += vcBar(x, yTop + (acc > 0 ? 0 : 0), w, Math.max(0, yBot - yTop - (acc > 0 ? 2 : 0)), col, tip, top);
          acc += v;
        });
        if (price != null && tot[i] > 0 && bw >= 38) s += `<text class="tk" x="${sx(i)}" y="${sy(tot[i]) - 6}" text-anchor="middle">${this._f(tot[i] * price, 0)} €</text>`;
        return s;
      }).join(""),
    });
    const legend = `<div class="leg">${series.map(([, n, col]) => `<span><i style="background:${col}"></i>${t(n)}</span>`).join("")}</div>`;
    const tm = M.some((m) => m.tmean != null)
      ? `<div class="djurow" style="grid-template-columns:repeat(${M.length},1fr)">${M.map((m) => `<span>${m.tmean != null ? `${this._f(m.tmean, 1)}°` : "—"}</span>`).join("")}</div><div class="omuted djulab" style="text-align:right;margin:2px 0 6px">${t("t_mean_s")}</div>`
      : "";
    const dju = M.some((m) => m.dju > 0)
      ? `<div class="djurow" style="grid-template-columns:repeat(${M.length},1fr)">${M.map((m, i) => `<span title="${t("kwh_dju")}">${m.dju >= 50 ? this._f(tot[i] / m.dju, 2) : "—"}</span>`).join("")}</div><div class="omuted djulab" style="text-align:right;margin-top:2px">${t("kwh_dju")}</div>`
      : "";
    return `<div class="ot">${t("mon_title")}</div><div class="os">${t("mon_sub", { p: price != null ? `${this._f(price, 3)} €` : "—" })}</div>${legend}${chart}${tm}${dju}`;
  },
};

function vcLang(hass, cfg) {
  const forced = cfg && cfg.language;
  const l = String(forced || (hass && hass.locale && hass.locale.language) || (hass && hass.language) || "fr").toLowerCase();
  return l.startsWith("fr") ? "fr" : l.startsWith("de") ? "de" : "en";
}

Object.assign(VitocalCard.prototype, VcOptMixin);

/* ------------------------------------------------------------------------------------------ */
/*  Mini carte                                                                                 */
/* ------------------------------------------------------------------------------------------ */
const VC_MINI_CSS = `
.mwrap{container-type:inline-size}
.mini{display:grid;grid-template-columns:minmax(110px,150px) 1fr;gap:6px 14px;align-items:center;padding:12px 14px 12px 10px}
.mini svg{width:100%;height:auto;display:block}
.mini .pipe .pb{stroke-width:7}.mini .pipe .pg{stroke-width:9}.mini .pipe .pc{stroke-width:3.6}
.mini .pipe .pf{stroke-width:1.8;stroke-dasharray:1.5 9}.mini .pipe.on .pf{animation-name:flowm}
@keyframes flowm{to{stroke-dashoffset:-10.5}}
.mtop{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;min-width:0}
.mname{font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mini .pill{padding:4px 10px 4px 8px;font-size:12px}
.mstats{display:grid;grid-template-columns:repeat(auto-fit,minmax(46px,1fr));gap:4px 8px;margin-top:8px}
.ms{cursor:pointer;min-width:0}
.ms .l{font-size:10.5px;color:#9aa3ad;text-transform:uppercase;letter-spacing:.5px;white-space:nowrap}
.ms .v{font-size:16px;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}
.ms .v small{font-size:11px;color:#9aa3ad;font-weight:500;margin-left:1px}
.ms.hide{display:none}
#mfan path{fill:#59636f;transition:fill .6s}#mfan .hub{fill:#7b8693}
#mfan.on{animation:spin var(--fspd,1.4s) linear infinite}#mfan.on path{fill:var(--fc,#6fdc8c)}#mfan.on .hub{fill:#fff}
#munit .frost,#munit .ice{opacity:0;transition:opacity .6s}
#munit.defrost .frost{opacity:.2}#munit.defrost .ice{opacity:1;animation:twinkle 2.4s ease-in-out infinite}
.ice{fill:none;stroke:#e8f6ff;stroke-width:1.4;stroke-linecap:round}
#mtank .shell{transition:stroke .6s,filter .6s}
#mtank.charging .shell{stroke:#ff8a65;filter:drop-shadow(0 0 5px rgba(255,90,60,.6))}
#mfloor .box{transition:stroke .6s,filter .6s}
#mfloor.on .box{stroke:var(--flc);filter:drop-shadow(0 0 4px color-mix(in srgb,var(--flc) 60%,transparent))}
#mfloor .wave{stroke-width:2}
@keyframes risem{0%{transform:translateY(0);opacity:0}30%{opacity:.9}100%{transform:translateY(-14px);opacity:0}}
@keyframes sinkm{0%{transform:translateY(-14px);opacity:0}70%{opacity:.9}100%{transform:translateY(0);opacity:0}}
#mfloor.heat .wave{animation:risem 2.2s ease-out infinite}
#mfloor.cool .wave{animation:sinkm 2.2s ease-in infinite}
.mclick{cursor:pointer}
@container (max-width:400px){.mini{grid-template-columns:92px 1fr;gap:4px 10px;padding:10px 12px 10px 8px}.mname{display:none}
  .mtop{justify-content:flex-start}.ms .v{font-size:15px}.mstats{grid-template-columns:repeat(auto-fit,minmax(42px,1fr));gap:3px 6px}}
@container (max-width:260px){.mini{grid-template-columns:1fr}.mini svg{max-width:160px;margin:0 auto}}
`;

function buildMiniSVG() {
  let blades = "";
  for (let i = 0; i < 5; i++) blades += `<path transform="rotate(${i * 72})" d="M0 -2.5 C4 -6 9 -16 3 -21 C-3 -23 -6 -13 -2.5 -4 Z"/>`;
  let grille = "";
  for (let y = 38; y <= 84; y += 5) grille += `<line x1="58" y1="${y}" x2="64" y2="${y}" stroke="#5d6775" stroke-width="1.2"/>`;
  const ice = [[14, 36, .6], [50, 40, .5], [16, 86, .55], [48, 84, .6]].map(([x, y, sc]) => `<path class="ice" d="${flake(x, y, sc)}"/>`).join("");
  const waves = [0, 1].map((i) => `<path class="wave" style="animation-delay:${i * 1.1}s" d="M150 76 q4 -3 8 0 t8 0 t8 0 t8 0 t8 0"/>`).join("");
  const floorCoil = "M140 89 H183 a4 4 0 0 1 0 8 H151 a4 4 0 0 0 0 8 H183 a4 4 0 0 1 0 8 H140";
  return `
<svg viewBox="0 0 200 122" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="mgUnit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4b5462"/><stop offset="1" stop-color="#2a3039"/></linearGradient>
    <linearGradient id="mgTank" x1="0" y1="0" x2="0" y2="1">
      <stop id="mts1" offset="0" stop-color="#ff5a3c"/><stop id="mts2" offset="0.45" stop-color="#ff7a45"/><stop offset="1" stop-color="#3d7bff"/>
    </linearGradient>
  </defs>
  ${pipe("mp_main", "M68 61 H106")}
  ${pipe("mp_tank", "M106 61 V31 H141")}
  ${pipe("mp_floor", "M106 61 V89 H140")}
  <g id="munit" class="mclick" data-e="power">
    <rect x="4" y="28" width="64" height="66" rx="9" fill="url(#mgUnit)" stroke="#5d6775" stroke-width="1.5"/>
    <circle cx="31" cy="61" r="24" fill="#16191e" stroke="#5d6775" stroke-width="1.2"/>
    <g transform="translate(31 61)"><g id="mfan" class="fan"><circle r="22" fill="transparent"/>${blades}<circle r="4.5" class="hub"/></g></g>
    <rect x="56" y="34" width="10" height="54" rx="3" fill="#1f242b"/>${grille}
    <rect class="frost" x="4" y="28" width="64" height="66" rx="9" fill="#dff1ff"/>${ice}
  </g>
  <g id="mtank" class="mclick" data-e="water_heater">
    <rect class="shell" x="141" y="4" width="30" height="58" rx="15" fill="#20252c" stroke="#76808d" stroke-width="2.2"/>
    <rect x="144.5" y="7.5" width="23" height="51" rx="11.5" fill="url(#mgTank)"/>
  </g>
  <g id="mfloor" class="mclick" data-e="climate">
    ${waves}
    <rect class="box" x="140" y="83" width="56" height="36" rx="7" fill="#1b1f25" stroke="#5d6775" stroke-width="1.5"/>
    ${pipe("mc_floor", floorCoil, "coil")}
  </g>
</svg>`;
}

class VitocalMiniCard extends VitocalCard {
  static getStubConfig() { return {}; }
  setConfig(config) {
    super.setConfig(Object.assign({}, config || {}));
  }
  getCardSize() { return 2; }
  getGridOptions() { return { columns: 6, min_columns: 4, rows: 2 }; }

  _build() {
    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>${VC_CSS}${VC_MINI_CSS}</style>
      <ha-card class="mwrap">
        <div class="mini">
          <div class="mclick" id="msvg">${buildMiniSVG()}</div>
          <div style="min-width:0">
            <div class="mtop">
              <div class="mname" id="m_name"></div>
              <span class="pill" id="m_mode"><span class="dot"></span><span id="m_mode_t">—</span></span>
            </div>
            <div class="mstats">
              <div class="ms" data-e="outside_temp"><div class="l">${this._t("m_out")}</div><div class="v" id="m_out">—</div></div>
              <div class="ms" data-e="supply_temp"><div class="l">${this._t("m_sup")}</div><div class="v" id="m_sup">—</div></div>
              <div class="ms" data-e="dhw_temp" id="m_dhw_w"><div class="l">${this._t("m_dhw")}</div><div class="v" id="m_dhw">—</div></div>
              <div class="ms hide" data-e="humidity" id="m_dew_w"><div class="l">${this._t("m_dew")}</div><div class="v" id="m_dew">—</div></div>
              <div class="ms" data-e="power" id="m_pow_w"><div class="l">${this._t("m_pow")}</div><div class="v" id="m_pow">—</div></div>
              <div class="ms" data-e="cop" id="m_cop_w"><div class="l" id="m_cop_l">COP</div><div class="v" id="m_cop">—</div></div>
            </div>
          </div>
        </div>
      </ha-card>`;
    root.addEventListener("click", (ev) => {
      const path = ev.composedPath();
      const nav = this._config.navigation_path;
      if (nav && path.some((n) => n.id === "msvg")) {
        history.pushState(null, "", nav);
        window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
        return;
      }
      const el = path.find((n) => n.dataset && n.dataset.e);
      const id = el ? this._eid(el.dataset.e) : this._eid("climate");
      if (id) this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: id }, bubbles: true, composed: true }));
    });
    this._applyLayout();
  }

  _applyLayout() {
    const n = this.shadowRoot && this.shadowRoot.getElementById("m_name");
    if (n) n.textContent = this._config.title != null ? this._config.title : this._hass ? this._t("default_title") : "";
  }

  _update() {
    if (!this._hass || !this.shadowRoot) return;
    if (!this._map) this._resolveAll();
    const S = this._computeState();
    const { mode, modeLabel, compOn, cooling, defrost, fanOn, ratio, pumpOn, target, wSup, wSpd, sup, power, cop, defrostPassive } = S;

    const pill = this._$("m_mode");
    pill.style.setProperty("--mc", VC_MODES[mode].color);
    pill.classList.toggle("live", mode !== "standby" && mode !== "off");
    const short = { heating: this._t("sh_heat"), dhw: compOn ? this._t("sh_dhw") : this._t("sh_dhwc"), cooling: this._t("sh_cool"), circulation: modeLabel };
    this._txt("m_mode_t", short[mode] || modeLabel);

    const fan = this._$("mfan");
    fan.classList.toggle("on", fanOn);
    fan.style.setProperty("--fspd", `${defrostPassive ? 1.8 : (2.4 - 1.9 * ratio).toFixed(2)}s`);
    fan.style.setProperty("--fc", defrostPassive ? "#bfe3ff" : cooling ? "#ff9f6b" : "#6fdc8c");
    this._cls("munit", "defrost", defrost);

    const toTank = target === "tank";
    this._pipe("mp_main", pumpOn, wSup, false, wSpd);
    this._pipe("mp_tank", pumpOn && toTank, wSup, false, wSpd);
    this._pipe("mp_floor", pumpOn && !toTank, wSup, false, wSpd);
    this._pipe("mc_floor", pumpOn && !toTank, wSup, false, wSpd);

    const tDhw = this._n("dhw_temp");
    const hot = tempColor(tDhw);
    this._$("mts1").setAttribute("stop-color", hot);
    this._$("mts2").setAttribute("stop-color", hot);
    this._$("mts2").setAttribute("offset", tDhw != null ? clamp(0.15 + (tDhw - 25) / 60, 0.15, 0.6).toFixed(2) : "0.4");
    this._cls("mtank", "charging", pumpOn && toTank);

    const floor = this._$("mfloor");
    floor.classList.toggle("on", pumpOn && !toTank);
    floor.classList.toggle("heat", pumpOn && !toTank && compOn && !cooling && !defrost);
    floor.classList.toggle("cool", pumpOn && !toTank && compOn && cooling);
    floor.style.setProperty("--flc", wSup);
    floor.style.setProperty("--wvc", cooling ? "#7fe3ff" : "#ff9a4d");

    const deg = (v) => (v == null ? "—" : `${this._f(v, 1)}<small>°</small>`);
    this._html("m_out", deg(this._n("outside_temp")));
    this._html("m_sup", deg(sup));
    this._html("m_dhw", deg(tDhw));
    this._html("m_pow", power != null ? `${this._f(power, 0)}<small>W</small>` : "—");
    this._html("m_cop", cop != null ? this._f(cop, 1) : "—");
    this._cls("m_cop_w", "hide", !(compOn && cop != null));
    const coolMode = cooling || S.vMode === "cooling" || (S.climate && S.climate.state === "cool");
    const dew = coolMode ? this._dewInfo() : null;
    this._txt("m_cop_l", coolMode ? "EER" : "COP");
    this._cls("m_dew_w", "hide", !dew);
    this._cls("m_dhw_w", "hide", !!dew);
    if (dew) {
      const margin = cooling && pumpOn && sup != null ? sup - dew.td : null;
      const mSafe = Number(this._config.dew_margin ?? 2);
      const col = margin == null ? "#7fd6ff" : margin < 0 ? "#ff5c5c" : margin < mSafe ? "#ff9a4d" : margin < mSafe + 1 ? "#ffcf70" : "#6fdc8c";
      this._html("m_dew", `<span style="color:${col}">${this._f(dew.td, 1)}<small>°</small></span>`);
    }
  }
}

if (!customElements.get("waermepumpe-card")) customElements.define("waermepumpe-card", VitocalCard);
if (!customElements.get("waermepumpe-mini-card")) customElements.define("waermepumpe-mini-card", VitocalMiniCard);
window.customCards = window.customCards || [];
if (!window.customCards.find((c) => c.type === "waermepumpe-card")) {
  window.customCards.push({
    type: "waermepumpe-card",
    name: "Wärmepumpe (Vitocal 222-S)",
    description: "Animiertes Schema, nur lesen (ESPHome/Optolink).",
    preview: true,
  });
}
if (!window.customCards.find((c) => c.type === "waermepumpe-mini-card")) {
  window.customCards.push({
    type: "waermepumpe-mini-card",
    name: "Vitocal — Mini",
    description: "Version compacte animée : mode, températures, puissance et COP.",
    preview: true,
  });
}
console.info(`%c WAERMEPUMPE-CARD %c v${VC_VERSION}-wp1 `, "background:#ff6b3d;color:#fff;font-weight:700;border-radius:4px 0 0 4px", "background:#22262c;color:#fff;border-radius:0 4px 4px 0");
