/* ==========================================================================
   幽廊 (THE CORRIDOR) — Reversible 4K Multi-Plane 2.5D Parallax & Jump-Scare
   - Deterministic pure function render(p) for reversible scroll & QA hooks
   - Live interactive jump-scare strike burst (strobe flash, shake, SVG warp,
     RGB chromatic split & optional Web Audio procedural screech/slam)
   - Strict <= 6 active 4K textures at every scroll progress p
   ========================================================================== */

(() => {
  'use strict';

  const params = new URLSearchParams(window.location.search);
  const IS_SCREENSHOT = params.get('screenshot') === '1';
  const PARAM_P = params.has('p') ? clamp01(parseFloat(params.get('p'))) : null;
  const PARAM_REDUCED = params.get('reducedMotion') === '1';
  const MEDIA_REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)');
  const MEDIA_COARSE = window.matchMedia('(pointer: coarse)');

  let safeFlashMode = false;

  const isReducedMotion = () =>
    PARAM_REDUCED || MEDIA_REDUCED.matches || safeFlashMode;

  if (IS_SCREENSHOT) {
    document.body.classList.add('screenshot-mode');
  }

  // DOM Elements
  const loader = document.getElementById('stage-loader');
  const loaderFill = document.getElementById('loader-fill');
  const header = document.getElementById('corner-header');
  const cameraRig = document.getElementById('camera-rig');
  const warpTurb = document.getElementById('warp-turb');
  const warpDisp = document.getElementById('warp-disp');

  const scene1 = document.getElementById('scene-1');
  const s1Scene = document.getElementById('s1-scene');
  const s1Title = document.getElementById('cover-title-wrap');
  const s1Mid = document.getElementById('s1-mid');
  const wipe12Wrap = document.getElementById('wipe-12-wrap');
  const s1Near = document.getElementById('s1-near');

  const scene2 = document.getElementById('scene-2');
  const s2Scene = document.getElementById('s2-scene');
  const s2Mid = document.getElementById('s2-mid');
  const s2Near = document.getElementById('s2-near');

  const wipe23Wrap = document.getElementById('wipe-23-wrap');
  const w23Pillar = document.getElementById('w23-pillar');

  const scene3 = document.getElementById('scene-3');
  const s3Scene = document.getElementById('s3-scene');
  const s3Mid = document.getElementById('s3-mid');
  const s3Near = document.getElementById('s3-near');
  const s3Vignette = document.getElementById('s3-focus-vignette');
  const scareRig = document.getElementById('scare-rig');
  const s3Scare = document.getElementById('s3-scare');
  const s3ScareCyan = document.getElementById('s3-scare-cyan');
  const s3ScareRed = document.getElementById('s3-scare-red');

  const wipe34Wrap = document.getElementById('wipe-34-wrap');
  const w34DoorLeft = document.getElementById('w34-door-left');
  const w34DoorRight = document.getElementById('w34-door-right');

  const scene4 = document.getElementById('scene-4');
  const s4Scene = document.getElementById('s4-scene');
  const s4Mid = document.getElementById('s4-mid');
  const s4Near = document.getElementById('s4-near');

  const wipe45Wrap = document.getElementById('wipe-45-wrap');
  const w45Lintel = document.getElementById('w45-lintel');

  const scene5 = document.getElementById('scene-5');
  const s5Scene = document.getElementById('s5-scene');
  const s5Mid = document.getElementById('s5-mid');
  const s5Near = document.getElementById('s5-near');

  const vfxColdFlicker = document.getElementById('vfx-cold-flicker');
  const vfxScareFlash = document.getElementById('vfx-scare-flash');
  const vfxScareScanlines = document.getElementById('vfx-scare-scanlines');

  const copyS2 = document.getElementById('copy-s2');
  const copyS3Pre = document.getElementById('copy-s3-pre');
  const copyS3Scare = document.getElementById('copy-s3-scare');
  const copyS4 = document.getElementById('copy-s4');
  const copyS5 = document.getElementById('copy-s5');

  const btnAudio = document.getElementById('btn-audio');
  const btnCoverAudio = document.getElementById('btn-cover-audio');
  const coverAudioDock = document.getElementById('cover-audio-dock');
  const btnArchive = document.getElementById('btn-archive');
  const btnFinaleArchive = document.getElementById('btn-finale-archive');
  const btnReplay = document.getElementById('btn-replay');
  const brandHome = document.getElementById('brand-home');
  const archiveDialog = document.getElementById('archive-dialog');
  const btnCloseDialog = document.getElementById('btn-close-dialog');
  const toggleSafeFlash = document.getElementById('toggle-safe-flash');
  const btnJumpScareEntry = document.getElementById('btn-jump-scare-entry');
  const btnRearmTop = document.getElementById('btn-rearm-top');

  // Math Utilities
  function clamp01(v) {
    if (!Number.isFinite(v)) return 0;
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function invLerp(a, b, v) {
    if (b === a) return 0;
    return clamp01((v - a) / (b - a));
  }

  function smoothstep(a, b, v) {
    const t = invLerp(a, b, v);
    return t * t * (3 - 2 * t);
  }

  function easeOutExpo(t) {
    return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
  }

  function easeOutQuart(t) {
    return 1 - Math.pow(1 - clamp01(t), 4);
  }

  // Deterministic pseudo-random wave from scroll p (for screenshot reproducibility)
  function detWave(p, freq, phase = 0) {
    return Math.sin(p * freq + phase);
  }

  // =========================================================================
  // Studio 3D Binaural Horror Voiceover & Spatial Corridor Soundscape Engine
  // - 7 preloaded 48kHz custom-voiced Chinese horror clips (explorer + ghost)
  // - 2.6s synthetic wet concrete hospital corridor ConvolverNode reverb
  // - 3D StereoPannerNode spatialization (left->right neck-brush whispers,
  //   left-ear broken window wind, right-ear iron chains, alternating steps)
  // - Scroll-velocity-synced wet terrazzo footsteps, spatial water drips,
  //   fluorescent buzz/crackle, accelerating lub-dub heartbeat, waterphone
  //   jump-scare shriek + 36Hz slam + 3850Hz shell-shock tinnitus ear-ringing,
  //   and heavy metallic steel double-door slam.
  // =========================================================================
  const sound = (() => {
    let ctx = null;
    let enabled = false;
    let masterGain = null;
    let dryBus = null;
    let reverbNode = null;
    let reverbGain = null;
    let droneGain = null;
    let humGain = null;
    let windGain = null;
    let noiseBuffer = null;

    // Preloaded 48kHz voiceover AudioBuffers
    const VO_FILES = {
      s1Enter: './assets/audio/vo-s1-enter.mp3',
      s2Corridor: './assets/audio/vo-s2-corridor.mp3',
      s3Pre: './assets/audio/vo-s3-pre.mp3',
      s3GhostLurk: './assets/audio/vo-s3-ghost-lurk.mp3',
      s3ScareShriek: './assets/audio/vo-s3-scare-shriek.mp3',
      s4Aftermath: './assets/audio/vo-s4-aftermath.mp3',
      s5Finale: './assets/audio/vo-s5-finale.mp3',
    };
    const voBuffers = new Map();
    let voLoadPromise = null;

    // Currently active voiceover playback handle (so sudden scare cuts prior calm dialogue)
    let activeVo = null;
    const playedCues = new Set();

    // Dynamic Foley timers & scroll-step accumulator
    let lastPForSteps = 0;
    let stepAccum = 0;
    let stepSide = -1;
    let lastStepMs = 0;
    let nextDripMs = 0;
    let nextHeartbeatMs = 0;
    let nextCrackleMs = 0;
    let nextChainMs = 0;

    function createCorridorImpulse(audioCtx, durationSec = 2.65) {
      const sr = audioCtx.sampleRate;
      const len = Math.floor(sr * durationSec);
      const ir = audioCtx.createBuffer(2, len, sr);

      // Early concrete tiled corridor slapback taps (seconds, L gain, R gain)
      const earlyTaps = [
        [0.017, 0.55, 0.32],
        [0.033, 0.28, 0.50],
        [0.056, 0.36, 0.26],
        [0.088, 0.22, 0.34],
        [0.128, 0.19, 0.17],
      ];

      for (let ch = 0; ch < 2; ch++) {
        const data = ir.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          // Exponential decay with mild high-frequency wall absorption
          const env = Math.pow(1 - i / len, 2.75) * Math.exp(-t * 1.45);
          const white = Math.random() * 2 - 1;
          lp = lp * 0.62 + white * 0.38;
          data[i] = lp * env * 0.42;
        }
        for (const [tapSec, gL, gR] of earlyTaps) {
          const idx = Math.floor(tapSec * sr);
          if (idx < len) data[idx] += (ch === 0 ? gL : gR) * 0.65;
        }
      }
      return ir;
    }

    function createNoiseBuffer(audioCtx, durationSec = 3.0) {
      const len = Math.floor(audioCtx.sampleRate * durationSec);
      const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const out = buf.getChannelData(0);
      // Pink-ish warm noise for wind, footsteps, impacts
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.950 * b2 + w * 0.048;
        out[i] = clamp((b0 + b1 + b2 + w * 0.18) * 1.6, -1, 1);
      }
      return buf;
    }

    function preloadVoices() {
      if (!ctx || voLoadPromise) return voLoadPromise;
      voLoadPromise = Promise.all(
        Object.entries(VO_FILES).map(async ([key, url]) => {
          try {
            const resp = await fetch(url);
            if (!resp.ok) return;
            const arr = await resp.arrayBuffer();
            const decoded = await ctx.decodeAudioData(arr);
            voBuffers.set(key, decoded);
          } catch {
            // Ignore decode errors in restricted/offline contexts
          }
        })
      );
      return voLoadPromise;
    }

    function init() {
      if (ctx) return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      ctx = new AudioCtx();

      // Master bus with cinema dynamics limiter so jump-scare hits hard without harsh clipping
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -10;
      compressor.knee.value = 12;
      compressor.ratio.value = 6;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.18;
      compressor.connect(ctx.destination);

      masterGain = ctx.createGain();
      masterGain.gain.value = 0;
      masterGain.connect(compressor);

      dryBus = ctx.createGain();
      dryBus.gain.value = 1.0;
      dryBus.connect(masterGain);

      // Wet tiled hospital corridor convolution reverb bus
      reverbNode = ctx.createConvolver();
      reverbNode.buffer = createCorridorImpulse(ctx, 2.65);
      const revHp = ctx.createBiquadFilter();
      revHp.type = 'highpass';
      revHp.frequency.value = 210;
      const revLp = ctx.createBiquadFilter();
      revLp.type = 'lowpass';
      revLp.frequency.value = 4200;
      reverbGain = ctx.createGain();
      reverbGain.gain.value = 0.85;
      reverbNode.connect(revHp);
      revHp.connect(revLp);
      revLp.connect(reverbGain);
      reverbGain.connect(masterGain);

      noiseBuffer = createNoiseBuffer(ctx, 3.0);

      // 1. Deep oppressive sub-bass corridor drone (41Hz + 43.8Hz eerie binaural beating)
      droneGain = ctx.createGain();
      droneGain.gain.value = 0.14;
      const droneLp = ctx.createBiquadFilter();
      droneLp.type = 'lowpass';
      droneLp.frequency.value = 145;
      droneGain.connect(droneLp);
      droneLp.connect(dryBus);

      [
        [41.0, 'sawtooth', 0.13, -0.35],
        [43.6, 'sawtooth', 0.13, 0.35],
        [82.4, 'triangle', 0.06, 0.0],
      ].forEach(([freq, type, vol, pan]) => {
        const osc = ctx.createOscillator();
        osc.type = type;
        osc.frequency.value = freq;
        const g = ctx.createGain();
        g.gain.value = vol;
        const pNode = ctx.createStereoPanner();
        pNode.pan.value = pan;
        osc.connect(g);
        g.connect(pNode);
        pNode.connect(droneGain);
        osc.start();
      });

      // 2. Cold fluorescent tube 120Hz/240Hz electrical hum
      humGain = ctx.createGain();
      humGain.gain.value = 0.022;
      const humBp = ctx.createBiquadFilter();
      humBp.type = 'bandpass';
      humBp.frequency.value = 240;
      humBp.Q.value = 7;
      const humOsc = ctx.createOscillator();
      humOsc.type = 'sawtooth';
      humOsc.frequency.value = 120;
      humOsc.connect(humBp);
      humBp.connect(humGain);
      humGain.connect(dryBus);
      humOsc.start();

      // 3. Scene 4 Left-Ear Cold Night Wind howling through barred window
      windGain = ctx.createGain();
      windGain.gain.value = 0.0001;
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = noiseBuffer;
      windSrc.loop = true;
      const windBp = ctx.createBiquadFilter();
      windBp.type = 'bandpass';
      windBp.frequency.value = 390;
      windBp.Q.value = 3.2;
      // Slow eerie wind pitch LFO
      const windLfo = ctx.createOscillator();
      windLfo.frequency.value = 0.18;
      const windLfoGain = ctx.createGain();
      windLfoGain.gain.value = 140;
      windLfo.connect(windLfoGain);
      windLfoGain.connect(windBp.frequency);
      windLfo.start();
      const windPan = ctx.createStereoPanner();
      windPan.pan.value = -0.72; // Matches billowing curtain on left!
      windSrc.connect(windBp);
      windBp.connect(windGain);
      windGain.connect(windPan);
      windPan.connect(dryBus);
      windPan.connect(reverbNode);
      windSrc.start();

      preloadVoices();
    }

    function stopActiveVo(fadeSec = 0.14) {
      if (!activeVo || !ctx) return;
      const { src, ghostSrc, gain } = activeVo;
      const now = ctx.currentTime;
      try {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
        src.stop(now + fadeSec + 0.03);
        if (ghostSrc) ghostSrc.stop(now + fadeSec + 0.03);
      } catch {
        // Already stopped
      }
      activeVo = null;
    }

    function playVo(key, {
      gain = 0.95,
      panStart = 0,
      panEnd = panStart,
      panSweepSec = 3.5,
      reverbSend = 0.36,
      ghostDouble = false,
      interrupt = true,
      fadePrevSec = 0.16,
      highPassHz = 95,
    } = {}) {
      if (!enabled || !ctx || !dryBus) return;
      const buf = voBuffers.get(key);
      if (!buf) {
        // If still decoding on first click, play immediately once ready
        if (voLoadPromise) {
          voLoadPromise.then(() => {
            if (enabled && voBuffers.has(key) && playedCues.has(key)) {
              playVo(key, { gain, panStart, panEnd, panSweepSec, reverbSend, ghostDouble, interrupt, fadePrevSec, highPassHz });
            }
          });
        }
        return;
      }

      if (interrupt) stopActiveVo(fadePrevSec);
      const now = ctx.currentTime;

      const src = ctx.createBufferSource();
      src.buffer = buf;

      // Subtle close-mic voice EQ clarity
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = highPassHz;

      const voGain = ctx.createGain();
      voGain.gain.setValueAtTime(0.001, now);
      voGain.gain.linearRampToValueAtTime(gain, now + 0.025);

      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(panStart, now);
      if (panEnd !== panStart) {
        panner.pan.linearRampToValueAtTime(panEnd, now + Math.min(buf.duration, panSweepSec));
      }

      const drySend = ctx.createGain();
      drySend.gain.value = 1.0;
      const wetSend = ctx.createGain();
      wetSend.gain.value = reverbSend;

      src.connect(hp);
      hp.connect(voGain);
      voGain.connect(panner);
      panner.connect(drySend);
      drySend.connect(dryBus);
      panner.connect(wetSend);
      wetSend.connect(reverbNode);

      // Optional spectral eerie detuned whisper ghost double (opposite ear / slightly delayed!)
      let ghostSrc = null;
      if (ghostDouble) {
        ghostSrc = ctx.createBufferSource();
        ghostSrc.buffer = buf;
        ghostSrc.playbackRate.value = 0.945; // Eerie lowered spectral twin
        const gBp = ctx.createBiquadFilter();
        gBp.type = 'bandpass';
        gBp.frequency.value = 1650;
        gBp.Q.value = 1.1;
        const gGain = ctx.createGain();
        gGain.gain.value = gain * 0.34;
        const gPan = ctx.createStereoPanner();
        gPan.pan.setValueAtTime(-panStart * 0.75, now);
        if (panEnd !== panStart) {
          gPan.pan.linearRampToValueAtTime(-panEnd * 0.75, now + Math.min(buf.duration, panSweepSec));
        }
        ghostSrc.connect(gBp);
        gBp.connect(gGain);
        gGain.connect(gPan);
        gPan.connect(reverbNode);
        ghostSrc.start(now + 0.065);
      }

      src.start(now);
      const handle = { key, src, ghostSrc, gain: voGain };
      activeVo = handle;
      src.onended = () => {
        if (activeVo === handle) activeVo = null;
      };
    }

    // Wet terrazzo footstep Foley synced live to user scroll!
    function triggerFootstep(intensity = 1.0) {
      if (!enabled || !ctx || !noiseBuffer) return;
      const now = ctx.currentTime;
      stepSide *= -1;
      const pan = stepSide * 0.16;

      // 1. Hollow heel thud on wet concrete
      const thudOsc = ctx.createOscillator();
      const thudGain = ctx.createGain();
      thudOsc.type = 'triangle';
      thudOsc.frequency.setValueAtTime(128 + Math.random() * 24, now);
      thudOsc.frequency.exponentialRampToValueAtTime(42, now + 0.085);
      thudGain.gain.setValueAtTime(0.14 * intensity, now);
      thudGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.095);

      const panner = ctx.createStereoPanner();
      panner.pan.value = pan;
      thudOsc.connect(thudGain);
      thudGain.connect(panner);

      // 2. Damp terrazzo water squelch / shoe grit
      const grit = ctx.createBufferSource();
      grit.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1950 + Math.random() * 900;
      bp.Q.value = 2.6;
      const gg = ctx.createGain();
      gg.gain.setValueAtTime(0.001, now);
      gg.gain.linearRampToValueAtTime(0.085 * intensity, now + 0.015);
      gg.gain.exponentialRampToValueAtTime(0.0008, now + 0.11);
      grit.connect(bp);
      bp.connect(gg);
      gg.connect(panner);

      const wet = ctx.createGain();
      wet.gain.value = 0.52;
      panner.connect(dryBus);
      panner.connect(wet);
      wet.connect(reverbNode);

      thudOsc.start(now);
      thudOsc.stop(now + 0.12);
      grit.start(now, Math.random() * 1.8, 0.13);
    }

    // Distant spatial water droplet plinking in dark side wards
    function triggerWaterDrip() {
      if (!enabled || !ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const baseF = 880 + Math.random() * 520;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseF, now);
      osc.frequency.exponentialRampToValueAtTime(baseF * 2.15, now + 0.042);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.055 + Math.random() * 0.035, now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.055);
      const panner = ctx.createStereoPanner();
      panner.pan.value = (Math.random() * 1.7) - 0.85;
      const wet = ctx.createGain();
      wet.gain.value = 0.9;
      osc.connect(g);
      g.connect(panner);
      panner.connect(dryBus);
      panner.connect(wet);
      wet.connect(reverbNode);
      osc.start(now);
      osc.stop(now + 0.065);
    }

    // Fluorescent electrical tube buzz crackle impulse
    function triggerFluorescentCrackle() {
      if (!enabled || !ctx || !noiseBuffer) return;
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 3400 + Math.random() * 1400;
      bp.Q.value = 4.5;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.06, now);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.045);
      src.connect(bp);
      bp.connect(g);
      g.connect(dryBus);
      g.connect(reverbNode);
      src.start(now, Math.random() * 2.0, 0.06);
    }

    // Two-part physiological chest heartbeat ("lub-dub") accelerating near the door slit
    function triggerHeartbeat(strength = 0.5) {
      if (!enabled || !ctx) return;
      const now = ctx.currentTime;
      const beat = (delay, startHz, endHz, vol) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(startHz, now + delay);
        osc.frequency.exponentialRampToValueAtTime(endHz, now + delay + 0.14);
        g.gain.setValueAtTime(0.001, now + delay);
        g.gain.linearRampToValueAtTime(vol * strength, now + delay + 0.018);
        g.gain.exponentialRampToValueAtTime(0.0008, now + delay + 0.18);
        osc.connect(g);
        g.connect(dryBus);
        osc.start(now + delay);
        osc.stop(now + delay + 0.2);
      };
      beat(0, 66, 30, 0.44);
      beat(0.175, 54, 27, 0.30);
    }

    // Scene 5 right-ear rusty iron chain clink
    function triggerChainClink() {
      if (!enabled || !ctx) return;
      const now = ctx.currentTime;
      const panner = ctx.createStereoPanner();
      panner.pan.value = 0.68; // Matches iron exit gate on the right!
      const wet = ctx.createGain();
      wet.gain.value = 0.65;
      panner.connect(dryBus);
      panner.connect(wet);
      wet.connect(reverbNode);

      [1480, 2190, 3140].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = f + Math.random() * 140;
        const d = idx * 0.028;
        g.gain.setValueAtTime(0.0008, now + d);
        g.gain.linearRampToValueAtTime(0.028, now + d + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0004, now + d + 0.16);
        osc.connect(g);
        g.connect(panner);
        osc.start(now + d);
        osc.stop(now + d + 0.18);
      });
    }

    function updateUiLabels() {
      const label = enabled ? '沉浸配音已开' : '开启沉浸配音';
      btnAudio.setAttribute('aria-pressed', String(enabled));
      btnAudio.textContent = label;
      if (btnCoverAudio) {
        btnCoverAudio.setAttribute('aria-pressed', String(enabled));
        btnCoverAudio.textContent = enabled ? '沉浸配音已开启 · 向下滚动进入幽廊' : '佩戴耳机 · 开启沉浸配音';
      }
    }

    function triggerSceneCueForP(p) {
      if (!enabled) return;
      if (p < 0.135 && !playedCues.has('s1Enter')) {
        playedCues.add('s1Enter');
        playVo('s1Enter', { gain: 0.92, panStart: 0.0, reverbSend: 0.38 });
      } else if (p >= 0.225 && p < 0.360 && !playedCues.has('s2Corridor')) {
        playedCues.add('s2Corridor');
        playVo('s2Corridor', { gain: 0.94, panStart: -0.08, panEnd: 0.06, panSweepSec: 5.0, reverbSend: 0.44 });
      } else if (p >= 0.440 && p < 0.498 && !playedCues.has('s3Pre')) {
        playedCues.add('s3Pre');
        playVo('s3Pre', { gain: 0.96, panStart: -0.05, reverbSend: 0.36 });
      } else if (p >= 0.502 && p < 0.543 && !playedCues.has('s3GhostLurk')) {
        playedCues.add('s3GhostLurk');
        // Spine-chilling close-mic binaural neck-brush whisper sweeping LEFT -> RIGHT ear!
        playVo('s3GhostLurk', {
          gain: 1.05,
          panStart: -0.84,
          panEnd: 0.84,
          panSweepSec: 3.6,
          reverbSend: 0.56,
          ghostDouble: true,
          fadePrevSec: 0.25,
          highPassHz: 140,
        });
      } else if (p >= 0.742 && p < 0.835 && !playedCues.has('s4Aftermath')) {
        playedCues.add('s4Aftermath');
        playVo('s4Aftermath', { gain: 0.96, panStart: 0.0, reverbSend: 0.38 });
      } else if (p >= 0.908 && !playedCues.has('s5Finale')) {
        playedCues.add('s5Finale');
        // Final ice-cold ASMR whisper right next to your RIGHT ear behind you!
        playVo('s5Finale', {
          gain: 1.02,
          panStart: 0.76,
          panEnd: 0.88,
          panSweepSec: 4.0,
          reverbSend: 0.48,
          ghostDouble: true,
          highPassHz: 140,
        });
      }
    }

    function setEnabled(next) {
      enabled = next;
      if (enabled) {
        init();
        if (ctx && ctx.state === 'suspended') ctx.resume();
        if (masterGain && ctx) {
          masterGain.gain.setTargetAtTime(0.86, ctx.currentTime, 0.18);
        }
        lastPForSteps = currentP;
        const nowMs = performance.now();
        nextDripMs = nowMs + 1400;
        nextCrackleMs = nowMs + 900;
        nextHeartbeatMs = nowMs + 250;
        nextChainMs = nowMs + 1200;
        // Immediately speak the current scene's opening cue once audio buffer is ready
        triggerSceneCueForP(currentP);
      } else {
        stopActiveVo(0.12);
        if (masterGain && ctx) {
          masterGain.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
        }
      }
      updateUiLabels();
    }

    function resetCues() {
      playedCues.clear();
      stopActiveVo(0.1);
      lastPForSteps = currentP;
    }

    function updateSceneAudio(p, nowMs) {
      if (!enabled || !ctx || !droneGain || !humGain || !windGain) return;

      // Dynamic tension curve across scenes
      const corridorTension = smoothstep(0.15, 0.54, p) * (1 - smoothstep(0.68, 0.74, p));
      const inAftermath = smoothstep(0.72, 0.76, p) * (1 - smoothstep(0.84, 0.89, p));
      const inCorridorFluorescent = (1 - smoothstep(0.38, 0.45, p));

      droneGain.gain.setTargetAtTime(0.11 + corridorTension * 0.25, ctx.currentTime, 0.08);
      humGain.gain.setTargetAtTime(0.026 * inCorridorFluorescent + corridorTension * 0.015, ctx.currentTime, 0.08);
      windGain.gain.setTargetAtTime(0.0001 + inAftermath * 0.13, ctx.currentTime, 0.22);

      // Voiceover narrative & whisper cues
      triggerSceneCueForP(p);

      // Scroll-velocity-synced wet terrazzo footsteps (walking corridors S1, S2, S3A, S4, S5)
      const dp = Math.abs(p - lastPForSteps);
      lastPForSteps = p;
      const inWalkZone = p < 0.542 || p > 0.745;
      if (inWalkZone && dp > 0.0002 && dp < 0.08) {
        stepAccum += dp;
        if (stepAccum >= 0.022 && nowMs - lastStepMs > 260) {
          stepAccum = 0;
          lastStepMs = nowMs;
          triggerFootstep(clamp(0.75 + dp * 14, 0.75, 1.25));
        }
      } else if (dp >= 0.08) {
        stepAccum = 0;
      }

      // Spatial water drips in damp corridors (S1, S2, S3A, S5)
      if ((p < 0.53 || p > 0.89) && nowMs >= nextDripMs) {
        triggerWaterDrip();
        nextDripMs = nowMs + 2200 + Math.random() * 3400;
      }

      // Fluorescent electrical crackles in Scenes 1-2
      if (p < 0.39 && nowMs >= nextCrackleMs) {
        triggerFluorescentCrackle();
        nextCrackleMs = nowMs + 1400 + Math.random() * 3200;
      }

      // Accelerating physiological heartbeat ("lub-dub") as viewer closes in on dark door slit!
      if (p >= 0.435 && p < 0.545 && nowMs >= nextHeartbeatMs) {
        const fear = invLerp(0.435, 0.545, p);
        triggerHeartbeat(lerp(0.42, 1.0, fear));
        const intervalMs = lerp(940, 460, fear); // 64 BPM -> 130 BPM!
        nextHeartbeatMs = nowMs + intervalMs;
      }

      // Distant right-ear iron chain clink in Finale
      if (p >= 0.90 && nowMs >= nextChainMs) {
        triggerChainClink();
        nextChainMs = nowMs + 3200 + Math.random() * 4200;
      }
    }

    function triggerJumpScare() {
      if (!enabled || !ctx || !masterGain || isReducedMotion()) return;
      const now = ctx.currentTime;

      // 0. Instant ghost shriek voiceover cutting straight through silence!
      playedCues.add('s3ScareShriek');
      playVo('s3ScareShriek', {
        gain: 1.22,
        panStart: 0.0,
        reverbSend: 0.46,
        ghostDouble: true,
        interrupt: true,
        fadePrevSec: 0.02,
        highPassHz: 110,
      });

      // 1. Massive 36Hz Sub-Bass Chest Slam
      const subOsc = ctx.createOscillator();
      const subGain = ctx.createGain();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(108, now);
      subOsc.frequency.exponentialRampToValueAtTime(26, now + 0.58);
      subGain.gain.setValueAtTime(1.05, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
      subOsc.connect(subGain);
      subGain.connect(dryBus);
      subOsc.start(now);
      subOsc.stop(now + 1.0);

      // 2. Bowed Metal Waterphone Horror Shriek (FM inharmonic dissonant cluster)
      [742, 1188, 1763, 2410].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const mod = ctx.createOscillator();
        const modGain = ctx.createGain();
        const g = ctx.createGain();
        const bp = ctx.createBiquadFilter();
        const panner = ctx.createStereoPanner();

        osc.type = i % 2 === 0 ? 'sawtooth' : 'square';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * (i % 2 === 0 ? 1.24 : 0.84), now + 0.72);

        mod.frequency.value = 28 + i * 11;
        modGain.gain.value = 65;
        mod.connect(modGain);
        modGain.connect(osc.frequency);

        bp.type = 'bandpass';
        bp.frequency.value = freq * 1.08;
        bp.Q.value = 2.8;
        panner.pan.value = (i % 2 === 0 ? -0.55 : 0.55);

        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.22, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

        osc.connect(bp);
        bp.connect(g);
        g.connect(panner);
        panner.connect(dryBus);
        panner.connect(reverbNode);

        mod.start(now);
        osc.start(now);
        mod.stop(now + 0.88);
        osc.stop(now + 0.88);
      });

      // 3. Sharp Metallic Impact Burst into corridor reverb
      if (noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 780;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.56, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
        src.connect(hp);
        hp.connect(ng);
        ng.connect(dryBus);
        ng.connect(reverbNode);
        src.start(now, 0, 0.56);
      }

      // 4. Shell-Shock Post-Scare Ear-Ringing Tinnitus (3850Hz decaying softly across 3.8s!)
      const ringOsc = ctx.createOscillator();
      const ringGain = ctx.createGain();
      ringOsc.type = 'sine';
      ringOsc.frequency.value = 3850;
      ringGain.gain.setValueAtTime(0.0001, now + 0.18);
      ringGain.gain.linearRampToValueAtTime(0.052, now + 0.42);
      ringGain.gain.exponentialRampToValueAtTime(0.0003, now + 4.1);
      ringOsc.connect(ringGain);
      ringGain.connect(dryBus);
      ringOsc.start(now + 0.18);
      ringOsc.stop(now + 4.2);
    }

    function triggerDoorSlam() {
      if (!enabled || !ctx || !masterGain || isReducedMotion()) return;
      const now = ctx.currentTime;

      // 1. Heavy structural bass impact
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(112, now);
      osc.frequency.exponentialRampToValueAtTime(26, now + 0.34);
      g.gain.setValueAtTime(0.82, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.connect(g);
      g.connect(dryBus);
      g.connect(reverbNode);
      osc.start(now);
      osc.stop(now + 0.45);

      // 2. Heavy rusted steel clang harmonics echoing down corridor
      [158, 311, 524, 890].forEach((freq) => {
        const mOsc = ctx.createOscillator();
        const mg = ctx.createGain();
        mOsc.type = 'square';
        mOsc.frequency.value = freq;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = freq;
        bp.Q.value = 5.5;
        mg.gain.setValueAtTime(0.12, now);
        mg.gain.exponentialRampToValueAtTime(0.0006, now + 0.48);
        mOsc.connect(bp);
        bp.connect(mg);
        mg.connect(reverbNode);
        mOsc.start(now);
        mOsc.stop(now + 0.52);
      });

      if (noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 1400;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.42, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        src.connect(lp);
        lp.connect(ng);
        ng.connect(dryBus);
        ng.connect(reverbNode);
        src.start(now, 0.4, 0.3);
      }
    }

    return {
      toggle: () => setEnabled(!enabled),
      updateSceneAudio,
      triggerJumpScare,
      triggerDoorSlam,
      resetCues,
    };
  })();

  // =========================================================================
  // Visibility & GPU Layer Hygiene Helpers
  // IMPORTANT: Child images use 'inherit' (never explicit 'visible') so that
  // hiding a parent .scene-group ALWAYS hides all descendants in CSS, even
  // during fast backward scrolling or jump-to-top resets.
  // =========================================================================
  function setLayerVisible(el, visible) {
    if (visible) {
      if (el.style.visibility !== 'visible') {
        el.style.visibility = 'visible';
      }
    } else {
      if (el.style.visibility !== 'hidden') {
        el.style.visibility = 'hidden';
        el.style.willChange = 'auto';
        el.style.filter = 'none';
        el.style.clipPath = 'none';
      }
    }
  }

  function setImgVisible(img, visible) {
    if (visible) {
      if (img.style.visibility !== 'inherit' && img.style.visibility !== '') {
        img.style.visibility = 'inherit';
      }
    } else {
      if (img.style.visibility !== 'hidden') {
        img.style.visibility = 'hidden';
        img.style.willChange = 'auto';
        img.style.filter = 'none';
      }
    }
  }

  function setCopyBeat(el, opacity, yOffsetPx = 0) {
    const active = opacity > 0.01;
    el.classList.toggle('is-active', active);
    el.setAttribute('aria-hidden', String(!active));
    if (!active) {
      el.style.opacity = '0';
      return;
    }
    el.style.opacity = opacity.toFixed(3);
    if (el === copyS3Scare) {
      el.style.transform = `translate3d(-50%, ${yOffsetPx.toFixed(1)}px, 0)`;
    } else {
      el.style.transform = `translate3d(0, ${yOffsetPx.toFixed(1)}px, 0)`;
    }
  }

  // =========================================================================
  // Pointer Parallax & Live Jump-Scare Strike State
  // =========================================================================
  let ptrTargetX = 0;
  let ptrTargetY = 0;
  let ptrX = 0;
  let ptrY = 0;

  let currentP = PARAM_P ?? 0;
  let targetP = currentP;
  let prevRenderedP = currentP;

  // Live adrenaline burst state (triggered on interactive upward cross of 0.545)
  let scareArmed = true;
  let scareBurstStart = -1;
  const SCARE_BURST_MS = 820;
  let doorSlamArmed = true;

  function readScrollP() {
    if (PARAM_P !== null && IS_SCREENSHOT) return PARAM_P;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    return clamp01(window.scrollY / maxScroll);
  }

  function scrollToP(p, smooth = true) {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const y = Math.round(clamp01(p) * maxScroll);
    window.scrollTo({
      top: y,
      behavior: smooth && !isReducedMotion() ? 'smooth' : 'auto',
    });
  }

  // =========================================================================
  // Core Pure Reversible Multi-Plane Render Pipeline
  //
  // Timeline Map (p in 0..1):
  //   Scene 1 (Cover)       : 0.000 .. 0.145
  //   T1 (Doorway Zoom)     : 0.145 .. 0.215
  //   Scene 2 (Cold Hall)   : 0.215 .. 0.370
  //   T2 (Pillar Wipe R->L) : 0.370 .. 0.435
  //   Scene 3A (Center Lock): 0.435 .. 0.545
  //   Scene 3B (JUMP-SCARE) : 0.545 .. 0.675
  //   T3 (Slamming Doors)   : 0.675 .. 0.745  (closed peak 0.708..0.715)
  //   Scene 4 (Aftermath)   : 0.745 .. 0.840
  //   T4 (Lintel Wipe T->B) : 0.840 .. 0.900
  //   Scene 5 (Finale)      : 0.900 .. 1.000
  // =========================================================================
  function renderStage(p, nowMs = performance.now()) {
    const reduced = isReducedMotion();
    const allowPtr = !IS_SCREENSHOT && !reduced && !MEDIA_COARSE.matches;
    const px = allowPtr ? ptrX : 0;
    const py = allowPtr ? ptrY : 0;

    // -----------------------------------------------------------------------
    // 0. Bar-free Corner Header (strictly hidden & inert at p = 0)
    //    Cover audio dock shows only at arrival (p <= 0.032) then yields to header
    // -----------------------------------------------------------------------
    const showHeader = p > 0.032;
    if (showHeader) {
      header.classList.add('is-visible');
      header.removeAttribute('inert');
      header.setAttribute('aria-hidden', 'false');
    } else {
      header.classList.remove('is-visible');
      header.setAttribute('inert', '');
      header.setAttribute('aria-hidden', 'true');
    }
    if (coverAudioDock) {
      coverAudioDock.classList.toggle('is-hidden', showHeader);
      coverAudioDock.setAttribute('aria-hidden', String(showHeader));
    }

    // -----------------------------------------------------------------------
    // 1. SCENE 1: Opening Cover (p: 0.000 .. 0.182; s1-near clears offscreen by 0.215)
    // -----------------------------------------------------------------------
    const s1BaseActive = p < 0.182;
    const s1NearActive = p < 0.215;
    setLayerVisible(scene1, s1BaseActive);
    setLayerVisible(wipe12Wrap, s1NearActive);
    if (s1BaseActive || s1NearActive) {
      const s1Local = invLerp(0.0, 0.145, p);
      const t1 = invLerp(0.145, 0.215, p);
      const t1In = invLerp(0.145, 0.182, p);

      if (s1BaseActive) {
        // z-scene: slow oppressive push down corridor, accelerating straight into dark center doorway
        const bgScale = lerp(1.02, 1.13, s1Local) + Math.pow(t1In, 1.55) * 1.15;
        const bgTx = -px * 0.8;
        const bgTy = -py * 0.55;
        s1Scene.style.transform = `translate3d(${bgTx.toFixed(2)}%, ${bgTy.toFixed(2)}%, 0) scale(${bgScale.toFixed(4)})`;
        const s1Dim = t1In > 0.02 ? lerp(1, 0.04, Math.pow(t1In, 1.2)) : 1;
        s1Scene.style.filter = s1Dim < 0.995 ? `brightness(${s1Dim.toFixed(3)})` : 'none';

        // Monumental Z-sandwiched Cover Title (drifts & fades out as scroll begins)
        const titleOut = smoothstep(0.02, 0.142, p);
        const titleScale = lerp(1.0, 1.16, titleOut);
        const titleTy = lerp(0, -4.5, titleOut) - py * 0.9;
        const titleTx = -px * 1.1;
        s1Title.style.opacity = (1 - titleOut).toFixed(3);
        s1Title.style.transform = `translate3d(${titleTx.toFixed(2)}%, ${titleTy.toFixed(2)}%, 0) scale(${titleScale.toFixed(4)})`;

        // z-mid (abandoned wheelchair, anchored bottom-right: sweeps past right-bottom edge)
        const midTx = lerp(-1.5, 4.5, s1Local) + Math.pow(t1In, 1.3) * 34 + px * 1.6;
        const midTy = lerp(-1.0, 4.5, s1Local) + Math.pow(t1In, 1.3) * 28 + py * 1.2;
        const midScale = lerp(1.06, 1.14, s1Local) + t1In * 0.36;
        s1Mid.style.transform = `translate3d(${midTx.toFixed(2)}%, ${midTy.toFixed(2)}%, 0) scale(${midScale.toFixed(4)})`;
        s1Mid.style.filter = s1Dim < 0.995 ? `brightness(${s1Dim.toFixed(3)})` : 'none';
      }

      if (s1NearActive) {
        // z-near (rusted steel doorway aperture zooms right past the camera lens)
        const nearScale = lerp(1.27, 1.40, s1Local) + Math.pow(t1, 1.35) * 2.55;
        const nearTx = px * 2.5;
        const nearTy = py * 1.6;
        s1Near.style.transform = `translate3d(${nearTx.toFixed(2)}%, ${nearTy.toFixed(2)}%, 0) scale(${nearScale.toFixed(4)})`;

        if (!reduced && t1 > 0.18) {
          const blurPx = (t1 - 0.18) * 6.5;
          const nearDim = t1 > 0.35 ? lerp(1, 0.25, invLerp(0.35, 0.95, t1)) : 1;
          s1Near.style.filter = `blur(${blurPx.toFixed(1)}px) brightness(${nearDim.toFixed(2)})`;
        } else {
          s1Near.style.filter = 'none';
        }
      }
    }

    // -----------------------------------------------------------------------
    // 2. SCENE 2: Slow Oppressive Approach (active 0.182 .. 0.435)
    //    Emerges cleanly out of the pitch-black doorway threshold (zero box clip / zero flash!)
    // -----------------------------------------------------------------------
    const s2Active = p >= 0.182 && p < 0.435;
    setLayerVisible(scene2, s2Active);
    if (s2Active) {
      const t1Out = invLerp(0.182, 0.215, p);
      const s2Local = invLerp(0.215, 0.370, p);
      const t2 = invLerp(0.370, 0.435, p);

      scene2.style.clipPath = 'none';
      const s2Reveal = t1Out < 0.995 ? lerp(0.05, 1, easeOutQuart(t1Out)) : 1;
      scene2.style.filter = s2Reveal < 0.995 ? `brightness(${s2Reveal.toFixed(3)})` : 'none';

      // Cull s2-mid & s2-near right behind T2 pillar's opaque spine (keeps <= 6 textures, zero pop!)
      const s2FgVisible = p < 0.384;
      setImgVisible(s2Mid, s2FgVisible);
      setImgVisible(s2Near, s2FgVisible);

      // z-scene: emerges forward out of doorway shadow then creeps down the hall
      const bgScale = lerp(0.96, 1.03, easeOutQuart(t1Out)) + lerp(0, 0.12, s2Local) + t2 * 0.04;
      const bgTx = -px * 0.75;
      const bgTy = -py * 0.5;
      s2Scene.style.transform = `translate3d(${bgTx.toFixed(2)}%, ${bgTy.toFixed(2)}%, 0) scale(${bgScale.toFixed(4)})`;

      if (s2FgVisible) {
        // z-mid (trolley + IV pole, tucked neatly into bottom-right corner so casters ground cleanly)
        const midTx = lerp(9.0, 14.5, s2Local) + px * 1.5;
        const midTy = lerp(7.5, 11.5, s2Local) + py * 1.1;
        const midScale = lerp(1.04, 1.18, s2Local);
        s2Mid.style.transform = `translate3d(${midTx.toFixed(2)}%, ${midTy.toFixed(2)}%, 0) scale(${midScale.toFixed(4)})`;

        // z-near (hanging torn privacy curtain anchored right & top; tuck outward right to bleed cleanly)
        const nearTx = lerp(6.0, 14.0, s2Local) + px * 2.6;
        const nearTy = lerp(-1.5, -5.0, s2Local) + py * 1.5;
        const nearScale = lerp(1.06, 1.24, s2Local);
        s2Near.style.transform = `translate3d(${nearTx.toFixed(2)}%, ${nearTy.toFixed(2)}%, 0) scale(${nearScale.toFixed(4)})`;
      }
    } else {
      setImgVisible(s2Mid, false);
      setImgVisible(s2Near, false);
    }

    // -----------------------------------------------------------------------
    // 3. TRANSITION 2->3 WIPE: Solid Vertical Corridor Pillar (0.370 .. 0.435)
    //    Solid X band measured by inspect-alpha: 43.85%..56.15% (center 50%).
    //    Scaled scaleX(1.65) -> solid width ~20.3% spanning full height.
    // -----------------------------------------------------------------------
    const t2Active = p >= 0.370 && p < 0.435;
    setLayerVisible(wipe23Wrap, t2Active);
    let t2SeamPct = 100;
    if (t2Active) {
      const t2 = invLerp(0.370, 0.435, p);
      // Sweep cleanly from completely offscreen right (+62%) to offscreen left (-62%)
      const pillarTx = lerp(62, -62, t2);
      w23Pillar.style.transform = `translate3d(${pillarTx.toFixed(2)}%, 0, 0) scaleX(1.65)`;
      // Lock incoming Scene 3 left clip-edge strictly at the center spine of the solid pillar
      t2SeamPct = clamp(50 + pillarTx, 0, 100);
    }

    // -----------------------------------------------------------------------
    // 4. SCENE 3: Center Lock + HIGH-ENERGY JUMP-SCARE (active 0.370 .. 0.712)
    //    Swaps out strictly behind closed opaque steel doors at p = 0.712!
    // -----------------------------------------------------------------------
    const s3Active = p >= 0.370 && p < 0.712;
    setLayerVisible(scene3, s3Active);

    let stageShakeX = 0;
    let stageShakeY = 0;
    let stageShakeRot = 0;
    let flashOpacity = 0;
    let scanlineOpacity = 0;
    let warpScale = 0;
    let coldFlickerOp = 0;

    if (s3Active) {
      // Strictly clip incoming Scene 3 behind w23-pillar's solid spine during T2
      if (p < 0.435) {
        scene3.style.clipPath = `inset(0 0 0 ${t2SeamPct.toFixed(2)}%)`;
      } else {
        scene3.style.clipPath = 'none';
      }

      // Keep <= 6 textures during T2: reveal s3-near right behind pillar's solid spine as s2 fg culls
      const s3NearVisible = p >= 0.384;
      setImgVisible(s3Near, s3NearVisible);

      // Tension progress (slow oppressive approach toward dark doorway slit 0.435..0.545)
      const preT = invLerp(0.435, 0.545, p);
      // Jump-scare progress (explosive surge starting at 0.545!)
      const scareActive = p >= 0.545;
      const scareLungeT = invLerp(0.545, 0.578, p);
      const scareLoomT = invLerp(0.578, 0.675, p);

      // Check interactive upward trigger crossing p = 0.545
      if (!IS_SCREENSHOT && !reduced) {
        if (p < 0.51) {
          scareArmed = true;
        }
        if (scareArmed && prevRenderedP < 0.545 && p >= 0.545) {
          scareArmed = false;
          scareBurstStart = nowMs;
          sound.triggerJumpScare();
        }
      }

      // Compute live adrenaline burst envelope [0..1]
      let burstEnv = 0;
      let burstElapsed = 0;
      if (!IS_SCREENSHOT && !reduced && scareBurstStart > 0) {
        burstElapsed = nowMs - scareBurstStart;
        if (burstElapsed >= 0 && burstElapsed < SCARE_BURST_MS) {
          burstEnv = 1 - burstElapsed / SCARE_BURST_MS;
        } else if (burstElapsed >= SCARE_BURST_MS) {
          scareBurstStart = -1;
        }
      }

      // z-scene: creeps straight toward the center doorway void (origin 54% 46%)
      const bgScale = lerp(1.03, 1.24, preT) + (scareActive ? easeOutExpo(scareLungeT) * 0.14 : 0);
      const bgTx = lerp(0, -1.6, preT) - px * 0.6;
      const bgTy = lerp(0, 1.2, preT) - py * 0.4;
      s3Scene.style.transform = `translate3d(${bgTx.toFixed(2)}%, ${bgTy.toFixed(2)}%, 0) scale(${bgScale.toFixed(4)})`;

      // z-mid (stool & enamel tray, lower-left corner, bleeds outward left/bottom)
      const midTx = lerp(-1.5, -14.0, preT) - (scareActive ? scareLungeT * 14 : 0) + px * 1.4;
      const midTy = lerp(2.0, 12.0, preT) + (scareActive ? scareLungeT * 10 : 0) + py * 1.0;
      const midScale = lerp(1.02, 1.18, preT);
      s3Mid.style.transform = `translate3d(${Math.min(0, midTx).toFixed(2)}%, ${Math.max(0, midTy).toFixed(2)}%, 0) scale(${midScale.toFixed(4)})`;

      // z-near (tight tiled corridor walls + tattered gauze framing outer left/right edges)
      if (s3NearVisible) {
        const nearScale = lerp(1.02, 1.22, preT) + (scareActive ? scareLungeT * 0.22 : 0);
        const nearTx = px * 2.4;
        const nearTy = py * 1.4;
        s3Near.style.transform = `translate3d(${nearTx.toFixed(2)}%, ${nearTy.toFixed(2)}%, 0) scale(${nearScale.toFixed(4)})`;
      }

      // Center-focus constricting vignette (pulls viewer eyes straight into the doorway gap)
      const vigOp = smoothstep(0.435, 0.540, p) * 0.92;
      s3Vignette.style.opacity = vigOp.toFixed(3);

      // -------------------------------------------------------------------
      // HIDDEN EERIE FACE LAYER (z-scare)
      // Phase A (0.460..0.545): Faint pale apparition lurking deep inside dark doorway void
      // Phase B (0.545..0.675): INSTANT EXPLOSIVE LUNGE to extreme foreground!
      // -------------------------------------------------------------------
      const faceVisible = p >= 0.460 && p < 0.712;
      setImgVisible(s3Scare, faceVisible);

      if (faceVisible) {
        if (!scareActive) {
          // Lurking inside the dark vertical doorway slit (x ~ 54.5%, y ~ 44%)
          const lurkT = invLerp(0.460, 0.545, p);
          const lurkScale = lerp(0.11, 0.19, lurkT);
          const lurkOp = lerp(0.0, 0.36, Math.pow(lurkT, 1.15));
          s3Scare.style.opacity = lurkOp.toFixed(3);
          s3Scare.style.transform = `translate3d(4.4%, -5.2%, 0) scale(${lurkScale.toFixed(4)})`;
          s3Scare.style.filter = 'brightness(0.42) contrast(1.45)';
          s3ScareCyan.style.opacity = '0';
          s3ScareRed.style.opacity = '0';
          setImgVisible(s3ScareCyan, false);
          setImgVisible(s3ScareRed, false);
        } else {
          // HIGH-ENERGY JUMP-SCARE EXPLOSION!
          const lungeEase = easeOutExpo(scareLungeT);
          const extraBurstZoom = burstEnv > 0 ? Math.sin(burstEnv * Math.PI) * 0.12 : 0;
          const faceScale = lerp(0.17, 1.18, lungeEase) + scareLoomT * 0.28 + extraBurstZoom;
          const faceTx = lerp(4.4, 0, lungeEase) + px * 2.2;
          const faceTy = lerp(-5.2, 2.5, lungeEase) + scareLoomT * 2.0 + py * 1.4;
          const faceOp = clamp01(lerp(0.35, 1.0, invLerp(0.545, 0.553, p)));

          s3Scare.style.opacity = faceOp.toFixed(3);
          s3Scare.style.transform = `translate3d(${faceTx.toFixed(2)}%, ${faceTy.toFixed(2)}%, 0) scale(${faceScale.toFixed(4)})`;

          if (!reduced) {
            // Blinding stark cold-white flash contrast + momentary negative invert pulse on strike
            const pulseHit = burstEnv > 0
              ? (burstElapsed < 65 || (burstElapsed > 125 && burstElapsed < 175) || (burstElapsed > 245 && burstElapsed < 290))
              : false;
            const detPeak = invLerp(0.545, 0.562, p) * (1 - invLerp(0.640, 0.675, p));
            const starkBrightness = pulseHit ? 1.85 : lerp(1.18, 1.45, detPeak);
            const starkContrast = pulseHit ? 1.75 : 1.38;
            const invertAmt = (burstEnv > 0 && burstElapsed > 70 && burstElapsed < 115) ? 0.85 : 0;

            s3Scare.style.filter = invertAmt > 0
              ? `brightness(${starkBrightness.toFixed(2)}) contrast(${starkContrast.toFixed(2)}) invert(${invertAmt})`
              : `brightness(${starkBrightness.toFixed(2)}) contrast(${starkContrast.toFixed(2)})`;

            // Chromatic RGB split ghost copies tearing horizontally around the face
            const splitBase = detPeak * 1.65 + burstEnv * 3.4;
            const splitJitter = IS_SCREENSHOT
              ? 1.55
              : splitBase * (0.75 + 0.5 * Math.abs(Math.sin(nowMs * 0.048)));
            const ghostOp = clamp(detPeak * 0.48 + burstEnv * 0.32, 0, 0.72);
            setImgVisible(s3ScareCyan, ghostOp > 0.04);
            setImgVisible(s3ScareRed, ghostOp > 0.04);
            if (ghostOp > 0.04) {
              s3ScareCyan.style.opacity = ghostOp.toFixed(3);
              s3ScareRed.style.opacity = (ghostOp * 0.85).toFixed(3);
              s3ScareCyan.style.transform = `translate3d(${(faceTx - splitJitter).toFixed(2)}%, ${(faceTy - 0.35).toFixed(2)}%, 0) scale(${(faceScale * 1.015).toFixed(4)})`;
              s3ScareRed.style.transform = `translate3d(${(faceTx + splitJitter).toFixed(2)}%, ${(faceTy + 0.35).toFixed(2)}%, 0) scale(${(faceScale * 1.015).toFixed(4)})`;
            }

            // Violent multi-axis camera shake
            if (IS_SCREENSHOT) {
              // Deterministic dynamic canted jolt for screenshot inspection
              const jolt = detPeak;
              stageShakeX = detWave(p, 290, 0.4) * 14 * jolt;
              stageShakeY = detWave(p, 410, 1.2) * 9 * jolt;
              stageShakeRot = detWave(p, 190, 0.8) * 1.4 * jolt;
            } else {
              const liveAmp = burstEnv * 28 + detPeak * 9;
              stageShakeX = (Math.sin(nowMs * 0.095) * 0.65 + Math.cos(nowMs * 0.173) * 0.35) * liveAmp;
              stageShakeY = (Math.cos(nowMs * 0.118) * 0.65 + Math.sin(nowMs * 0.211) * 0.35) * liveAmp * 0.72;
              stageShakeRot = Math.sin(nowMs * 0.083) * (burstEnv * 3.1 + detPeak * 0.85);
            }

            // Stark pale strobe flash overlay
            if (IS_SCREENSHOT) {
              // Subtle blinding icy halo pulse at initial strike (0.545..0.568), crisp dark legibility at 0.585
              flashOpacity = invLerp(0.545, 0.556, p) * (1 - invLerp(0.556, 0.574, p)) * 0.58;
            } else if (burstEnv > 0) {
              // Rapid stark cold-white strobe train on live strike
              const strobe = Math.sin(burstElapsed * 0.058);
              flashOpacity = strobe > 0.15 ? clamp(burstEnv * 0.88, 0, 0.88) : 0;
            } else {
              // Intermittent eerie pale strobe pulses while lingering in the scare zone
              const flicker = Math.sin(nowMs * 0.032) * Math.sin(nowMs * 0.079);
              flashOpacity = flicker > 0.82 ? detPeak * 0.36 : 0;
            }

            // Scanlines & SVG turbulence distortion warp
            scanlineOpacity = clamp(detPeak * 0.42 + burstEnv * 0.45, 0, 0.82);
            warpScale = IS_SCREENSHOT
              ? detPeak * 16
              : clamp(burstEnv * 54 + detPeak * 14 * (0.6 + 0.4 * Math.abs(Math.sin(nowMs * 0.04))), 0, 60);
          } else {
            // Reduced motion / safe-flash mode: stark apparition clearly visible, ZERO flashing/shake/warp
            s3Scare.style.filter = 'brightness(1.08) contrast(1.22)';
            setImgVisible(s3ScareCyan, false);
            setImgVisible(s3ScareRed, false);
          }
        }
      } else {
        setImgVisible(s3ScareCyan, false);
        setImgVisible(s3ScareRed, false);
      }
    } else {
      setImgVisible(s3Near, false);
      setImgVisible(s3Scare, false);
      setImgVisible(s3ScareCyan, false);
      setImgVisible(s3ScareRed, false);
      scareBurstStart = -1;
      if (p < 0.51) scareArmed = true;
    }

    // Subtle cold cyan fluorescent corridor flicker in Scenes 1-3 pre-scare
    if (!reduced && !IS_SCREENSHOT && p >= 0.18 && p < 0.545) {
      const fl = Math.sin(nowMs * 0.011) * Math.sin(nowMs * 0.037);
      coldFlickerOp = fl > 0.65 ? (fl - 0.65) * 1.4 : 0;
    }

    // Apply Stage Shake, Distortion Warp & VFX Overlays
    if (stageShakeX !== 0 || stageShakeY !== 0 || stageShakeRot !== 0) {
      cameraRig.style.transform = `translate3d(${stageShakeX.toFixed(1)}px, ${stageShakeY.toFixed(1)}px, 0) rotate(${stageShakeRot.toFixed(2)}deg) scale(1.035)`;
    } else {
      cameraRig.style.transform = 'none';
    }

    if (warpScale > 0.5 && !reduced) {
      warpDisp.setAttribute('scale', warpScale.toFixed(1));
      if (!IS_SCREENSHOT) {
        const bfY = (0.06 + (Math.sin(nowMs * 0.05) + 1) * 0.035).toFixed(3);
        warpTurb.setAttribute('baseFrequency', `0.014 ${bfY}`);
      }
      scareRig.style.filter = 'url(#scare-warp-filter)';
    } else {
      if (scareRig.style.filter !== 'none') scareRig.style.filter = 'none';
      warpDisp.setAttribute('scale', '0');
    }

    vfxColdFlicker.style.opacity = coldFlickerOp.toFixed(3);
    vfxScareFlash.style.opacity = flashOpacity.toFixed(3);
    vfxScareScanlines.style.opacity = scanlineOpacity.toFixed(3);

    // -----------------------------------------------------------------------
    // 5. TRANSITION 3->4 WIPE: Symmetrical Slamming / Parting Steel Doors
    //    Closes across 0.675..0.708 -> completely opaque shut 0.708..0.716
    //    -> swaps S3 for S4 cleanly behind closed seam -> opens 0.716..0.745
    // -----------------------------------------------------------------------
    const t3Active = p >= 0.675 && p < 0.745;
    setLayerVisible(wipe34Wrap, t3Active);
    if (t3Active) {
      let doorOpenFrac = 1; // 1 = fully offscreen open, 0 = slammed shut
      if (p < 0.708) {
        const closeT = invLerp(0.675, 0.708, p);
        doorOpenFrac = 1 - Math.pow(closeT, 1.8); // accelerates into heavy slam
      } else if (p <= 0.716) {
        doorOpenFrac = 0; // 100% solid opaque seal across the viewport
        if (!IS_SCREENSHOT && doorSlamArmed && prevRenderedP < 0.708) {
          doorSlamArmed = false;
          sound.triggerDoorSlam();
        }
      } else {
        const openT = invLerp(0.716, 0.745, p);
        doorOpenFrac = easeOutQuart(openT);
      }
      const leftTx = -doorOpenFrac * 54;
      const rightTx = doorOpenFrac * 54;
      w34DoorLeft.style.transform = `translate3d(${leftTx.toFixed(2)}%, 0, 0)`;
      w34DoorRight.style.transform = `translate3d(${rightTx.toFixed(2)}%, 0, 0)`;
    } else if (p < 0.66) {
      doorSlamArmed = true;
    }

    // -----------------------------------------------------------------------
    // 6. SCENE 4: Silent Aftermath Ward (active 0.712 .. 0.900)
    //    Activates STRICTLY behind closed opaque steel doors at p = 0.712!
    // -----------------------------------------------------------------------
    const s4Active = p >= 0.712 && p < 0.900;
    setLayerVisible(scene4, s4Active);
    if (s4Active) {
      const s4Local = invLerp(0.745, 0.840, p);
      // Cull s4-mid & s4-near right as horizontal lintel bottom edge passes viewport floor (zero pop!)
      const s4FgVisible = p < 0.882;
      setImgVisible(s4Mid, s4FgVisible);
      setImgVisible(s4Near, s4FgVisible);

      // z-scene: slow lateral/forward drift inside moonlit empty ward
      const bgScale = lerp(1.03, 1.11, s4Local);
      const bgTx = lerp(0.8, -1.2, s4Local) - px * 0.75;
      const bgTy = -py * 0.5;
      s4Scene.style.transform = `translate3d(${bgTx.toFixed(2)}%, ${bgTy.toFixed(2)}%, 0) scale(${bgScale.toFixed(4)})`;

      if (s4FgVisible) {
        // z-mid (toppled wooden chair & bin, tucked bottom-right so it clears copy completely)
        const midTx = lerp(4.0, 10.5, s4Local) + px * 1.4;
        const midTy = lerp(5.5, 11.0, s4Local) + py * 1.0;
        const midScale = lerp(1.02, 1.14, s4Local);
        s4Mid.style.transform = `translate3d(${midTx.toFixed(2)}%, ${midTy.toFixed(2)}%, 0) scale(${midScale.toFixed(4)})`;

        // z-near (left window frame + billowing torn curtain; subtle bokeh + breeze sway)
        const breeze = !reduced && !IS_SCREENSHOT ? Math.sin(nowMs * 0.0014) * 0.7 : 0;
        const nearTx = lerp(-1.5, -7.5, s4Local) + breeze + px * 2.5;
        const nearTy = lerp(0, -2.5, s4Local) + py * 1.5;
        const nearScale = lerp(1.04, 1.18, s4Local);
        s4Near.style.transform = `translate3d(${Math.min(0, nearTx).toFixed(2)}%, ${nearTy.toFixed(2)}%, 0) scale(${nearScale.toFixed(4)})`;
        s4Near.style.filter = !reduced ? 'blur(0.9px)' : 'none';
      }
    } else {
      setImgVisible(s4Mid, false);
      setImgVisible(s4Near, false);
    }

    // -----------------------------------------------------------------------
    // 7. TRANSITION 4->5 WIPE: Horizontal Concrete Crossbeam (0.840 .. 0.900)
    //    Solid Y band measured by inspect-alpha: 36.06%..63.70% (27.6% tall!).
    // -----------------------------------------------------------------------
    const t4Active = p >= 0.840 && p < 0.900;
    setLayerVisible(wipe45Wrap, t4Active);
    let t4BottomClip = 100;
    if (t4Active) {
      const t4 = invLerp(0.840, 0.900, p);
      // Sweep one-way completely from above top edge (-66%) down past bottom (+66%)
      const lintelTy = lerp(-66, 66, t4);
      w45Lintel.style.transform = `translate3d(0, ${lintelTy.toFixed(2)}%, 0) scaleY(1.2)`;
      // Reveal Scene 5 from the top down strictly locked to the solid beam centerline
      const seamY = clamp(50 + lintelTy, 0, 100);
      t4BottomClip = clamp(100 - seamY, 0, 100);
    }

    // -----------------------------------------------------------------------
    // 8. SCENE 5: Closing Finale (active 0.840 .. 1.000)
    //    Strictly clipped behind w45-lintel during T4 (0.840..0.900)
    // -----------------------------------------------------------------------
    const s5Active = p >= 0.840;
    setLayerVisible(scene5, s5Active);
    if (s5Active) {
      if (p < 0.900) {
        scene5.style.clipPath = `inset(0 0 ${t4BottomClip.toFixed(2)}% 0)`;
      } else {
        scene5.style.clipPath = 'none';
      }

      // Keep <= 6 textures during T4: s5-mid activates behind solid lintel right as s4 fg culls
      const s5MidVisible = p >= 0.882;
      setImgVisible(s5Mid, s5MidVisible);

      const s5Local = invLerp(0.900, 1.000, p);
      const bgScale = lerp(1.09, 1.02, s5Local);
      const bgTx = -px * 0.7;
      const bgTy = -py * 0.5;
      s5Scene.style.transform = `translate3d(${bgTx.toFixed(2)}%, ${bgTy.toFixed(2)}%, 0) scale(${bgScale.toFixed(4)})`;

      if (s5MidVisible) {
        // z-mid (rusted fire box & coiled chains, bottom-right corner)
        const midTx = lerp(5.0, 0.5, s5Local) + px * 1.4;
        const midTy = lerp(5.5, 1.5, s5Local) + py * 1.0;
        const midScale = lerp(1.12, 1.02, s5Local);
        s5Mid.style.transform = `translate3d(${Math.max(0, midTx).toFixed(2)}%, ${Math.max(0, midTy).toFixed(2)}%, 0) scale(${midScale.toFixed(4)})`;
      }

      // z-near (iron handrail post & dangling chains strictly along left 15% border)
      const nearTx = lerp(-6.5, -1.0, s5Local) + px * 2.4;
      const nearTy = lerp(2.0, 0, s5Local) + py * 1.4;
      const nearScale = lerp(1.14, 1.03, s5Local);
      s5Near.style.transform = `translate3d(${Math.min(0, nearTx).toFixed(2)}%, ${Math.max(0, nearTy).toFixed(2)}%, 0) scale(${nearScale.toFixed(4)})`;
    } else {
      setImgVisible(s5Mid, false);
    }

    // -----------------------------------------------------------------------
    // 9. Story Beats Typography (Pure Reversible Envelope of p)
    // -----------------------------------------------------------------------
    // Beat 1 (Scene 2): calm left wall
    const opS2 = smoothstep(0.220, 0.245, p) * (1 - smoothstep(0.348, 0.368, p));
    setCopyBeat(copyS2, opS2, lerp(16, -6, invLerp(0.22, 0.37, p)));

    // Beat 2A (Scene 3 Pre-Scare): calm upper-right wall — snaps out cleanly before scare!
    const opS3Pre = smoothstep(0.440, 0.460, p) * (1 - smoothstep(0.528, 0.542, p));
    setCopyBeat(copyS3Pre, opS3Pre, lerp(12, -4, invLerp(0.44, 0.54, p)));

    // Beat 2B (Scene 3 Peak Jump-Scare): stark bottom caption
    const opS3Scare = smoothstep(0.562, 0.576, p) * (1 - smoothstep(0.655, 0.672, p));
    setCopyBeat(copyS3Scare, opS3Scare, lerp(10, 0, invLerp(0.562, 0.585, p)));

    // Beat 3 (Scene 4 Aftermath): wide dark upper-right concrete wall
    const opS4 = smoothstep(0.750, 0.770, p) * (1 - smoothstep(0.822, 0.838, p));
    setCopyBeat(copyS4, opS4, lerp(14, -4, invLerp(0.75, 0.84, p)));

    // Beat 4 (Scene 5 Finale): wide dark left concrete wall
    const opS5 = smoothstep(0.906, 0.932, p);
    setCopyBeat(copyS5, opS5, lerp(14, 0, invLerp(0.906, 0.955, p)));

    // Update 3D spatial voiceover cues, footsteps, heartbeat & ambience
    if (!IS_SCREENSHOT) {
      sound.updateSceneAudio(p, nowMs);
    }
    prevRenderedP = p;
  }

  // =========================================================================
  // Interactive Events & Main RAF Loop
  // =========================================================================
  window.addEventListener('pointermove', (e) => {
    if (IS_SCREENSHOT || MEDIA_COARSE.matches || isReducedMotion()) return;
    ptrTargetX = (e.clientX / window.innerWidth - 0.5) * 2;
    ptrTargetY = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  window.addEventListener('pointerleave', () => {
    ptrTargetX = 0;
    ptrTargetY = 0;
  }, { passive: true });

  window.addEventListener('scroll', () => {
    if (IS_SCREENSHOT && PARAM_P !== null) return;
    targetP = readScrollP();
  }, { passive: true });

  // Buttons & Native <dialog> wiring
  btnAudio.addEventListener('click', () => sound.toggle());
  if (btnCoverAudio) {
    btnCoverAudio.addEventListener('click', () => sound.toggle());
  }

  function openArchive() {
    if (!archiveDialog.open) archiveDialog.showModal();
  }
  btnArchive.addEventListener('click', openArchive);
  btnFinaleArchive.addEventListener('click', openArchive);
  btnCloseDialog.addEventListener('click', () => archiveDialog.close());

  archiveDialog.addEventListener('click', (e) => {
    if (e.target === archiveDialog) archiveDialog.close();
  });

  toggleSafeFlash.addEventListener('change', (e) => {
    safeFlashMode = Boolean(e.target.checked);
    renderStage(currentP);
  });

  function jumpCleanToP(nextP) {
    const clamped = clamp01(nextP);
    scareBurstStart = -1;
    scareArmed = clamped < 0.545;
    doorSlamArmed = clamped < 0.708;
    currentP = clamped;
    targetP = clamped;
    prevRenderedP = clamped;
    sound.resetCues();
    scrollToP(clamped, false);
    renderStage(clamped);
  }

  function replayFromTop(e) {
    if (e) e.preventDefault();
    if (archiveDialog.open) archiveDialog.close();
    jumpCleanToP(0);
  }

  brandHome.addEventListener('click', replayFromTop);
  btnReplay.addEventListener('click', replayFromTop);
  btnRearmTop.addEventListener('click', replayFromTop);

  btnJumpScareEntry.addEventListener('click', () => {
    archiveDialog.close();
    jumpCleanToP(0.475);
  });

  let lastTickMs = performance.now();

  function tick(now) {
    if (IS_SCREENSHOT) return;

    const dt = Math.min(0.1, Math.max(0.001, (now - lastTickMs) / 1000));
    lastTickMs = now;

    // Frame-rate-independent smooth damping unless reduced-motion is active
    const smoothRate = isReducedMotion() ? 1 : (1 - Math.exp(-16 * dt));
    currentP += (targetP - currentP) * smoothRate;
    if (Math.abs(targetP - currentP) < 0.0001) currentP = targetP;

    const ptrRate = 1 - Math.exp(-9 * dt);
    ptrX += (ptrTargetX - ptrX) * ptrRate;
    ptrY += (ptrTargetY - ptrY) * ptrRate;

    renderStage(currentP, now);
    requestAnimationFrame(tick);
  }

  // =========================================================================
  // Reliable 4K Boot Gate & Async Offscreen Warm-Decoding
  // =========================================================================
  function waitImageLoaded(img, timeoutMs = 12000) {
    return new Promise((resolve) => {
      if (img.complete && img.naturalWidth > 0) {
        resolve();
        return;
      }
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        img.removeEventListener('load', done);
        img.removeEventListener('error', done);
        resolve();
      };
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
      setTimeout(done, timeoutMs);
    });
  }

  function warmDecodeRemainingLayers() {
    const allImgs = Array.from(document.querySelectorAll('.layer-img'));
    const decodeNext = (idx) => {
      if (idx >= allImgs.length) return;
      const img = allImgs[idx];
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {}).finally(() => {
          setTimeout(() => decodeNext(idx + 1), 35);
        });
      } else {
        decodeNext(idx + 1);
      }
    };
    setTimeout(() => decodeNext(0), 200);
  }

  async function boot() {
    if (PARAM_P !== null) {
      currentP = PARAM_P;
      targetP = PARAM_P;
      if (!IS_SCREENSHOT) {
        scrollToP(PARAM_P, false);
      }
    } else {
      currentP = readScrollP();
      targetP = currentP;
    }

    // Initial render immediately so visible layers for current p are set
    renderStage(currentP);

    if (IS_SCREENSHOT) {
      // Wait for all currently visible layer images + web fonts, then mark #screenshot-ready
      const visibleImgs = Array.from(document.querySelectorAll('.layer-img')).filter((img) => {
        const parentGroup = img.closest('.scene-group, .wipe-wrap');
        return parentGroup && parentGroup.style.visibility === 'visible' && img.style.visibility !== 'hidden';
      });
      await Promise.all([
        ...visibleImgs.map((img) => waitImageLoaded(img, 18000)),
        document.fonts ? document.fonts.ready.catch(() => {}) : Promise.resolve(),
      ]);
      renderStage(currentP);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          document.body.id = 'screenshot-ready';
        });
      });
      return;
    }

    // Normal interactive boot: gate strictly on Beat-0 layer images
    const beat0Imgs = [s1Scene, s1Mid, s1Near];
    let loaded = 0;
    await Promise.all(
      beat0Imgs.map((img) =>
        waitImageLoaded(img, 14000).then(() => {
          loaded++;
          if (loaderFill) loaderFill.style.width = `${Math.round((loaded / beat0Imgs.length) * 100)}%`;
        })
      )
    );

    if (loader) loader.classList.add('is-done');
    warmDecodeRemainingLayers();
    requestAnimationFrame(tick);
  }

  boot();
})();
