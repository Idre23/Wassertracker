// =======================
// Config & Keys (oben!)
// =======================
const TARGET_ML = 2000;     // 2 L pro Tag
const RESET_HOUR = 3;       // täglicher Reset 03:00 lokal
const GLASS_KEY = 'water.v1.glassSize';
function storageKeyForDay(key){ return `water.v1.day.${key}`; }

// =======================
// Helpers: Datumslogik
// =======================
function dayKeyFor(date = new Date()){
  const d = new Date(date);
  const cutoff = new Date(d.getFullYear(), d.getMonth(), d.getDate(), RESET_HOUR, 0, 0, 0);
  if (d < cutoff){
    const y = new Date(cutoff);
    y.setDate(y.getDate() - 1);
    return y.toISOString().slice(0,10);
  }
  return d.toISOString().slice(0,10);
}
function todayKey(){ return dayKeyFor(new Date()); }

// =======================
// DOM-Griffe
// =======================
const addGlassBtn       = document.getElementById('addGlass');
const glassSizeLabel    = document.getElementById('glassSizeLabel');
const totalLitersEl     = document.getElementById('totalLiters');
const remainingLitersEl = document.getElementById('remainingLiters');
const progressFill      = document.getElementById('progressFill');
const lastAddEl         = document.getElementById('lastAdd');
const dayLabelEl        = document.getElementById('dayLabel');
const undoBtn           = document.getElementById('undo');
const resetTodayBtn     = document.getElementById('resetToday');

const settingsDlg       = document.getElementById('settings');
const openSettingsBtn   = document.getElementById('openSettings');
const glassInput        = document.getElementById('glassInput');
const saveSettingsBtn   = document.getElementById('saveSettings');

// =======================
// Load/Save
// =======================
function loadGlassSize(){
  const raw = localStorage.getItem(GLASS_KEY);
  const v = raw ? parseInt(raw,10) : NaN;
  if (!v || v < 50 || v > 1000) return 250; // Default 250 ml
  return v;
}
function saveGlassSize(ml){
  glassSizeMl = ml;
  localStorage.setItem(GLASS_KEY, String(ml));
  updateUI();
}

function loadTodayState(){
  const key = storageKeyForDay(todayKey());
  const raw = localStorage.getItem(key);
  if (!raw) return { totalMl: 0, history: [] };
  try{
    const parsed = JSON.parse(raw);
    if (typeof parsed.totalMl !== 'number' || !Array.isArray(parsed.history)){
      return { totalMl: 0, history: [] };
    }
    return parsed;
  }catch{
    return { totalMl: 0, history: [] };
  }
}
function saveTodayState(){
  const key = storageKeyForDay(todayKey());
  localStorage.setItem(key, JSON.stringify(state));
}

// =======================
// State (erst NACH den Funktionen initialisieren)
// =======================
let glassSizeMl = loadGlassSize();
let state       = loadTodayState(); // { totalMl, history[] }

// =======================
// UI
// =======================
function mlToLitersText(ml){ return (ml/1000).toFixed(1) + ' L'; }

function updateUI(){
  glassSizeLabel.textContent = `+${glassSizeMl} ml`;

  const pct = Math.min(100, Math.round((state.totalMl / TARGET_ML) * 100));
  progressFill.style.width = `${pct}%`;

  totalLitersEl.textContent = mlToLitersText(state.totalMl);
  const remaining = Math.max(0, TARGET_ML - state.totalMl);
  remainingLitersEl.textContent = mlToLitersText(remaining);

  if (state.history.length === 0){
    lastAddEl.textContent = 'Noch nichts hinzugefügt.';
    undoBtn.disabled = true;
  } else {
    const last = state.history[state.history.length - 1];
    lastAddEl.textContent = `Zuletzt: +${last} ml · Gesamt: ${mlToLitersText(state.totalMl)}`;
    undoBtn.disabled = false;
  }

  dayLabelEl.textContent = 'Heute';
}

// =======================
// Actions
// =======================
function addGlass(){
  state.totalMl += glassSizeMl;
  state.history.push(glassSizeMl);
  saveTodayState();
  updateUI();
}
function undoLast(){
  if (state.history.length === 0) return;
  const last = state.history.pop();
  state.totalMl = Math.max(0, state.totalMl - last);
  saveTodayState();
  updateUI();
}
function resetToday(){
  state = { totalMl: 0, history: [] };
  saveTodayState();
  updateUI();
}

// =======================
// Täglicher Reset um 03:00
// =======================
function scheduleNextReset(){
  const now = new Date();
  let next = new Date(now.getFullYear(), now.getMonth(), now.getDate(), RESET_HOUR, 0, 0, 0);
  if (now >= next){ next.setDate(next.getDate() + 1); }
  const ms = next - now;
  setTimeout(() => {
    state = loadTodayState(); // lädt neuen Tag
    updateUI();
    scheduleNextReset();
  }, ms);
}

// =======================
// Settings
// =======================
function openSettings(){
  glassInput.value = String(glassSizeMl);
  settingsDlg.showModal();
}
function saveSettings(ev){
  ev?.preventDefault();
  const val = parseInt(glassInput.value, 10);
  if (!val || val < 50 || val > 1000){
    alert('Bitte gib eine Glasgröße zwischen 50 und 1000 ml ein.');
    return;
  }
  saveGlassSize(val);
  settingsDlg.close();
}

// =======================
// Events
// =======================
addGlassBtn.addEventListener('click', addGlass);
undoBtn.addEventListener('click', undoLast);
resetTodayBtn.addEventListener('click', resetToday);

openSettingsBtn.addEventListener('click', openSettings);
saveSettingsBtn.addEventListener('click', saveSettings);

// =======================
// Boot
// =======================
(function init(){
  updateUI();
  scheduleNextReset();

  // Optional: beim ersten Start Settings vorschlagen
  if (glassSizeMl === 250){
    setTimeout(() => openSettings(), 300);
  }
})();
