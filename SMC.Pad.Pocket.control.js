/**
 * ╔══════════════════════════════════════════════════════════════════════════╗
 *  SMC Pad Pocket — Script Personalizado para Bitwig 6
 *  Versión 14.0 — Detail Pad Edition
 *
 *  CAMBIOS vs v13.0:
 *  ✅ Banco 8 — REDISEÑADO como "Detail Pad" (Performance Grid)
 *       Antes: secuenciador interno autónomo con motor propio.
 *       Ahora: grilla de performance que graba via noteInput en Bitwig.
 *       Layout:  3 filas (instrumentos) × 4 columnas (beat positions)
 *       — Fila 1 (pads 1-4):  voz 0 en beat 1.1, 1.2, 1.3, 1.4
 *       — Fila 2 (pads 5-8):  voz 1 en beat 1.1, 1.2, 1.3, 1.4
 *       — Fila 3 (pads 9-12): voz 2 en beat 1.1, 1.2, 1.3, 1.4
 *       Las voces se toman de drumVoiceNotes[] (heredadas del banco 1).
 *       Velocidad = presión física del pad → golpe suave = ghost note.
 *
 *  ✅ Banco 8 — bank buttons con DOBLE FUNCIÓN (tap vs hold)
 *       Pad 13 — tap corto:   celdas drum  -12  (doble tap = salir)
 *                hold 500ms:  compás anterior (con repetición automática)
 *       Pad 14 — tap:         popup info (compás actual + celdas + notas)
 *       Pad 15 — tap corto:   celdas drum  +12  (doble tap = salir)
 *                hold 500ms:  compás siguiente (con repetición automática)
 *       Shift long (>800ms):  salir al banco 1  (sin cambios)
 *
 *  ✅ Banco 8 — notas ahora pasan por noteInput
 *       Con overdub activo en Bitwig, cada pad graba la nota en el clip.
 *       drumPadOffset compartido con banco 4 y banco 1.
 *
 *  ✅ Fix: presets NR en banco 4 shift (índices incorrectos con 18 divs)
 *       Shift+1 → 1/4  (era índice 0="1 Bar",  ahora índice 6="1/4")
 *       Shift+2 → 1/16 (era índice 3="1/2",    ahora índice 12="1/16")
 *
 *  FLUJO RECOMENDADO:
 *   1. Banco 4 → activar Note Repeat, elegir subdivisión, ajustar offset celdas
 *   2. Banco 1 → tocar beat principal (kick, snare, hihat) con NR para fills
 *   3. Banco 8 → agregar detalles: ghost notes (suave), shakers, ghost snare
 *      — Tap 13/15 para cambiar celdas si los detalles son en celdas 13-24
 *      — Hold 13/15 para avanzar/retroceder compás (indicador visual)
 *
 *  BANCOS:
 *   1 = Drum Machine PURO   (notas 36-47 + offset, sin shift)
 *   2 = Vistas / Escenas    (sin cambios)
 *   3 = Producción Básica   (sin cambios)
 *   4 = MPC Control Hub     (sin cambios, fix índices NR presets)
 *   5 = Editor de Notas     (sin cambios)
 *   6 = Transporte/Control  (sin cambios)
 *   7 = Clip Launcher       (sin cambios)
 *   8 = Detail Pad          ← REDISEÑADO
 *
 *  BANCO 8 — Detail Pad (Performance Grid):
 *  ┌──────────┬──────────┬──────────┬──────────┐
 *  │  1: voz0 │  2: voz0 │  3: voz0 │  4: voz0 │  ← Instrumento voz 0
 *  │  beat1.1 │  beat1.2 │  beat1.3 │  beat1.4 │    (ej. kick, ghost kick)
 *  ├──────────┼──────────┼──────────┼──────────┤
 *  │  5: voz1 │  6: voz1 │  7: voz1 │  8: voz1 │  ← Instrumento voz 1
 *  │  beat1.1 │  beat1.2 │  beat1.3 │  beat1.4 │    (ej. snare, ghost snare)
 *  ├──────────┼──────────┼──────────┼──────────┤
 *  │  9: voz2 │ 10: voz2 │ 11: voz2 │ 12: voz2 │  ← Instrumento voz 2
 *  │  beat1.1 │  beat1.2 │  beat1.3 │  beat1.4 │    (ej. hihat, shaker)
 *  └──────────┴──────────┴──────────┴──────────┘
 *  [13: Celdas-/Compás-]  [14: Info]  [15: Celdas+/Compás+]
 *
 * ╚══════════════════════════════════════════════════════════════════════════╝
 */

loadAPI(18);

host.defineController(
    "SMC", "SMC Pad Pocket MPC", "14.0",
    "8cac1781-1637-46a4-a97d-79a629e41119", "Tarro"
);
host.defineMidiPorts(1, 1);
host.addDeviceNameBasedDiscoveryPair(["SMC Pad Pocket"], ["SMC Pad Pocket"]);

// ─── CONFIGURACIÓN MIDI ────────────────────────────────────────────────────────
const MIDI_CH   = 9;
const PAD_NOTES = [36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47];
const BANK_PADS = [48, 49, 50];
const SHIFT_PAD = 51;

// ─── NOTE REPEAT — 18 subdivisiones con tresillos y puntillos ─────────────────
const NR_DIV_NAMES = [
  "1 Bar", "1 Bar D", "1 Bar T",
  "1/2",   "1/2D",    "1/2T",
  "1/4",   "1/4D",    "1/4T",
  "1/8",   "1/8D",    "1/8T",
  "1/16",  "1/16D",   "1/16T",
  "1/32",  "1/32D",   "1/32T"
];

const NR_RATES = [
  4.0,      6.0,      2.666667,
  2.0,      3.0,      1.333333,
  1.0,      1.5,      0.666667,
  0.5,      0.75,     0.333333,
  0.25,     0.375,    0.166667,
  0.125,    0.1875,   0.083333
];

let nrDivIndex = 3; // inicia en 1/4

// ─── ESTADO GLOBAL ─────────────────────────────────────────────────────────────
let surface, cursorTrack, cursorDevice, cursorClip, transport, application;
let trackBank, sceneBank, noteInput, drumPadBank, padArp;
let midiIn, midiOut;

let activeBank         = 1;
let shiftPressed       = false;
let viewCycleIndex     = 0;
let panelCycleIndex    = 0;
let lateralCycleIndex  = 0;
let selectedTrackIndex = 0;
let selectedSlotIndex  = 0;
let bankButtons        = [];
const bankSize         = 8;

// Note Repeat
let noteRepeatActive   = false;

// Drum Pad Offset (3 grupos de 12: offset 0, 12, 24 → celdas 1-12, 13-24, 25-36)
let drumPadOffset      = 0;

// Tap Tempo
let tapTimestamps      = [];
const TAP_MAX_INTERVAL_MS = 3000;

// Tempo (actualizado por observer — usado por drum engine legacy)
let currentTempoBPM    = 120;

// ─── DRUM PATTERN (legacy, mantenido para compatibilidad) ──────────────────────
const VOICE_COUNT   = 3;
const BAR_COUNT     = 4;
const STEPS_PER_BAR = 4;

let drumVoiceNotes  = [36, 38, 42]; // Kick, Snare, HiHat (se actualizan desde banco 1)
let drumPattern     = [];
let currentBar      = 0;            // usado por funciones legacy
let drumPlayStep    = 0;
let drumIsPlaying   = false;
let drumTaskId      = null;
let stepNote        = 36;

const DOUBLE_TAP_MS = 300;
let lastTap13Time   = 0;
let lastTap15Time   = 0;
const LONG_PRESS_MS = 800; // para Shift long press (salir banco 8)

// ─── BANCO 8 — ESTADO DE BOTONES DE BANCO (tap vs hold) ───────────────────────
const BANK8_LONG_MS   = 500;  // ms para activar long press (navegación de compases)
const BANK8_REPEAT_MS = 200;  // ms entre repeticiones de compás al mantener

let bank8IsDown     = [false, false, false]; // [bankBtn1, bankBtn2, bankBtn3]
let bank8PressStart = [0, 0, 0];             // timestamp de cada press
let bank8LongFired  = [false, false, false]; // true cuando se disparó la acción long
let bank8Bar        = 1;                      // compás actual (display, 1-based)

// Brillo LED por fila en banco 8
const BANK8_ROW_BRIGHT = [80, 55, 35]; // voz0, voz1, voz2

function initDrumPattern() {
    drumPattern = [];
    for (let v = 0; v < VOICE_COUNT; v++) {
        drumPattern[v] = [];
        for (let b = 0; b < BAR_COUNT; b++) {
            drumPattern[v][b] = [false, false, false, false];
        }
    }
}

// ─── SISTEMA DE BANCOS ─────────────────────────────────────────────────────────
const bankActions = {
    1: { name: "Drum Machine",          handler: handleDrumMachine },
    2: { name: "Vistas / Escenas",      handler: handleArrangeView },
    3: { name: "Producción Básica",     handler: handleProductionBasic },
    4: { name: "MPC Control Hub",       handler: handleMPCControl },
    5: { name: "Editor de Notas",       handler: handleNoteEditor },
    6: { name: "Transporte/Control",    handler: handleTransportControl },
    7: { name: "Clip Launcher",         handler: handleDrumMachineExtended },
    8: { name: "Detail Pad",            handler: handleDrumPattern }
};

// ─── INIT ──────────────────────────────────────────────────────────────────────
function init() {
    host.println("=== SMC Pad Pocket v14.0 - Detail Pad Edition ===");

    midiIn  = host.getMidiInPort(0);
    midiOut = host.getMidiOutPort(0);

    noteInput = midiIn.createNoteInput("SMC Pads", "99????", "89????");
    noteInput.setShouldConsumeEvents(false);

    surface      = host.createHardwareSurface();
    transport    = host.createTransport();
    application  = host.createApplication();
    trackBank    = host.createMainTrackBank(bankSize, 0, 0);
    cursorTrack  = host.createCursorTrack("SMC_CURSOR_TRACK", "Cursor Track", 0, 12, true);
    cursorDevice = cursorTrack.createCursorDevice();
    sceneBank    = host.createSceneBank(8);

    cursorClip = host.createLauncherCursorClip(16, 128);

    drumPadBank = cursorDevice.createDrumPadBank(16);
    drumPadBank.setIndication(true);
    for (let i = 0; i < 12; i++) {
        drumPadBank.getItemAt(i).exists().markInterested();
    }

    transport.tempo().markInterested();
    transport.tempo().addValueObserver(function(v) {
        currentTempoBPM = 20 + v * (666 - 20);
    });

    // Observer de playback — banco 8 ya no usa motor interno
    transport.isPlaying().markInterested();
    transport.isPlaying().addValueObserver(function(playing) {
        drumIsPlaying = playing;
        // Banco 8 v14.0: notas via noteInput, no hay motor propio que iniciar/detener
    });

    for (let i = 0; i < 12; i++) {
        const ci = i;
        cursorTrack.clipLauncherSlotBank().getItemAt(i).exists().markInterested();
        cursorTrack.clipLauncherSlotBank().getItemAt(i).isSelected().markInterested();
        cursorTrack.clipLauncherSlotBank().getItemAt(i).isSelected().addValueObserver(function(v) {
            if (v) selectedSlotIndex = ci;
        });
    }

    for (let i = 0; i < 8; i++) sceneBank.getScene(i).exists().markInterested();
    cursorTrack.position().markInterested();
    cursorTrack.arm().markInterested();
    cursorTrack.mute().markInterested();
    cursorTrack.solo().markInterested();
    cursorDevice.isEnabled().markInterested();
    cursorDevice.isWindowOpen().markInterested();
    transport.isMetronomeEnabled().markInterested();
    transport.isArrangerLoopEnabled().markInterested();
    transport.isArrangerOverdubEnabled().markInterested();
    transport.isClipLauncherOverdubEnabled().markInterested();
    cursorTrack.position().addValueObserver(function(pos) { selectedTrackIndex = pos; });

    // ── Arpeggiador nativo para Note Repeat ───────────────────────────────────
    padArp = noteInput.arpeggiator();
    padArp.mode().set("all");
    padArp.usePressureToVelocity().set(true);
    padArp.shuffle().set(false);
    padArp.octaves().markInterested();
    padArp.octaves().set(0);
    padArp.isEnabled().set(false);
    padArp.rate().set(NR_RATES[nrDivIndex]);

    // ── Pads principales 1-12 ─────────────────────────────────────────────────
    for (let i = 0; i < 12; i++) {
        let btn = surface.createHardwareButton("PAD_" + (i + 1));
        btn.pressedAction().setActionMatcher(midiIn.createNoteOnActionMatcher(MIDI_CH, PAD_NOTES[i]));
        btn.releasedAction().setActionMatcher(midiIn.createNoteOffActionMatcher(MIDI_CH, PAD_NOTES[i]));
        const idx = i;
        btn.isPressed().addValueObserver(function(v) {
            if (v) onPadPress(idx);
            else   onPadRelease(idx);
        });
    }

    // ── Botones de banco — con soporte de release para tap vs hold ────────────
    for (let i = 0; i < 3; i++) {
        let btn = surface.createHardwareButton("BANK_BTN_" + (i + 1));
        btn.pressedAction().setActionMatcher(midiIn.createNoteOnActionMatcher(MIDI_CH, BANK_PADS[i]));
        btn.releasedAction().setActionMatcher(midiIn.createNoteOffActionMatcher(MIDI_CH, BANK_PADS[i]));
        const bn = i + 1;
        btn.isPressed().addValueObserver(function(v) {
            if (v) onBankPress(bn);
            else   onBankRelease(bn); // ← v14.0: release también notificado
        });
        bankButtons.push(btn);
    }

    // ── Shift ─────────────────────────────────────────────────────────────────
    let shiftBtn = surface.createHardwareButton("SHIFT_PAD");
    shiftBtn.pressedAction().setActionMatcher(midiIn.createNoteOnActionMatcher(MIDI_CH, SHIFT_PAD));
    shiftBtn.releasedAction().setActionMatcher(midiIn.createNoteOffActionMatcher(MIDI_CH, SHIFT_PAD));
    shiftBtn.isPressed().addValueObserver(function(v) {
        shiftPressed = v;
        updateAllLEDs();
        if (v) {
            host.showPopupNotification("Shift Activado");
            // Banco 8: long press >800ms para salir al banco 1
            if (activeBank === 8) {
                host.scheduleTask(function() {
                    if (shiftPressed && activeBank === 8) {
                        setActiveBank(1);
                        host.showPopupNotification("← Salir al banco 1");
                    }
                }, LONG_PRESS_MS);
            }
        }
    });

    initDrumPattern();
    setActiveBank(1);
    host.showPopupNotification("SMC Pad Pocket v14.0 — Detail Pad Edition");
}

// ══════════════════════════════════════════════════════════════════════════════
// DRUM TRANSLATION — tabla de teclas para banco 1
// ══════════════════════════════════════════════════════════════════════════════

/**
 * Aplica la tabla de traducción para banco 1.
 * Pads físicos (36-47) → pads + drumPadOffset (accede a celdas 1-12, 13-24 ó 25-36).
 */
function applyDrumTranslation() {
    let table = new Array(128).fill(0).map(function(_, i) { return i; });
    for (let n of BANK_PADS) table[n] = -1;
    table[SHIFT_PAD] = -1;
    for (let i = 0; i < 12; i++) {
        table[PAD_NOTES[i]] = PAD_NOTES[i] + drumPadOffset;
    }
    noteInput.setKeyTranslationTable(table);
}

/**
 * Aplica la tabla de traducción para banco 8 (Detail Pad).
 *
 * Cada FILA de 4 pads toca el MISMO instrumento (drumVoiceNotes[voz] + offset).
 * Las 4 columnas son "posiciones de beat" — el usuario toca en el momento correcto.
 *
 *   Fila 1 (pads 1-4, notas 36-39) → drumVoiceNotes[0] + drumPadOffset
 *   Fila 2 (pads 5-8, notas 40-43) → drumVoiceNotes[1] + drumPadOffset
 *   Fila 3 (pads 9-12, notas 44-47) → drumVoiceNotes[2] + drumPadOffset
 *
 * Velocidad = presión física del pad → golpe suave = ghost note automáticamente.
 */
function applyBank8Translation() {
    let table = new Array(128).fill(0).map(function(_, i) { return i; });
    for (let n of BANK_PADS) table[n] = -1;
    table[SHIFT_PAD] = -1;
    for (let i = 0; i < 4; i++)  table[PAD_NOTES[i]] = drumVoiceNotes[0] + drumPadOffset;
    for (let i = 4; i < 8; i++)  table[PAD_NOTES[i]] = drumVoiceNotes[1] + drumPadOffset;
    for (let i = 8; i < 12; i++) table[PAD_NOTES[i]] = drumVoiceNotes[2] + drumPadOffset;
    noteInput.setKeyTranslationTable(table);
}

/**
 * Cambia el offset del drum pad bank (cícla entre 3 grupos de 12 celdas).
 */
function setDrumPadOffset(newOffset) {
    const CYCLE = 36;
    drumPadOffset = ((newOffset % CYCLE) + CYCLE) % CYCLE;
    if (activeBank === 1) applyDrumTranslation();
    if (activeBank === 8) applyBank8Translation(); // ← v14.0
    drumPadBank.scrollPosition().set(drumPadOffset);
    const startCell = drumPadOffset + 1;
    const endCell   = drumPadOffset + 12;
    host.showPopupNotification(
        "Drum Celdas " + startCell + "–" + endCell +
        (drumPadOffset === 0 ? " (inicio)" : "")
    );
    if (activeBank === 4) updateBank4LEDs();
    if (activeBank === 8) updateDrumPatternLEDs();
}

// ─── GESTIÓN DE BANCOS ─────────────────────────────────────────────────────────

function onBankPress(bankNum) {
    // ── Banco 8: dual function — tap=celdas, hold=compás ─────────────────────
    if (activeBank === 8) {
        if (bankNum === 1 || bankNum === 3) {
            const idx       = bankNum - 1; // índice en bank8IsDown[] (0 ó 2)
            const direction = (bankNum === 3) ? 1 : -1;

            bank8IsDown[idx]     = true;
            bank8PressStart[idx] = Date.now();
            bank8LongFired[idx]  = false;

            // Programar long press → navegación de compás
            host.scheduleTask(function() {
                if (bank8IsDown[idx]) {
                    bank8LongFired[idx] = true;
                    bank8Bar = Math.max(1, bank8Bar + direction);
                    host.showPopupNotification(
                        "Compás " + bank8Bar +
                        " | Celdas " + (drumPadOffset + 1) + "–" + (drumPadOffset + 12)
                    );
                    updateDrumPatternLEDs();
                    // Repetición automática mientras se mantiene presionado
                    scheduleBank8BarRepeat(idx, direction);
                }
            }, BANK8_LONG_MS);
            return;
        }

        if (bankNum === 2) {
            const v = drumVoiceNotes;
            host.showPopupNotification(
                "B8 Compás " + bank8Bar +
                " | Celdas " + (drumPadOffset + 1) + "–" + (drumPadOffset + 12) +
                " | v0=" + (v[0] + drumPadOffset) +
                " v1=" + (v[1] + drumPadOffset) +
                " v2=" + (v[2] + drumPadOffset)
            );
            return;
        }
    }

    // ── Banco 7: shift + banco1 + banco2 simultáneos ──────────────────────────
    if (shiftPressed && bankButtons[0].isPressed().get() && bankButtons[1].isPressed().get()) {
        setActiveBank(7); return;
    }
    // ── Banco 8: shift + banco3 ────────────────────────────────────────────────
    if (shiftPressed && bankNum === 3) {
        setActiveBank(8); return;
    }
    setActiveBank(shiftPressed ? (bankNum + 3) : bankNum);
}

/**
 * Release de botón de banco.
 * En banco 8: detecta si fue tap corto (acción de celdas) o long (ya ejecutada).
 */
function onBankRelease(bankNum) {
    if (activeBank === 8) {
        if (bankNum === 1 || bankNum === 3) {
            const idx = bankNum - 1;

            // Guardia: el press no ocurrió mientras estábamos en banco 8
            // (ej. se entró con shift+banco3, y este es el release de ese press)
            if (!bank8IsDown[idx]) return;

            bank8IsDown[idx] = false;

            if (!bank8LongFired[idx]) {
                // ── Tap corto → navegación de celdas ─────────────────────────
                const now = Date.now();
                if (bankNum === 1) {
                    if (now - lastTap13Time < DOUBLE_TAP_MS) { setActiveBank(1); return; }
                    lastTap13Time = now;
                    setDrumPadOffset(drumPadOffset - 12);
                } else {
                    if (now - lastTap15Time < DOUBLE_TAP_MS) { setActiveBank(1); return; }
                    lastTap15Time = now;
                    setDrumPadOffset(drumPadOffset + 12);
                }
            }
            // Si long fue disparado: la acción ya ocurrió, no hacer nada al soltar
        }
    }
}

/**
 * Repetición automática de navegación de compás mientras el botón sigue presionado.
 */
function scheduleBank8BarRepeat(idx, direction) {
    host.scheduleTask(function() {
        if (bank8IsDown[idx]) {
            bank8Bar = Math.max(1, bank8Bar + direction);
            host.showPopupNotification(
                "Compás " + bank8Bar +
                " | Celdas " + (drumPadOffset + 1) + "–" + (drumPadOffset + 12)
            );
            updateDrumPatternLEDs();
            scheduleBank8BarRepeat(idx, direction);
        }
    }, BANK8_REPEAT_MS);
}

function setActiveBank(bank) {
    if (bank < 1 || bank > 8) return;
    // Drum engine legacy: ya no aplica para banco 8, stopDrumEngine es no-op
    if (activeBank === 8 && bank !== 8) stopDrumEngine();
    activeBank = bank;

    if (bank === 1) {
        applyDrumTranslation();
    } else if (bank === 8) {
        // v14.0: banco 8 usa translation table → notas via noteInput
        applyBank8Translation();
        // Resetear estado de botones de banco al entrar a banco 8
        bank8IsDown     = [false, false, false];
        bank8LongFired  = [false, false, false];
    } else {
        // Todos los demás bancos: bloquear notas de pads
        let table = new Array(128).fill(0).map(function(_, i) { return i; });
        for (let n = 36; n <= 51; n++) table[n] = -1;
        noteInput.setKeyTranslationTable(table);
    }

    updateAllLEDs();
    // v14.0: banco 8 ya no inicia motor interno
    // if (bank === 8 && drumIsPlaying) startDrumEngine();
    host.showPopupNotification("Banco " + bank + " — " + (bankActions[bank] ? bankActions[bank].name : "?"));
}

// ─── DISPATCHER DE PADS ────────────────────────────────────────────────────────
function onPadPress(index) {
    const padNum = index + 1;
    if (bankActions[activeBank]) {
        bankActions[activeBank].handler(padNum, 100);
    }
}

function onPadRelease(index) {
    // El arpeggiador nativo gestiona Note Repeat al soltar pads
}

// ══════════════════════════════════════════════════════════════════════════════
// BANCO 1 — DRUM MACHINE PURO
// ══════════════════════════════════════════════════════════════════════════════
function handleDrumMachine(pad, velocity) {
    // Actualizar drumVoiceNotes[] para que banco 8 sepa qué instrumento es cada fila
    const note  = PAD_NOTES[pad - 1];
    const voice = Math.floor((pad - 1) / 4); // pads 1-4=voz0, 5-8=voz1, 9-12=voz2
    if (voice < VOICE_COUNT) drumVoiceNotes[voice] = note;
    stepNote = note;
    // El sonido lo gestiona noteInput + applyDrumTranslation
}

// ══════════════════════════════════════════════════════════════════════════════
// BANCO 4 — MPC CONTROL HUB
// ══════════════════════════════════════════════════════════════════════════════
function handleMPCControl(pad, velocity) {
    if (shiftPressed) handleMPCControlShift(pad);
    else              handleMPCControlNormal(pad);
}

function handleMPCControlNormal(pad) {
    switch (pad) {
        case 1:  toggleNoteRepeat(); break;
        case 2:  cycleNRDivision(1); break;
        case 3:  setDrumPadOffset(drumPadOffset + 12); break;
        case 4:  setDrumPadOffset(drumPadOffset - 12); break;
        case 5:  quantizeActiveClip(1.0); break;
        case 6:  quantizeActiveClip(0.5); break;
        case 7:  handleTapTempo(); break;
        case 8:
            transport.isMetronomeEnabled().toggle();
            host.showPopupNotification(transport.isMetronomeEnabled().get() ? "Metrónomo ON" : "Metrónomo OFF");
            break;
        case 9:  application.undo(); host.showPopupNotification("Deshacer"); break;
        case 10: application.redo(); host.showPopupNotification("Rehacer"); break;
        case 11:
            transport.isArrangerLoopEnabled().toggle();
            host.showPopupNotification(transport.isArrangerLoopEnabled().get() ? "Loop ON" : "Loop OFF");
            break;
        case 12:
            transport.isClipLauncherOverdubEnabled().toggle();
            host.showPopupNotification("Launcher Overdub Toggle");
            break;
    }
}

function handleMPCControlShift(pad) {
    switch (pad) {
        // ── Presets NR (fix v14.0: índices corregidos para 18 divisiones) ─────
        case 1:
            // 1/4 = índice 6 (antes era 0="1 Bar" — bug de migración)
            setNRDivision(6);
            break;
        case 2:
            // 1/16 = índice 12 (antes era 3="1/2" — bug de migración)
            setNRDivision(12);
            break;
        case 3:  setDrumPadOffset(0); break;
        case 4:  application.duplicate(); host.showPopupNotification("Duplicar"); break;
        case 5:
            cursorTrack.clipLauncherSlotBank().getItemAt(selectedSlotIndex).createEmptyClip(4);
            host.showPopupNotification("Clip vacío (4 comp.) en ranura " + (selectedSlotIndex + 1));
            break;
        case 6:
            cursorTrack.clipLauncherSlotBank().getItemAt(selectedSlotIndex).deleteObject();
            host.showPopupNotification("Clip eliminado (ranura " + (selectedSlotIndex + 1) + ")");
            break;
        case 7:  cursorTrack.solo().toggle(); host.showPopupNotification(cursorTrack.solo().get() ? "Solo ON" : "Solo OFF"); break;
        case 8:  cursorTrack.arm().toggle();  host.showPopupNotification(cursorTrack.arm().get() ? "Pista ARMADA" : "Pista DESARMADA"); break;
        case 9:  transport.play();   host.showPopupNotification("Play");   break;
        case 10: transport.stop();   host.showPopupNotification("Stop");   break;
        case 11: transport.record(); host.showPopupNotification("Record"); break;
        case 12: cursorTrack.mute().toggle(); host.showPopupNotification(cursorTrack.mute().get() ? "Mute ON" : "Mute OFF"); break;
    }
}

// ══════════════════════════════════════════════════════════════════════════════
// MPC FUNCTIONS
// ══════════════════════════════════════════════════════════════════════════════

function toggleNoteRepeat() {
    noteRepeatActive = !noteRepeatActive;
    if (noteRepeatActive) {
        padArp.mode().set("all");
        padArp.shuffle().set(false);
        padArp.octaves().set(0);
        padArp.rate().set(NR_RATES[nrDivIndex]);
    }
    padArp.isEnabled().set(noteRepeatActive);
    if (noteRepeatActive) {
        host.scheduleTask(function() { padArp.octaves().set(0); }, 80);
    }
    host.showPopupNotification(
        noteRepeatActive
        ? "Note Repeat ON — " + NR_DIV_NAMES[nrDivIndex]
        : "Note Repeat OFF"
    );
    if (activeBank === 4) updateBank4LEDs();
}

function cycleNRDivision(dir) {
    nrDivIndex = (nrDivIndex + dir + NR_DIV_NAMES.length) % NR_DIV_NAMES.length;
    padArp.octaves().set(0);
    padArp.rate().set(NR_RATES[nrDivIndex]);
    host.showPopupNotification("Note Repeat: " + NR_DIV_NAMES[nrDivIndex]);
}

function setNRDivision(index) {
    nrDivIndex = Math.max(0, Math.min(index, NR_DIV_NAMES.length - 1));
    padArp.octaves().set(0);
    padArp.rate().set(NR_RATES[nrDivIndex]);
    host.showPopupNotification("Note Repeat → " + NR_DIV_NAMES[nrDivIndex]);
}

function quantizeActiveClip(amount) {
    let found = false;
    for (let i = 0; i < 12; i++) {
        if (cursorTrack.clipLauncherSlotBank().getItemAt(i).isSelected().get()) {
            found = true; break;
        }
    }
    if (!found) cursorTrack.clipLauncherSlotBank().getItemAt(0).select();
    cursorClip.quantize(amount);
    host.showPopupNotification("Quantize " + Math.round(amount * 100) + "% aplicado");
}

function handleTapTempo() {
    const now = Date.now();
    let fresh = [];
    for (let t = 0; t < tapTimestamps.length; t++) {
        if (now - tapTimestamps[t] < TAP_MAX_INTERVAL_MS) fresh.push(tapTimestamps[t]);
    }
    fresh.push(now);
    tapTimestamps = fresh;
    transport.tapTempo();
    if (tapTimestamps.length >= 2) {
        let intervals = [];
        for (let k = 1; k < tapTimestamps.length; k++) {
            intervals.push(tapTimestamps[k] - tapTimestamps[k - 1]);
        }
        let sum = 0;
        for (let m = 0; m < intervals.length; m++) sum += intervals[m];
        host.showPopupNotification("Tap Tempo — " + Math.round(60000 / (sum / intervals.length)) + " BPM");
    } else {
        host.showPopupNotification("Tap Tempo — tocando...");
    }
}

// ══════════════════════════════════════════════════════════════════════════════
// BANCO 8 — DETAIL PAD (Performance Grid)
// ══════════════════════════════════════════════════════════════════════════════
//
//  La nota se dispara ANTES de que llegue aquí (via noteInput + translation table).
//  Este handler solo hace feedback visual (LED flash + popup).
//
function handleDrumPattern(pad, velocity) {
    if (pad < 1 || pad > 12) return;

    const voice = Math.floor((pad - 1) / STEPS_PER_BAR); // 0, 1, 2
    const step  = (pad - 1) % STEPS_PER_BAR;             // 0, 1, 2, 3
    const nota  = drumVoiceNotes[voice] + drumPadOffset;

    // Flash LED: brillo máximo al tocar, vuelve al brillo de fila
    midiOut.sendMidi(0x99, PAD_NOTES[pad - 1], 127);
    host.scheduleTask(function() {
        if (activeBank === 8) {
            midiOut.sendMidi(0x99, PAD_NOTES[pad - 1], BANK8_ROW_BRIGHT[voice]);
        }
    }, 120);

    host.showPopupNotification(
        "v" + (voice + 1) + "  beat " + bank8Bar + "." + (step + 1) +
        "  nota " + nota +
        "  [celdas " + (drumPadOffset + 1) + "-" + (drumPadOffset + 12) + "]"
    );
}

// ─── DRUM ENGINE LEGACY (mantenido, ya no se usa en banco 8) ──────────────────
//  Se conservan estas funciones para no romper referencias (exit llama stopDrumEngine).
//  El banco 8 v14.0 usa noteInput en lugar del motor interno.

function getDrumStepIntervalMs() {
    return 60000 / Math.max(20, Math.min(666, currentTempoBPM));
}

function drumTick() {
    // Motor legacy — no activo en v14.0 (banco 8 usa noteInput)
    if (!drumIsPlaying || drumTaskId === null) { drumTaskId = null; return; }
    const bar  = Math.floor(drumPlayStep / STEPS_PER_BAR);
    const step = drumPlayStep % STEPS_PER_BAR;
    for (let v = 0; v < VOICE_COUNT; v++) {
        if (drumPattern[v][bar][step]) {
            const noteOn  = drumVoiceNotes[v];
            midiOut.sendMidi(0x99, noteOn, 100);
            const halfMs  = Math.round(getDrumStepIntervalMs() * 0.45);
            const noteOff = noteOn;
            host.scheduleTask(function() { midiOut.sendMidi(0x89, noteOff, 0); }, halfMs);
        }
    }
    drumPlayStep = (drumPlayStep + 1) % (BAR_COUNT * STEPS_PER_BAR);
    drumTaskId   = host.scheduleTask(drumTick, Math.round(getDrumStepIntervalMs()));
}

function startDrumEngine() {
    // No-op en v14.0 (banco 8 no usa motor interno)
}

function stopDrumEngine() {
    // Limpieza legacy — inocua si el motor no estaba corriendo
    drumTaskId   = null;
    drumPlayStep = 0;
}

// ══════════════════════════════════════════════════════════════════════════════
// BANCO 2 — VISTAS / ESCENAS
// ══════════════════════════════════════════════════════════════════════════════
function handleArrangeView(pad, velocity) {
    if (shiftPressed) handleArrangeViewShift(pad);
    else              handleArrangeViewNormal(pad, velocity);
}

function handleArrangeViewNormal(pad, velocity) {
    switch (pad) {
        case 1: application.toggleInspector();         application.focusPanelToLeft();  host.showPopupNotification("Inspector"); break;
        case 2: application.toggleDevices();           application.focusPanelBelow();   host.showPopupNotification("Toggle Devices"); break;
        case 3: cycleMainView();                       application.focusPanelAbove();   break;
        case 4: application.toggleBrowserVisibility(); application.focusPanelToRight(); host.showPopupNotification("Toggle Browser"); break;
        case 5: launchScene(0); break;
        case 6: launchScene(1); break;
        case 7: launchScene(2); break;
        case 8: launchScene(3); break;
        case 9:  cursorTrack.arm().set(false); navigateVertical(-1); host.scheduleTask(function() { cursorTrack.arm().set(true); host.showPopupNotification("Pista anterior — Armada"); }, 100); break;
        case 10: cursorTrack.arm().set(false); navigateVertical(1);  host.scheduleTask(function() { cursorTrack.arm().set(true); host.showPopupNotification("Pista siguiente — Armada"); }, 100); break;
        case 11: navigateHorizontal(-1); host.showPopupNotification("Navegar Izquierda"); break;
        case 12: navigateHorizontal(1);  host.showPopupNotification("Navegar Derecha"); break;
    }
}

function handleArrangeViewShift(pad) {
    switch (pad) {
        case 1: application.escape();    host.showPopupNotification("Escape");    break;
        case 2: application.zoomIn();    application.focusPanelAbove(); host.showPopupNotification("Zoom In");  break;
        case 3: application.zoomOut();   application.focusPanelAbove(); host.showPopupNotification("Zoom Out"); break;
        case 4: application.enter();     host.showPopupNotification("Enter");     break;
        case 5: launchScene(4); break;
        case 6: launchScene(5); break;
        case 7: launchScene(6); break;
        case 8: launchScene(7); break;
        case 9:  cycleMainView(); application.focusPanelAbove(); break;
        case 10: handleEnterAction(); break;
        case 11: application.undo(); host.showPopupNotification("Deshacer"); break;
        case 12: application.redo(); host.showPopupNotification("Rehacer"); break;
    }
}

// ══════════════════════════════════════════════════════════════════════════════
// BANCO 3 — PRODUCCIÓN BÁSICA
// ══════════════════════════════════════════════════════════════════════════════
function handleProductionBasic(pad, velocity) {
    if (shiftPressed) handleProductionBasicShift(pad);
    else              handleProductionBasicNormal(pad);
}

function handleProductionBasicNormal(pad) {
    switch (pad) {
        case 1: application.createInstrumentTrack(-1); host.showPopupNotification("Pista de instrumento creada"); break;
        case 2: application.createAudioTrack(-1);      host.showPopupNotification("Pista de audio creada");       break;
        case 3: application.createEffectTrack(-1);     host.showPopupNotification("Pista de efecto creada");      break;
        case 4: application.toggleDevices();            application.focusPanelBelow(); host.showPopupNotification("Vista Dispositivos"); break;
        case 5: cursorDevice.selectPrevious(); host.showPopupNotification("Dispositivo anterior"); break;
        case 6: cursorDevice.selectNext();     host.showPopupNotification("Dispositivo siguiente"); break;
        case 7: cursorTrack.mute().toggle(); host.showPopupNotification(cursorTrack.mute().get() ? "Mute ON" : "Mute OFF"); break;
        case 8: cursorTrack.solo().toggle(); host.showPopupNotification(cursorTrack.solo().get() ? "Solo ON" : "Solo OFF"); break;
        case 9:  navigateVertical(-1);  host.showPopupNotification("Pista anterior"); break;
        case 10: navigateVertical(1);   host.showPopupNotification("Pista siguiente"); break;
        case 11: application.focusPanelAbove(); host.showPopupNotification("Foco Panel Superior"); break;
        case 12: application.focusPanelBelow(); host.showPopupNotification("Foco Panel Inferior"); break;
    }
}

function handleProductionBasicShift(pad) {
    switch (pad) {
        case 1: application.escape();    host.showPopupNotification("Escape");   break;
        case 2: application.cut();       host.showPopupNotification("Cortar");   break;
        case 3: application.duplicate(); host.showPopupNotification("Duplicar"); break;
        case 4: application.enter();     host.showPopupNotification("Enter");    break;
        case 5: application.copy();      host.showPopupNotification("Copiar");   break;
        case 6: application.undo();      host.showPopupNotification("Deshacer"); break;
        case 7: application.redo();      host.showPopupNotification("Rehacer");  break;
        case 8: application.paste();     host.showPopupNotification("Pegar");    break;
        case 9:  cycleMainView();    application.focusPanelAbove(); break;
        case 10: cycleDevicePanel(); application.focusPanelBelow(); break;
        case 11: application.focusPanelAbove(); break;
        case 12: application.focusPanelBelow(); break;
    }
}

// ══════════════════════════════════════════════════════════════════════════════
// BANCO 5 — EDITOR DE NOTAS
// ══════════════════════════════════════════════════════════════════════════════
function handleNoteEditor(pad, velocity) {
    if (shiftPressed) handleNoteEditorShift(pad);
    else              handleNoteEditorNormal(pad);
}

function handleNoteEditorNormal(pad) {
    switch (pad) {
        case 1: application.toggleInspector();         application.focusPanelToLeft();  host.showPopupNotification("Inspector"); break;
        case 2: application.toggleDevices();           application.focusPanelBelow();   host.showPopupNotification("Toggle Devices"); break;
        case 3: cycleMainView();                       application.focusPanelAbove();   break;
        case 4: application.toggleBrowserVisibility(); application.focusPanelToRight(); host.showPopupNotification("Toggle Browser"); break;
        case 5:  application.arrowKeyUp();    host.showPopupNotification("Transpose +1"); break;
        case 6:  application.arrowKeyDown();  host.showPopupNotification("Transpose -1"); break;
        case 7:  application.arrowKeyLeft();  host.showPopupNotification("Nudge Left");   break;
        case 8:  application.arrowKeyRight(); host.showPopupNotification("Nudge Right");  break;
        case 9:  navigateVertical(-1); host.showPopupNotification("Pista anterior"); break;
        case 10: navigateVertical(1);  host.showPopupNotification("Pista siguiente"); break;
        case 11: application.enter();  host.showPopupNotification("Enter"); break;
        case 12: handleEnterAction();  break;
    }
}

function handleNoteEditorShift(pad) {
    switch (pad) {
        case 1: application.escape();    host.showPopupNotification("Escape");   break;
        case 2: application.cut();       host.showPopupNotification("Cortar");   break;
        case 3: application.duplicate(); host.showPopupNotification("Duplicar"); break;
        case 4: application.enter();     host.showPopupNotification("Enter");    break;
        case 5: application.copy();      host.showPopupNotification("Copiar");   break;
        case 6: application.undo();      host.showPopupNotification("Deshacer"); break;
        case 7: application.redo();      host.showPopupNotification("Rehacer");  break;
        case 8: application.paste();     host.showPopupNotification("Pegar");    break;
        case 9:  application.selectAll(); host.showPopupNotification("Seleccionar Todo"); break;
        case 10: application.zoomToFit(); application.focusPanelAbove(); host.showPopupNotification("Ajuste de Zoom"); break;
        case 11: application.zoomIn();    host.showPopupNotification("Zoom In");  break;
        case 12: application.zoomOut();   host.showPopupNotification("Zoom Out"); break;
    }
}

// ══════════════════════════════════════════════════════════════════════════════
// BANCO 6 — TRANSPORTE / CONTROL GLOBAL
// ══════════════════════════════════════════════════════════════════════════════
function handleTransportControl(pad, velocity) {
    if (shiftPressed) handleTransportControlShift(pad);
    else              handleTransportControlNormal(pad);
}

function handleTransportControlNormal(pad) {
    switch (pad) {
        case 1:  transport.tapTempo();                    host.showPopupNotification("Tap Tempo"); break;
        case 2:  handleEnterAction();                     break;
        case 3:  transport.isMetronomeEnabled().toggle(); host.showPopupNotification(transport.isMetronomeEnabled().get() ? "Metrónomo ON" : "Metrónomo OFF"); break;
        case 4:  transport.isClipLauncherOverdubEnabled().toggle(); host.showPopupNotification("Overdub Toggle"); break;
        case 5:  application.toggleDevices(); host.showPopupNotification("Toggle Devices"); break;
        case 6:  transport.play();   host.showPopupNotification("Play");   break;
        case 7:  transport.stop();   host.showPopupNotification("Stop");   break;
        case 8:  transport.record(); host.showPopupNotification("Record"); break;
        case 9:  application.toggleFullScreen();        host.showPopupNotification("Toggle Full Screen"); break;
        case 10: application.toggleBrowserVisibility(); host.showPopupNotification("Toggle Browser"); break;
        case 11: application.previousProject();         host.showPopupNotification("Proyecto Anterior"); break;
        case 12: application.nextProject();             host.showPopupNotification("Proyecto Siguiente"); break;
    }
}

function handleTransportControlShift(pad) {
    switch (pad) {
        case 1: application.escape();    host.showPopupNotification("Escape");   break;
        case 2: application.cut();       host.showPopupNotification("Cortar");   break;
        case 3: application.duplicate(); host.showPopupNotification("Duplicar"); break;
        case 4: application.enter();     host.showPopupNotification("Enter");    break;
        case 5: application.copy();      host.showPopupNotification("Copiar");   break;
        case 6: application.undo();      host.showPopupNotification("Deshacer"); break;
        case 7: application.redo();      host.showPopupNotification("Rehacer");  break;
        case 8: application.paste();     host.showPopupNotification("Pegar");    break;
        case 9:  cycleMainView();    application.focusPanelAbove(); break;
        case 10: cycleDevicePanel(); application.focusPanelAbove(); break;
        case 11: cycleLeftPanel();   host.showPopupNotification("Ciclar Paneles Laterales"); break;
        case 12: handleEnterAction(); break;
    }
}

// ══════════════════════════════════════════════════════════════════════════════
// BANCO 7 — CLIP LAUNCHER
// ══════════════════════════════════════════════════════════════════════════════
function handleDrumMachineExtended(pad, velocity) {
    if (shiftPressed) {
        handleDrumMachineExtendedShift(pad);
    } else {
        if (pad >= 1 && pad <= 8) {
            cursorTrack.clipLauncherSlotBank().launch(pad - 1);
            host.showPopupNotification("Clip " + pad + " lanzado");
        } else {
            switch (pad) {
                case 9:  application.arrowKeyUp();    host.showPopupNotification("Arriba");    break;
                case 10: application.arrowKeyDown();  host.showPopupNotification("Abajo");     break;
                case 11: application.arrowKeyLeft();  host.showPopupNotification("Izquierda"); break;
                case 12: application.arrowKeyRight(); host.showPopupNotification("Derecha");   break;
            }
        }
    }
}

function handleDrumMachineExtendedShift(pad) {
    switch (pad) {
        case 1: launchScene(0); break;
        case 2: launchScene(1); break;
        case 3: launchScene(2); break;
        case 4: launchScene(3); break;
        case 5: cursorTrack.clipLauncherSlotBank().getItemAt(selectedSlotIndex).select(); host.showPopupNotification("Foco Ranura " + (selectedSlotIndex + 1)); break;
        case 6: cursorTrack.clipLauncherSlotBank().getItemAt(selectedSlotIndex).createEmptyClip(8); host.showPopupNotification("Clip vacío en ranura " + (selectedSlotIndex + 1)); break;
        case 7: cursorTrack.stop(); host.showPopupNotification("Stop pista"); break;
        case 8: cursorTrack.clipLauncherSlotBank().getItemAt(selectedSlotIndex).deleteObject(); host.showPopupNotification("Clip eliminado en ranura " + (selectedSlotIndex + 1)); break;
        case 9:  cursorTrack.arm().set(false); navigateVertical(-1); host.scheduleTask(function() { cursorTrack.arm().set(true); host.showPopupNotification("Pista anterior — Armada"); }, 100); break;
        case 10: cursorTrack.arm().set(false); navigateVertical(1);  host.scheduleTask(function() { cursorTrack.arm().set(true); host.showPopupNotification("Pista siguiente — Armada"); }, 100); break;
        case 11: application.enter(); host.showPopupNotification("Enter"); break;
        case 12: transport.isClipLauncherOverdubEnabled().toggle(); host.showPopupNotification("Overdub Toggle"); break;
    }
}

// ─── FUNCIONES COMPARTIDAS ─────────────────────────────────────────────────────
function launchScene(sceneIndex) {
    if (!sceneBank || sceneIndex >= 8) return;
    const scene = sceneBank.getScene(sceneIndex);
    if (scene.exists().get()) {
        scene.launch();
        host.showPopupNotification("Escena " + (sceneIndex + 1) + " lanzada");
    } else {
        host.showPopupNotification("Escena " + (sceneIndex + 1) + " no existe");
    }
}

function navigateVertical(dir) {
    if (dir > 0) cursorTrack.selectNext();
    else         cursorTrack.selectPrevious();
}

function navigateHorizontal(dir) {
    if (dir > 0) application.arrowKeyRight();
    else         application.arrowKeyLeft();
}

function handleEnterAction() {
    cursorTrack.arm().toggle();
    host.showPopupNotification(cursorTrack.arm().get() ? "Pista ARMADA" : "Pista DESARMADA");
}

function cycleMainView() {
    const views = ["ARRANGE", "MIX", "EDIT"];
    viewCycleIndex = (viewCycleIndex + 1) % views.length;
    application.setPanelLayout(views[viewCycleIndex]);
    host.showPopupNotification("Vista: " + views[viewCycleIndex]);
}

function cycleDevicePanel() {
    const actions = [
        function() { application.toggleDevices(); },
        function() { application.toggleMixer(); },
        function() { application.toggleNoteEditor(); },
        function() { application.toggleAutomationEditor(); }
    ];
    panelCycleIndex = (panelCycleIndex + 1) % actions.length;
    actions[panelCycleIndex]();
}

function cycleLeftPanel() {
    const actions = [
        function() { application.toggleInspector(); },
        function() { application.toggleDevices(); },
        function() { application.toggleBrowserVisibility(); },
        function() { application.toggleNoteEditor(); }
    ];
    lateralCycleIndex = (lateralCycleIndex + 1) % actions.length;
    actions[lateralCycleIndex]();
}

// ─── LEDS ──────────────────────────────────────────────────────────────────────
function updateAllLEDs() {
    if (activeBank === 8) {
        updateDrumPatternLEDs();
    } else if (activeBank === 4) {
        updateBank4LEDs();
    } else {
        for (let note of PAD_NOTES) midiOut.sendMidi(0x99, note, 0);
    }
    updateBankLEDs();
}

/**
 * LEDs del Banco 8 — Detail Pad (v14.0)
 *
 * Filas con brillo diferente por instrumento:
 *   Fila 1 (pads 1-4):  brillo 80  — voz 0 (instrumento principal)
 *   Fila 2 (pads 5-8):  brillo 55  — voz 1 (instrumento secundario)
 *   Fila 3 (pads 9-12): brillo 35  — voz 2 (instrumento terciario)
 *
 * Bank buttons:
 *   Pad 13 (◀): tenue (tap=celdas−, hold=compás−)
 *   Pad 14 (info): brillo proporcional al compás actual
 *   Pad 15 (▶): tenue (tap=celdas+, hold=compás+)
 */
function updateDrumPatternLEDs() {
    for (let i = 0; i < 4; i++)  midiOut.sendMidi(0x99, PAD_NOTES[i],     BANK8_ROW_BRIGHT[0]);
    for (let i = 4; i < 8; i++)  midiOut.sendMidi(0x99, PAD_NOTES[i],     BANK8_ROW_BRIGHT[1]);
    for (let i = 8; i < 12; i++) midiOut.sendMidi(0x99, PAD_NOTES[i],     BANK8_ROW_BRIGHT[2]);
    midiOut.sendMidi(0x99, BANK_PADS[0], 25);                              // pad 13: celdas -
    midiOut.sendMidi(0x99, BANK_PADS[1], Math.min(127, 15 + bank8Bar * 20)); // pad 14: compás indicator
    midiOut.sendMidi(0x99, BANK_PADS[2], 25);                              // pad 15: celdas +
    midiOut.sendMidi(0x99, SHIFT_PAD, 15);
}

function updateBank4LEDs() {
    if (shiftPressed) {
        for (let i = 0; i < 12; i++) midiOut.sendMidi(0x99, PAD_NOTES[i], 70);
    } else {
        midiOut.sendMidi(0x99, PAD_NOTES[0], noteRepeatActive ? 127 : 20);
        const nrBrightness = 30 + Math.round(nrDivIndex * (90 / (NR_DIV_NAMES.length - 1)));
        midiOut.sendMidi(0x99, PAD_NOTES[1], nrBrightness);
        const cellBright = drumPadOffset > 0 ? 80 : 35;
        midiOut.sendMidi(0x99, PAD_NOTES[2], cellBright);
        midiOut.sendMidi(0x99, PAD_NOTES[3], cellBright);
        midiOut.sendMidi(0x99, PAD_NOTES[4], 55);
        midiOut.sendMidi(0x99, PAD_NOTES[5], 40);
        midiOut.sendMidi(0x99, PAD_NOTES[6], 50);
        midiOut.sendMidi(0x99, PAD_NOTES[7], 40);
        midiOut.sendMidi(0x99, PAD_NOTES[8],  40);
        midiOut.sendMidi(0x99, PAD_NOTES[9],  40);
        midiOut.sendMidi(0x99, PAD_NOTES[10], 40);
        midiOut.sendMidi(0x99, PAD_NOTES[11], 40);
    }
}

function updateBankLEDs() {
    BANK_PADS.forEach(function(note, i) {
        const bank1to3 = i + 1;
        const bank4to6 = i + 4;
        if (shiftPressed) {
            midiOut.sendMidi(0x99, note, bank4to6 === activeBank ? 127 : 12);
        } else {
            midiOut.sendMidi(0x99, note,
                (bank1to3 === activeBank || activeBank === 7 || activeBank === 8) ? 127 : 12
            );
        }
    });
    midiOut.sendMidi(0x99, SHIFT_PAD, shiftPressed ? 127 : 0);
}

// ─── FLUSH / EXIT ──────────────────────────────────────────────────────────────
function flush() {
    updateBankLEDs();
}

function exit() {
    stopDrumEngine();
    if (padArp) padArp.isEnabled().set(false);
    for (let note = 36; note <= 51; note++) {
        midiOut.sendMidi(0x99, note, 0);
    }
    host.showPopupNotification("SMC Pad Pocket v14.0 desconectado");
}
