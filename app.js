/**
 * SpotiRead - Spotify-Style Lyric Text Reader with Ollama Emotion Direction
 */

/* Inline SVG icon library — replaces the old emoji glyphs so icons theme
   with currentColor and render consistently across platforms. */
const UI_ICONS = {
  clapper: '<svg class="ui-emo" viewBox="0 0 24 24"><path d="M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3Z"/><path d="m6.2 5.3 3.1 3.9"/><path d="m12.4 3.4 3.1 4"/><path d="M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/></svg>',
  mic: '<svg class="ui-emo" viewBox="0 0 24 24"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/></svg>',
  globe: '<svg class="ui-emo" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>',
  bulb: '<svg class="ui-emo" viewBox="0 0 24 24"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg>',
  bot: '<svg class="ui-emo" viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><path d="M8 16h.01"/><path d="M16 16h.01"/></svg>',
  sparkle: '<svg class="ui-emo" viewBox="0 0 24 24"><path d="M12 3l1.9 5.8 5.8 1.9-5.8 1.9L12 18.4l-1.9-5.8L4.3 10.7l5.8-1.9L12 3z"/></svg>',
  spinner: '<svg class="ui-emo icon-spin" viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-6.2-8.6"/></svg>',
  check: '<svg class="ui-emo" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>',
  cross: '<svg class="ui-emo" viewBox="0 0 24 24"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>'
};

/* Per-emotion SVG icons, keyed by the server's VALID_EMOTIONS set.
   The LLM's emoji field is gone; icons are derived from `emotion` instead. */
const EMOTION_ICONS = {
  joy: '<svg class="ui-emo" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
  sadness: '<svg class="ui-emo" viewBox="0 0 24 24"><path d="M4 14.9A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.24"/><path d="M16 14v6M8 14v6M12 16v6"/></svg>',
  anger: '<svg class="ui-emo" viewBox="0 0 24 24"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>',
  fear: '<svg class="ui-emo" viewBox="0 0 24 24"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>',
  surprise: '<svg class="ui-emo" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>',
  awe: '<svg class="ui-emo" viewBox="0 0 24 24"><path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>',
  urgency: '<svg class="ui-emo" viewBox="0 0 24 24"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>',
  contemplative: '<svg class="ui-emo" viewBox="0 0 24 24"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
  melancholy: '<svg class="ui-emo" viewBox="0 0 24 24"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>',
  neutral: '<svg class="ui-emo" viewBox="0 0 24 24"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
  inspiring: '<svg class="ui-emo" viewBox="0 0 24 24"><path d="M12 2v8"/><path d="m4.93 10.93 1.41-1.41"/><path d="M2 18h2"/><path d="M20 18h2"/><path d="m19.07 10.93-1.41-1.41"/><path d="M22 22H2"/><path d="m8 6 4-4 4 4"/><path d="M16 18a4 4 0 0 0-8 0"/></svg>',
  playful: '<svg class="ui-emo" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><path d="M9 9h.01"/><path d="M15 9h.01"/></svg>'
};

function emotionIcon(emotion) {
  return EMOTION_ICONS[emotion] || EMOTION_ICONS.neutral;
}

/**
 * PipelineProgress — manages the Ollama pipeline HUD panel state.
 * Steps: connect | direct | annotate
 * States: idle | active | done | error
 */
class PipelineProgress {
  constructor(dom) {
    this.dom = dom;
    this.stepOrder = ['connect', 'direct', 'annotate'];
    this.stepProgress = { connect: 33, direct: 66, annotate: 100 };
  }

  show() {
    this.dom.panel.classList.add('visible');
    this._resetAll();
  }

  hide(delay = 2800) {
    setTimeout(() => this.dom.panel.classList.remove('visible'), delay);
  }

  setStep(step, state, detail = '') {
    const el = this.dom['step_' + step];
    const icon = this.dom['icon_' + step];
    const detailEl = this.dom['detail_' + step];
    if (!el) return;

    el.classList.remove('active', 'done', 'error');
    if (state !== 'idle') el.classList.add(state);

    const icons = { active: UI_ICONS.spinner, done: UI_ICONS.check, error: UI_ICONS.cross };
    icon.innerHTML = state === 'idle'
      ? (this.stepOrder.indexOf(step) + 1)
      : (icons[state] || '');

    if (detail) detailEl.textContent = detail;

    if (state === 'active' || state === 'done') {
      const pct = state === 'done' ? this.stepProgress[step] : (this.stepProgress[step] - 20);
      this.dom.progressFill.style.width = Math.max(5, pct) + '%';
    }
    if (state === 'done' && step === 'annotate') {
      this.dom.progressFill.style.width = '100%';
    }
  }

  log(msg, highlight = false) {
    const line = document.createElement('div');
    line.className = 'op-log-line' + (highlight ? ' highlight' : '');
    line.textContent = '> ' + msg;
    // Keep only last 3 lines
    while (this.dom.log.children.length >= 3) {
      this.dom.log.removeChild(this.dom.log.firstChild);
    }
    this.dom.log.appendChild(line);
  }

  _resetAll() {
    this.stepOrder.forEach(s => this.setStep(s, 'idle', s === 'connect' ? 'Checking...' : 'Queued'));
    this.dom.progressFill.style.width = '0%';
    this.dom.log.innerHTML = '';
    this.log('Initializing Ollama pipeline...');
  }
}

const SAMPLES = {
  'steve-jobs': {
    title: 'Stay Hungry, Stay Foolish',
    mood: 'Inspiring and Philosophical',
    notes: 'Speak with quiet gravitas and reflective pauses between thoughts.',
    text: `Your time is limited, so do not waste it living someone elses life.
Do not be trapped by dogma... which is living with the results of other peoples thinking.
Do not let the noise of others opinions drown out your own inner voice.
And most important... have the courage to follow your heart and intuition.
They somehow already know what you truly want to become. Everything else is secondary.
Remembering that you are going to die... is the best way I know to avoid the trap of thinking you have something to lose.
You are already naked. There is no reason not to follow your heart.
Stay hungry... Stay foolish.`
  },
  'road-not-taken': {
    title: 'The Road Not Taken - Robert Frost',
    mood: 'Contemplative and Melancholy',
    notes: 'Lyrical rhythm with lingering pauses at line breaks.',
    text: `Two roads diverged in a yellow wood,
And sorry I could not travel both
And be one traveler, long I stood
And looked down one as far as I could
To where it bent in the undergrowth;

Then took the other... as just as fair,
And having perhaps the better claim,
Because it was grassy and wanted wear;
Though as for that the passing there
Had worn them really about the same.

I shall be telling this with a sigh...
Somewhere ages and ages hence:
Two roads diverged in a wood, and I-
I took the one less traveled by...
And that has made all the difference.`
  },
  'quantum': {
    title: 'Quantum Computing in 60 Seconds',
    mood: 'Inquisitive and Engaging',
    notes: 'Clear, crisp enunciation on technical terminology.',
    text: `Classical computers encode information in binary bits, which can either be a zero or a one.
Quantum computers harness the weird laws of physics using quantum bits, or qubits.
Through a phenomenon called superposition... a qubit can exist simultaneously in multiple combinations of zero and one.
Furthermore... quantum entanglement links qubits together across space.
When one qubit changes state, its entangled partner reacts instantaneously.
This extraordinary capability lets quantum processors tackle complex calculations in minutes... that would take supercomputers thousands of years.`
  },
  'lyrics': {
    title: 'Midnight City - Synthwave Odyssey',
    mood: 'Dreamy and Atmospheric',
    notes: 'Smooth, rhythmic flow with sustained cadence.',
    text: `Waiting in a car... waiting for a ride in the dark.
The night city grows, look and see her eyes... they glow.
Waiting in a car, waiting for a ride in the dark.
The night city grows, look and see her eyes, they glow.
Waiting in a car... waiting for the right moment.
Waiting in a car... waiting for the right moment.
The city is my church, it wraps in the blinding twilight.
The night city grows... look and see her eyes, they glow.`
  }
};

class SpotiReadApp {
  constructor() {
    this.currentDoc = {
      title: 'Stay Hungry, Stay Foolish',
      rawText: SAMPLES['steve-jobs'].text,
      lines: [],
      totalWords: 0,
      totalDurationEst: 0
    };

    this.activeLineIdx = -1;
    this.activeWordGlobalIdx = -1;
    this.isPlaying = false;
    this.autoScrollEnabled = true;

    this.engine = 'edge-tts';
    this.speechRate = 1.0;
    this.speechPitch = 1.0;
    this.selectedVoice = 'en-US-ChristopherNeural';
    this.highlightStyle = 'glow';
    this.bionicMode = false;
    this.spotlightMode = false;
    this.dyslexiaMode = false;

    this.ollamaOnline = false;
    this.ollamaModels = ['gemma3:4b'];
    this.selectedOllamaModel = 'gemma3:4b';
    this.isDirecting = false;
    this.sentenceAnnotations = {}; // lineIdx -> annotation object
    this.overallMood = null;

    this.synth = window.speechSynthesis;
    this.currentUtterance = null;
    this.activeUtteranceKeepAlive = null;

    this.serverAudio = new Audio();
    this.serverTimestamps = [];
    this.serverOnline = false;

    // Word-alignment state for reliable read-along sync
    this.tsToWord = [];      // timestamp ordinal -> document word global index
    this.wordToTs = [];      // document word global index -> timestamp ordinal
    this.syncTsIdx = -1;     // sequential pointer into serverTimestamps
    this.syncRaf = null;

    this.initDOM();
    this.init();
  }

  initDOM() {
    this.dom = {
      viewport: document.getElementById('lyrics-viewport'),
      container: document.getElementById('lyrics-container'),
      engineBadge: document.getElementById('engine-badge'),
      engineBadgeLabel: document.getElementById('engine-badge-label'),
      btnOllamaHeaderBadge: document.getElementById('btn-ollama-header-badge'),
      ollamaBadgeLabel: document.getElementById('ollama-badge-label'),
      btnDirectNow: document.getElementById('btn-direct-now'),
      directorBanner: document.getElementById('director-banner'),
      directorMoodLabel: document.getElementById('director-mood-label'),
      directorSpecsLabel: document.getElementById('director-specs-label'),
      directorQuoteLabel: document.getElementById('director-quote-label'),
      btnReDirect: document.getElementById('btn-re-direct'),
      btnDismissDirector: document.getElementById('btn-dismiss-director'),
      metaTitle: document.getElementById('meta-title'),
      metaWordsCount: document.getElementById('meta-words-count'),
      metaEstTime: document.getElementById('meta-est-time'),
      metaStatus: document.getElementById('meta-reading-status'),
      playerTitle: document.getElementById('player-title'),
      playerSubtitle: document.getElementById('player-subtitle'),
      btnPlayPause: document.getElementById('btn-play-pause'),
      iconPlay: document.getElementById('icon-play'),
      iconPause: document.getElementById('icon-pause'),
      btnRestart: document.getElementById('btn-restart'),
      btnPrevLine: document.getElementById('btn-prev-line'),
      btnNextLine: document.getElementById('btn-next-line'),
      btnAutoScroll: document.getElementById('btn-autoscroll'),
      scrubberBar: document.getElementById('scrubber-bar'),
      scrubberProgress: document.getElementById('scrubber-progress'),
      scrubberHandle: document.getElementById('scrubber-handle'),
      timeCurrent: document.getElementById('time-current'),
      timeTotal: document.getElementById('time-total'),
      btnSpeed: document.getElementById('btn-speed'),
      speedMenu: document.getElementById('speed-menu'),
      volumeSlider: document.getElementById('volume-slider'),
      btnMute: document.getElementById('btn-mute'),
      iconVolHigh: document.getElementById('icon-vol-high'),
      iconVolMute: document.getElementById('icon-vol-mute'),
      btnFullscreen: document.getElementById('btn-fullscreen'),
      modalText: document.getElementById('modal-text'),
      inputTextTitle: document.getElementById('input-text-title'),
      inputTextBody: document.getElementById('input-text-body'),
      btnOpenTextModal: document.getElementById('btn-open-text-modal'),
      btnCloseTextModal: document.getElementById('btn-close-text-modal'),
      btnApplyText: document.getElementById('btn-apply-text'),
      btnModalDirect: document.getElementById('btn-modal-direct'),
      btnClearText: document.getElementById('btn-clear-text'),
      statWords: document.getElementById('stat-words'),
      statChars: document.getElementById('stat-chars'),
      statSentences: document.getElementById('stat-sentences'),
      statEstTime: document.getElementById('stat-est-time'),
      modalSettings: document.getElementById('modal-settings'),
      btnOpenSettings: document.getElementById('btn-open-settings'),
      btnCloseSettingsModal: document.getElementById('btn-close-settings-modal'),
      btnSaveSettings: document.getElementById('btn-save-settings'),
      cardEngineBrowser: document.getElementById('card-engine-browser'),
      cardEngineEdge: document.getElementById('card-engine-edge'),
      selectVoice: document.getElementById('select-voice'),
      btnTestVoice: document.getElementById('btn-test-voice'),
      inputPitch: document.getElementById('input-pitch'),
      valPitch: document.getElementById('val-pitch'),
      inputRate: document.getElementById('input-rate'),
      valRate: document.getElementById('val-rate'),
      serverStatusIndicator: document.getElementById('server-status-indicator'),
      selectOllamaModel: document.getElementById('select-ollama-model'),
      ollamaModelBadge: document.getElementById('ollama-model-badge'),
      btnThemeSelector: document.getElementById('btn-theme-selector'),
      themeMenu: document.getElementById('theme-menu'),
      toggleBionic: document.getElementById('toggle-bionic'),
      toggleSpotlight: document.getElementById('toggle-spotlight'),
      toggleDyslexia: document.getElementById('toggle-dyslexia'),
      seekHint: document.getElementById('seek-hint'),
      // Progress panel
      panel: document.getElementById('ollama-progress-panel'),
      progressFill: document.getElementById('op-progress-fill'),
      step_connect: document.getElementById('op-step-connect'),
      step_direct: document.getElementById('op-step-direct'),
      step_annotate: document.getElementById('op-step-annotate'),
      icon_connect: document.getElementById('op-icon-connect'),
      icon_direct: document.getElementById('op-icon-direct'),
      icon_annotate: document.getElementById('op-icon-annotate'),
      detail_connect: document.getElementById('op-detail-connect'),
      detail_direct: document.getElementById('op-detail-direct'),
      detail_annotate: document.getElementById('op-detail-annotate'),
      log: document.getElementById('op-log'),
      opCloseBtn: document.getElementById('op-close-btn')
    };
  }

  async init() {
    this.parseDocument(this.currentDoc.title, this.currentDoc.rawText);
    this.renderLyrics();
    this.bindEvents();
    this.setHighlightStyle('glow');

    const initial = SAMPLES['steve-jobs'];
    this.displayDirectorBanner({
      mood: initial.mood,
      rate: '-5%',
      pitch: '+0Hz',
      director_notes: initial.notes
    });

    this.pipeline = new PipelineProgress(this.dom);

    await this.checkServer();
    await this.checkOllama();
    this.populateVoices();
  }

  async checkServer() {
    try {
      const res = await fetch('/api/health');
      if (res.ok) {
        this.serverOnline = true;
        this.engine = 'edge-tts';
        this.dom.cardEngineEdge.classList.add('active');
        this.dom.cardEngineBrowser.classList.remove('active');
        this.dom.engineBadgeLabel.textContent = 'Edge-TTS (Local)';
      }
    } catch (e) {
      this.serverOnline = false;
      this.engine = 'browser';
      this.dom.cardEngineBrowser.classList.add('active');
      this.dom.cardEngineEdge.classList.remove('active');
      this.dom.engineBadgeLabel.textContent = 'Web Speech (Offline)';
    }
  }

  async checkOllama() {
    try {
      const res = await fetch('/api/ollama/status');
      if (res.ok) {
        const data = await res.json();
        if (data.available && data.models.length > 0) {
          this.ollamaOnline = true;
          this.ollamaModels = data.models;
          this.selectedOllamaModel = data.default_model;

          this.dom.btnOllamaHeaderBadge.classList.remove('offline');
          this.dom.ollamaBadgeLabel.textContent = 'Ollama (' + data.default_model + ')';
          this.dom.ollamaModelBadge.textContent = 'Active & Connected';
          this.dom.ollamaModelBadge.style.color = '#c084fc';

          this.dom.selectOllamaModel.innerHTML = '';
          data.models.forEach(m => {
            const opt = document.createElement('option');
            opt.value = m;
            opt.textContent = m === 'gemma3:4b' ? m + ' (Recommended)' : m;
            if (m === this.selectedOllamaModel) opt.selected = true;
            this.dom.selectOllamaModel.appendChild(opt);
          });
          return;
        }
      }
      throw new Error();
    } catch (e) {
      this.ollamaOnline = false;
      this.dom.btnOllamaHeaderBadge.classList.add('offline');
      this.dom.ollamaBadgeLabel.textContent = 'Ollama Standby';
    }
  }

  async directWithOllama(customText = null) {
    const textToDirect = customText || this.currentDoc.rawText;
    if (!textToDirect || this.isDirecting) return;

    this.isDirecting = true;
    const origHtml = this.dom.btnDirectNow.innerHTML;
    this.dom.btnDirectNow.innerHTML = '<span class="loading-directing"><span class="spinner-mini"></span><span>Analyzing emotions...</span></span>';
    this.dom.metaStatus.textContent = 'Ollama pipeline running...';
    this.dom.metaStatus.className = 'meta-tag status-reading';

    const p = this.pipeline;
    p.show();

    try {
      const model = this.dom.selectOllamaModel.value || this.selectedOllamaModel || 'gemma3:4b';

      // ── Step 1: Connect ──────────────────────────────────────
      p.setStep('connect', 'active', 'Checking...');
      p.log('Connecting to Ollama at localhost:11434');
      const statusRes = await fetch('/api/ollama/status');
      const statusData = await statusRes.json();
      if (!statusData.available) throw new Error('Ollama not reachable');
      p.setStep('connect', 'done', model);
      p.log('Connected — model: ' + model, true);

      // ── Step 2: Voice Direction ──────────────────────────────
      p.setStep('direct', 'active', 'Sending text...');
      p.log('Requesting voice direction (' + textToDirect.split(/\s+/).length + ' words)');
      const dirRes = await fetch('/api/ollama/direct', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: textToDirect, model })
      });
      if (!dirRes.ok) throw new Error('Voice direction failed (HTTP ' + dirRes.status + ')');
      const dirData = await dirRes.json();
      p.setStep('direct', 'done', dirData.mood ? dirData.mood.slice(0, 22) : 'Done');
      p.log('Direction: ' + (dirData.mood || 'Natural') + ' | rate ' + dirData.rate + ' pitch ' + dirData.pitch, true);

      this.displayDirectorBanner(dirData);
      if (dirData.rate) {
        const ratePct = parseInt(dirData.rate, 10);
        if (!isNaN(ratePct)) this.speechRate = Math.max(0.5, Math.min(2.0, 1 + ratePct / 100));
        this.dom.btnSpeed.textContent = this.speechRate + 'x';
      }
      if (dirData.enhanced_text && dirData.enhanced_text !== this.currentDoc.rawText) {
        this.pause();
        this.serverAudio.pause();
        this.serverAudio.removeAttribute('src');
        this.serverAudio.load();
        this.parseDocument(this.currentDoc.title, dirData.enhanced_text);
        this.renderLyrics();
      }

      // ── Step 3: Emotion Annotation ───────────────────────────
      const lines = this.currentDoc.lines.map(l => l.text);
      p.setStep('annotate', 'active', 'Analyzing ' + lines.length + ' lines...');
      p.log('Annotating ' + lines.length + ' sentences for emotion...');

      const annRes = await fetch('/api/ollama/annotate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sentences: lines, model })
      });
      if (!annRes.ok) throw new Error('Annotation failed (HTTP ' + annRes.status + ')');
      const annData = await annRes.json();

      this.sentenceAnnotations = {};
      this.overallMood = annData.overall_mood;
      annData.annotations.forEach(a => { this.sentenceAnnotations[a.index] = a; });
      this.applyAnnotationClasses();

      const emotionSummary = [...new Set(annData.annotations.map(a => a.emotion))]
        .slice(0, 5).map(e => emotionIcon(e)).join('');
      p.setStep('annotate', 'done', emotionSummary || 'Done');
      p.log('Annotated: ' + annData.overall_mood, true);

      this.dom.metaStatus.textContent = 'Directed: ' + annData.overall_mood;

    } catch (err) {
      console.warn('Ollama pipeline error:', err);
      // Mark whichever step was active as errored
      ['connect','direct','annotate'].forEach(s => {
        if (this.dom['step_' + s].classList.contains('active')) {
          p.setStep(s, 'error', err.message.slice(0, 28));
          p.log('Error: ' + err.message);
        }
      });
      this.dom.metaStatus.textContent = 'Ollama error — check the pipeline panel';
    } finally {
      this.isDirecting = false;
      this.dom.btnDirectNow.innerHTML = origHtml;
      p.hide(4000);
    }
  }

  displayDirectorBanner(data) {
    this.dom.directorMoodLabel.textContent = data.mood || 'Expressive Delivery';
    this.dom.directorSpecsLabel.textContent = 'Speed: ' + (data.rate || '+0%') + ' • Pitch: ' + (data.pitch || '+0Hz');
    this.dom.directorQuoteLabel.textContent = '"' + (data.director_notes || 'Deliver with clear vocal pacing.') + '"';
    this.dom.directorBanner.classList.remove('hidden');
  }

  async populateVoices() {
    this.dom.selectVoice.innerHTML = '';
    if (this.serverOnline) {
      try {
        const res = await fetch('/api/voices');
        const data = await res.json();
        data.voices.forEach(v => {
          const opt = document.createElement('option');
          opt.value = v.id;
          opt.textContent = v.name + ' (' + v.locale + ')';
          if (v.id === 'en-US-ChristopherNeural') opt.selected = true;
          this.dom.selectVoice.appendChild(opt);
        });
        return;
      } catch (e) {}
    }

    const voices = this.synth.getVoices();
    voices.forEach(v => {
      const opt = document.createElement('option');
      opt.value = v.name;
      opt.textContent = v.name + ' (' + v.lang + ')';
      this.dom.selectVoice.appendChild(opt);
    });
  }

  parseDocument(title, rawText) {
    this.currentDoc.title = title || 'Custom Reading';
    this.currentDoc.rawText = rawText.trim().replace(/\r/g, '');
    // Clear stale emotion annotations on new text
    this.sentenceAnnotations = {};
    this.overallMood = null;

    // Invalidate any timestamps/alignment from the previous text
    this.stopSyncLoop();
    this.serverTimestamps = [];
    this.tsToWord = [];
    this.wordToTs = [];
    this.syncTsIdx = -1;

    const rawLines = this.currentDoc.rawText
      .split(/\n+/)
      .map(l => l.trim())
      .filter(l => l.length > 0);

    let globalWordIdx = 0;
    this.currentDoc.lines = rawLines.map((lineStr, lineIdx) => {
      const rawWords = lineStr.split(/\s+/).filter(w => w.length > 0);
      const words = rawWords.map(w => {
        const item = { word: w, globalIndex: globalWordIdx, lineIndex: lineIdx };
        globalWordIdx++;
        return item;
      });

      return { lineIndex: lineIdx, text: lineStr, words: words };
    });

    this.currentDoc.totalWords = globalWordIdx;
    this.currentDoc.totalDurationEst = Math.max(5, Math.round(this.currentDoc.totalWords / 2.5));

    this.dom.metaTitle.textContent = this.currentDoc.title;
    this.dom.metaWordsCount.textContent = this.currentDoc.totalWords + ' words';
    this.dom.metaEstTime.textContent = '~' + this.formatTime(this.currentDoc.totalDurationEst) + ' listen';
    this.dom.playerTitle.textContent = this.currentDoc.title;
    this.dom.playerSubtitle.textContent = 'Ready • ' + this.currentDoc.totalWords + ' words';
    this.dom.timeTotal.textContent = this.formatTime(this.currentDoc.totalDurationEst);
  }

  renderLyrics() {
    this.dom.container.innerHTML = '';

    this.currentDoc.lines.forEach((lineObj, lineIdx) => {
      const lineEl = document.createElement('div');
      lineEl.className = 'lyric-line';
      lineEl.dataset.lineIndex = lineIdx;

      lineObj.words.forEach(wordObj => {
        const wordEl = document.createElement('span');
        wordEl.className = 'lyric-word';
        wordEl.dataset.globalIndex = wordObj.globalIndex;
        wordEl.dataset.lineIndex = lineIdx;

        if (this.bionicMode) {
          wordEl.innerHTML = this.formatBionicWord(wordObj.word);
        } else {
          wordEl.textContent = wordObj.word;
        }

        wordEl.addEventListener('click', (e) => {
          e.stopPropagation();
          this.seekToWord(wordObj.globalIndex);
        });

        lineEl.appendChild(wordEl);
        lineEl.appendChild(document.createTextNode(' '));
      });

      lineEl.addEventListener('click', () => {
        const firstWordIdx = lineObj.words[0]?.globalIndex ?? 0;
        this.seekToWord(firstWordIdx);
      });

      this.dom.container.appendChild(lineEl);
    });

    this.activeLineIdx = -1;
    this.activeWordGlobalIdx = -1;
    this.applyAnnotationClasses();
    this.updateProgressUI(0);
  }

  applyAnnotationClasses() {
    const classes = ['emotion-joy', 'emotion-sadness', 'emotion-anger', 'emotion-fear',
      'emotion-surprise', 'emotion-awe', 'emotion-urgency', 'emotion-contemplative',
      'emotion-melancholy', 'emotion-inspiring', 'emotion-playful', 'emotion-neutral'];
    this.dom.container.querySelectorAll('.lyric-line').forEach((el, idx) => {
      classes.forEach(c => el.classList.remove(c));
      const ann = this.sentenceAnnotations[idx];
      if (ann && ann.emotion) el.classList.add('emotion-' + ann.emotion);
    });
  }

  formatBionicWord(word) {
    const clean = word.replace(/^[^\w]+|[^\w]+$/g, '');
    if (!clean || clean.length <= 1) return word;

    const boldLen = Math.ceil(clean.length * 0.45);
    const prefixMatch = word.match(/^[^\w]+/);
    const prefix = prefixMatch ? prefixMatch[0] : '';
    const suffixMatch = word.match(/[^\w]+$/);
    const suffix = suffixMatch ? suffixMatch[0] : '';

    return prefix + '<span class="bionic-prefix">' + clean.slice(0, boldLen) + '</span>' + clean.slice(boldLen) + suffix;
  }

  highlightWord(globalWordIdx) {
    if (globalWordIdx < 0 || globalWordIdx >= this.currentDoc.totalWords) return;

    const prevWord = this.dom.container.querySelector('.lyric-word.active-word');
    if (prevWord) prevWord.classList.remove('active-word');

    const newWord = this.dom.container.querySelector('.lyric-word[data-global-index="' + globalWordIdx + '"]');
    if (newWord) {
      newWord.classList.add('active-word');
      const targetLineIdx = parseInt(newWord.dataset.lineIndex, 10);
      if (targetLineIdx !== this.activeLineIdx) {
        this.setActiveLine(targetLineIdx);
      }
    }

    this.activeWordGlobalIdx = globalWordIdx;
    const progress = (globalWordIdx + 1) / Math.max(1, this.currentDoc.totalWords);
    this.updateProgressUI(progress);
  }

  setActiveLine(lineIdx) {
    this.activeLineIdx = lineIdx;

    const allLines = this.dom.container.querySelectorAll('.lyric-line');
    allLines.forEach((el, idx) => {
      el.classList.remove('active', 'past');
      if (idx === lineIdx) el.classList.add('active');
      else if (idx < lineIdx) el.classList.add('past');
    });

    const activeEl = this.dom.container.querySelector('.lyric-line[data-line-index="' + lineIdx + '"]');
    if (activeEl && this.autoScrollEnabled) {
      const containerRect = this.dom.container.getBoundingClientRect();
      const lineRect = activeEl.getBoundingClientRect();
      const relativeTop = lineRect.top - containerRect.top + this.dom.container.scrollTop;
      const targetScroll = relativeTop - (containerRect.height * 0.38);

      this.dom.container.scrollTo({
        top: Math.max(0, targetScroll),
        behavior: 'smooth'
      });
    }

    const activeLineObj = this.currentDoc.lines[lineIdx];
    if (activeLineObj) {
      this.dom.playerSubtitle.textContent = 'Line ' + (lineIdx + 1) + ' of ' + this.currentDoc.lines.length + ': "' + activeLineObj.text.slice(0, 48) + '..."';
    }

    // Live emotion annotation: update director banner and apply CSS emotion tint
    const ann = this.sentenceAnnotations[lineIdx];
    if (ann) {
      // Update director banner live
      this.dom.directorMoodLabel.innerHTML = emotionIcon(ann.emotion) +
        ' ' + ann.emotion.charAt(0).toUpperCase() + ann.emotion.slice(1);
      this.dom.directorSpecsLabel.textContent = 'Rate: ' + ann.rate_delta + ' • Pitch: ' + ann.pitch_delta + ' • Intensity: ' + Math.round(ann.intensity * 100) + '%';
      this.dom.directorQuoteLabel.textContent = '"' + ann.note + '"';
      this.dom.directorBanner.classList.remove('hidden');

      // Apply emotion CSS class to active line for subtle ambient tint
      if (activeEl) activeEl.classList.add('emotion-' + ann.emotion);
    }
  }

  togglePlayPause() {
    if (this.isPlaying) this.pause();
    else this.play();
  }

  play() {
    if (this.engine === 'edge-tts' && this.serverOnline) {
      this.playNeuralTTS();
    } else {
      this.playBrowserTTS();
    }
  }

  async playNeuralTTS() {
    if (this.serverAudio.src && this.serverAudio.paused && this.serverAudio.currentTime > 0) {
      this.serverAudio.play();
      this.setPlayingState(true);
      this.startSyncLoop();
      return;
    }

    this.dom.metaStatus.textContent = 'Synthesizing neural speech...';
    this.dom.metaStatus.className = 'meta-tag status-reading';

    try {
      const voice = this.dom.selectVoice.value || 'en-US-ChristopherNeural';
      const ratePercent = Math.round((this.speechRate - 1) * 100);
      const rateStr = (ratePercent >= 0 ? '+' : '') + ratePercent + '%';

      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: this.currentDoc.rawText,
          voice: voice,
          rate: rateStr
        })
      });

      if (!res.ok) throw new Error('Neural TTS synthesis failed');
      const data = await res.json();

      this.serverTimestamps = data.timestamps || [];
      this.buildTimestampAlignment();

      this.serverAudio.src = 'data:' + data.mime + ';base64,' + data.audio_base64;
      // The rate is already baked into the synthesized audio, so don't apply
      // speechRate a second time via playbackRate (that doubled the speed).
      this.serverAudio.playbackRate = 1;
      this.serverAudio.volume = parseFloat(this.dom.volumeSlider.value);

      if (data.duration > 0) {
        this.currentDoc.totalDurationEst = data.duration;
        this.dom.timeTotal.textContent = this.formatTime(Math.round(data.duration));
      }

      this.serverAudio.onended = () => {
        this.stopSyncLoop();
        this.setPlayingState(false);
        this.highlightWord(this.currentDoc.totalWords - 1);
      };

      this.syncTsIdx = -1;
      await this.serverAudio.play();
      this.setPlayingState(true);
      this.startSyncLoop();
    } catch (err) {
      console.warn('Falling back to Web Speech API:', err);
      this.engine = 'browser';
      this.playBrowserTTS();
    }
  }

  /**
   * Aligns edge-tts word boundaries to document words by ordinal position.
   * The old code matched spoken text to `find()` the first word with the same
   * string, so any repeated word (e.g. "the") made the highlight jump back to
   * the top of the document and the read-along appeared frozen/mis-synced.
   */
  buildTimestampAlignment() {
    const clean = (s) => (s || '').toLowerCase().replace(/[^\w]/g, '');
    const allWords = this.currentDoc.lines.flatMap(l => l.words);
    const docClean = allWords.map(w => clean(w.word));

    this.tsToWord = new Array(this.serverTimestamps.length).fill(-1);
    this.wordToTs = new Array(allWords.length).fill(-1);

    let di = 0;
    for (let ti = 0; ti < this.serverTimestamps.length; ti++) {
      const tClean = clean(this.serverTimestamps[ti].text);
      if (!tClean) continue;
      while (di < docClean.length && !docClean[di]) di++;

      let matched = -1;
      if (di < docClean.length && docClean[di] === tClean) {
        matched = di;
        di++;
      } else {
        // Small forward search to tolerate skipped/extra boundary tokens.
        for (let k = 1; k <= 3 && di + k < docClean.length; k++) {
          if (docClean[di + k] === tClean) {
            matched = di + k;
            di += k + 1;
            break;
          }
        }
      }

      if (matched === -1) continue;
      this.tsToWord[ti] = matched;
      this.wordToTs[matched] = ti;
    }
  }

  startSyncLoop() {
    this.stopSyncLoop();
    const tick = () => {
      if (!this.isPlaying || this.engine !== 'edge-tts' || this.serverAudio.paused) {
        this.syncRaf = null;
        return;
      }
      const cur = this.serverAudio.currentTime;
      const ts = this.serverTimestamps;

      // Handle backwards seeks first, then advance the sequential pointer.
      while (this.syncTsIdx >= 0 && ts[this.syncTsIdx].start > cur) this.syncTsIdx--;
      while (this.syncTsIdx + 1 < ts.length && ts[this.syncTsIdx + 1].start <= cur) this.syncTsIdx++;

      const wIdx = this.syncTsIdx >= 0 ? this.tsToWord[this.syncTsIdx] : -1;
      if (wIdx >= 0 && wIdx !== this.activeWordGlobalIdx) this.highlightWord(wIdx);

      this.updateProgressUI(cur / (this.serverAudio.duration || 1));
      this.syncRaf = requestAnimationFrame(tick);
    };
    this.syncRaf = requestAnimationFrame(tick);
  }

  stopSyncLoop() {
    if (this.syncRaf) {
      cancelAnimationFrame(this.syncRaf);
      this.syncRaf = null;
    }
  }

  playBrowserTTS(startFromWordIdx = null) {
    if (this.synth.paused) {
      this.synth.resume();
      this.setPlayingState(true);
      return;
    }

    this.synth.cancel();
    clearInterval(this.activeUtteranceKeepAlive);

    const startIndex = startFromWordIdx !== null ? startFromWordIdx : (this.activeWordGlobalIdx >= 0 ? this.activeWordGlobalIdx : 0);

    const remainingWords = [];
    for (let l = 0; l < this.currentDoc.lines.length; l++) {
      for (let w = 0; w < this.currentDoc.lines[l].words.length; w++) {
        const item = this.currentDoc.lines[l].words[w];
        if (item.globalIndex >= startIndex) remainingWords.push(item);
      }
    }

    if (remainingWords.length === 0) {
      this.seekToWord(0);
      return;
    }

    const spokenText = remainingWords.map(w => w.word).join(' ');
    const utterance = new SpeechSynthesisUtterance(spokenText);

    const voices = this.synth.getVoices();
    const voiceName = this.dom.selectVoice.value;
    const voice = voices.find(v => v.name === voiceName);
    if (voice) utterance.voice = voice;

    // Apply per-line annotation rate if available for starting line
    let lineRate = this.speechRate;
    let linePitch = this.speechPitch;
    const startLineIdx = remainingWords[0]?.lineIndex ?? 0;
    const ann = this.sentenceAnnotations[startLineIdx];
    if (ann) {
      const rateNum = parseInt(ann.rate_delta);
      if (!isNaN(rateNum)) lineRate = Math.max(0.5, Math.min(2.0, this.speechRate + rateNum / 100));
      const pitchNum = parseInt(ann.pitch_delta);
      if (!isNaN(pitchNum)) linePitch = Math.max(0.5, Math.min(2.0, this.speechPitch + pitchNum / 10));
    }

    utterance.rate = lineRate;
    utterance.pitch = linePitch;
    utterance.volume = parseFloat(this.dom.volumeSlider.value);

    utterance.onboundary = (event) => {
      if (event.name === 'word') {
        const textUpToChar = spokenText.slice(0, event.charIndex);
        const wordCountBefore = textUpToChar.trim().length === 0 ? 0 : textUpToChar.trim().split(/\s+/).length;
        const targetGlobalIdx = startIndex + wordCountBefore;
        if (targetGlobalIdx < this.currentDoc.totalWords) {
          this.highlightWord(targetGlobalIdx);
        }
      }
    };

    utterance.onend = () => {
      clearInterval(this.activeUtteranceKeepAlive);
      this.setPlayingState(false);
      this.highlightWord(this.currentDoc.totalWords - 1);
    };

    this.activeUtteranceKeepAlive = setInterval(() => {
      if (this.synth.speaking && !this.synth.paused) {
        this.synth.pause();
        this.synth.resume();
      }
    }, 10000);

    this.currentUtterance = utterance;
    this.synth.speak(utterance);
    this.setPlayingState(true);
    this.highlightWord(startIndex);
  }

  pause() {
    if (this.engine === 'edge-tts' && !this.serverAudio.paused) {
      this.serverAudio.pause();
      this.stopSyncLoop();
    } else {
      this.synth.cancel();
      clearInterval(this.activeUtteranceKeepAlive);
    }
    this.setPlayingState(false);
  }

  seekToWord(globalWordIdx) {
    this.highlightWord(globalWordIdx);
    if (this.isPlaying) {
      if (this.engine === 'edge-tts' && this.serverTimestamps.length > 0) {
        let tsIdx = this.wordToTs[globalWordIdx];
        if (tsIdx == null || tsIdx < 0) {
          for (let k = globalWordIdx; k >= 0; k--) {
            if (this.wordToTs[k] >= 0) { tsIdx = this.wordToTs[k]; break; }
          }
        }
        if (tsIdx >= 0) {
          this.serverAudio.currentTime = Math.max(0, this.serverTimestamps[tsIdx].start - 0.05);
          this.syncTsIdx = tsIdx - 1;
        }
      } else {
        this.playBrowserTTS(globalWordIdx);
      }
    }
  }

  seekToLine(lineIdx) {
    const line = this.currentDoc.lines[lineIdx];
    if (line && line.words.length > 0) {
      this.seekToWord(line.words[0].globalIndex);
    }
  }

  setPlayingState(playing) {
    this.isPlaying = playing;
    if (playing) {
      this.dom.iconPlay.classList.add('hidden');
      this.dom.iconPause.classList.remove('hidden');
      this.dom.metaStatus.textContent = 'Reading now';
      this.dom.metaStatus.className = 'meta-tag status-reading';
      document.body.classList.add('playing');
    } else {
      this.dom.iconPlay.classList.remove('hidden');
      this.dom.iconPause.classList.add('hidden');
      this.dom.metaStatus.textContent = 'Paused';
      this.dom.metaStatus.className = 'meta-tag';
      document.body.classList.remove('playing');
    }
  }

  updateProgressUI(fraction) {
    const clamped = Math.max(0, Math.min(1, fraction));
    const percent = (clamped * 100).toFixed(1) + '%';
    this.dom.scrubberProgress.style.width = percent;
    this.dom.scrubberHandle.style.left = percent;

    const currentSeconds = Math.round(clamped * this.currentDoc.totalDurationEst);
    this.dom.timeCurrent.textContent = this.formatTime(currentSeconds);
  }

  formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return mins + ':' + (secs < 10 ? '0' : '') + secs;
  }

  setHighlightStyle(style) {
    this.highlightStyle = style;
    document.body.classList.remove('highlight-glow', 'highlight-badge', 'highlight-underline', 'highlight-bold-scale');
    document.body.classList.add('highlight-' + style);
    document.querySelectorAll('.style-pill').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.style === style);
    });
  }

  bindEvents() {
    this.dom.btnPlayPause.addEventListener('click', () => this.togglePlayPause());

    this.dom.btnRestart.addEventListener('click', () => {
      this.pause();
      if (this.serverAudio.src) this.serverAudio.currentTime = 0;
      this.seekToWord(0);
      this.play();
    });

    this.dom.btnPrevLine.addEventListener('click', () => {
      this.seekToLine(Math.max(0, this.activeLineIdx - 1));
    });

    this.dom.btnNextLine.addEventListener('click', () => {
      this.seekToLine(Math.min(this.currentDoc.lines.length - 1, this.activeLineIdx + 1));
    });

    this.dom.btnAutoScroll.addEventListener('click', () => {
      this.autoScrollEnabled = !this.autoScrollEnabled;
      this.dom.btnAutoScroll.classList.toggle('active', this.autoScrollEnabled);
    });

    this.dom.btnDirectNow.addEventListener('click', () => this.directWithOllama());
    this.dom.btnReDirect.addEventListener('click', () => this.directWithOllama());
    this.dom.btnDismissDirector.addEventListener('click', () => {
      this.dom.directorBanner.classList.add('hidden');
    });
    this.dom.opCloseBtn.addEventListener('click', () => {
      this.dom.panel.classList.remove('visible');
    });

    this.dom.scrubberBar.addEventListener('click', (e) => {
      const rect = this.dom.scrubberBar.getBoundingClientRect();
      const fraction = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const targetWordIdx = Math.floor(fraction * (this.currentDoc.totalWords - 1));
      this.seekToWord(targetWordIdx);
    });

    window.addEventListener('keydown', (e) => {
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        this.togglePlayPause();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        this.seekToLine(Math.min(this.currentDoc.lines.length - 1, this.activeLineIdx + 1));
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        this.seekToLine(Math.max(0, this.activeLineIdx - 1));
      }
    });

    document.querySelectorAll('.pill-btn[data-sample]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.pill-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const sample = SAMPLES[btn.dataset.sample];
        if (sample) {
          this.pause();
          this.serverAudio.src = '';
          this.parseDocument(sample.title, sample.text);
          this.renderLyrics();
          this.displayDirectorBanner({
            mood: sample.mood,
            rate: '-5%',
            pitch: '+0Hz',
            director_notes: sample.notes
          });
        }
      });
    });

    this.dom.btnSpeed.addEventListener('click', (e) => {
      e.stopPropagation();
      this.dom.speedMenu.classList.toggle('hidden');
    });

    document.querySelectorAll('.speed-opt').forEach(opt => {
      opt.addEventListener('click', () => {
        const speed = parseFloat(opt.dataset.speed);
        this.speechRate = speed;
        this.dom.btnSpeed.textContent = speed.toFixed(speed % 1 === 0 ? 1 : 2) + 'x';
        document.querySelectorAll('.speed-opt').forEach(o => o.classList.remove('active'));
        opt.classList.add('active');
        this.dom.speedMenu.classList.add('hidden');
        if (this.serverAudio.src) this.serverAudio.playbackRate = speed;
        if (this.isPlaying && this.engine === 'browser') {
          this.playBrowserTTS(this.activeWordGlobalIdx);
        }
      });
    });

    document.addEventListener('click', () => {
      this.dom.speedMenu.classList.add('hidden');
      this.dom.themeMenu.classList.remove('show');
    });

    this.dom.volumeSlider.addEventListener('input', (e) => {
      const vol = parseFloat(e.target.value);
      if (this.currentUtterance) this.currentUtterance.volume = vol;
      this.serverAudio.volume = vol;
      this.updateVolumeIcons(vol);
    });

    this.dom.btnMute.addEventListener('click', () => {
      if (this.dom.volumeSlider.value > 0) {
        this.dom.volumeSlider.dataset.prevVal = this.dom.volumeSlider.value;
        this.dom.volumeSlider.value = 0;
      } else {
        this.dom.volumeSlider.value = this.dom.volumeSlider.dataset.prevVal || 1;
      }
      this.dom.volumeSlider.dispatchEvent(new Event('input'));
    });

    this.dom.btnFullscreen.addEventListener('click', () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
      else document.exitFullscreen().catch(() => {});
    });

    this.dom.btnThemeSelector.addEventListener('click', (e) => {
      e.stopPropagation();
      this.dom.themeMenu.classList.toggle('show');
    });

    document.querySelectorAll('.theme-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        document.body.dataset.theme = btn.dataset.theme;
        this.dom.themeMenu.classList.remove('show');
      });
    });

    this.dom.toggleBionic.addEventListener('click', () => {
      this.bionicMode = !this.bionicMode;
      this.dom.toggleBionic.classList.toggle('active', this.bionicMode);
      this.renderLyrics();
    });

    this.dom.toggleSpotlight.addEventListener('click', () => {
      this.spotlightMode = !this.spotlightMode;
      this.dom.toggleSpotlight.classList.toggle('active', this.spotlightMode);
      document.body.classList.toggle('mode-spotlight', this.spotlightMode);
    });

    this.dom.toggleDyslexia.addEventListener('click', () => {
      this.dyslexiaMode = !this.dyslexiaMode;
      this.dom.toggleDyslexia.classList.toggle('active', this.dyslexiaMode);
      document.body.classList.toggle('font-dyslexia', this.dyslexiaMode);
    });

    this.dom.btnOpenTextModal.addEventListener('click', () => {
      this.dom.inputTextTitle.value = this.currentDoc.title;
      this.dom.inputTextBody.value = this.currentDoc.rawText;
      this.updateTextStats();
      this.dom.modalText.classList.remove('hidden');
    });

    this.dom.btnCloseTextModal.addEventListener('click', () => {
      this.dom.modalText.classList.add('hidden');
    });

    this.dom.btnClearText.addEventListener('click', () => {
      this.dom.inputTextBody.value = '';
      this.updateTextStats();
    });

    this.dom.inputTextBody.addEventListener('input', () => this.updateTextStats());

    this.dom.btnApplyText.addEventListener('click', () => {
      const title = this.dom.inputTextTitle.value.trim() || 'Custom Reading';
      const text = this.dom.inputTextBody.value.trim();
      if (!text) return;

      this.pause();
      this.serverAudio.src = '';
      this.parseDocument(title, text);
      this.renderLyrics();
      this.dom.modalText.classList.add('hidden');
    });

    this.dom.btnModalDirect.addEventListener('click', async () => {
      const title = this.dom.inputTextTitle.value.trim() || 'Custom Reading';
      const text = this.dom.inputTextBody.value.trim();
      if (!text) return;

      this.dom.modalText.classList.add('hidden');
      this.pause();
      this.serverAudio.src = '';
      this.parseDocument(title, text);
      this.renderLyrics();
      await this.directWithOllama(text);
      this.play();
    });

    this.dom.btnOpenSettings.addEventListener('click', () => {
      this.checkServer();
      this.checkOllama();
      this.dom.modalSettings.classList.remove('hidden');
    });

    this.dom.btnCloseSettingsModal.addEventListener('click', () => {
      this.dom.modalSettings.classList.add('hidden');
    });

    this.dom.btnSaveSettings.addEventListener('click', () => {
      this.speechPitch = parseFloat(this.dom.inputPitch.value);
      this.speechRate = parseFloat(this.dom.inputRate.value);
      this.dom.btnSpeed.textContent = this.speechRate + 'x';
      this.selectedOllamaModel = this.dom.selectOllamaModel.value;
      this.dom.modalSettings.classList.add('hidden');
    });

    this.dom.cardEngineBrowser.addEventListener('click', () => {
      this.engine = 'browser';
      this.dom.cardEngineBrowser.classList.add('active');
      this.dom.cardEngineEdge.classList.remove('active');
      this.dom.engineBadgeLabel.textContent = 'Web Speech (Offline)';
    });

    this.dom.cardEngineEdge.addEventListener('click', () => {
      this.engine = 'edge-tts';
      this.dom.cardEngineEdge.classList.add('active');
      this.dom.cardEngineBrowser.classList.remove('active');
      this.dom.engineBadgeLabel.textContent = 'Edge-TTS (Local)';
    });

    document.querySelectorAll('.style-pill').forEach(btn => {
      btn.addEventListener('click', () => this.setHighlightStyle(btn.dataset.style));
    });

    this.dom.inputPitch.addEventListener('input', (e) => {
      this.dom.valPitch.textContent = e.target.value;
    });

    this.dom.inputRate.addEventListener('input', (e) => {
      this.dom.valRate.textContent = e.target.value + 'x';
    });

    setTimeout(() => {
      if (this.dom.seekHint) {
        this.dom.seekHint.style.opacity = '0';
        setTimeout(() => this.dom.seekHint.remove(), 600);
      }
    }, 6000);
  }

  updateVolumeIcons(vol) {
    if (vol === 0) {
      this.dom.iconVolHigh.classList.add('hidden');
      this.dom.iconVolMute.classList.remove('hidden');
    } else {
      this.dom.iconVolHigh.classList.remove('hidden');
      this.dom.iconVolMute.classList.add('hidden');
    }
  }

  updateTextStats() {
    const text = this.dom.inputTextBody.value;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const chars = text.length;
    const lines = text.trim() ? text.trim().split(/\n+/).length : 0;
    const estSecs = Math.round(words / 2.5);

    this.dom.statWords.textContent = words + ' words';
    this.dom.statChars.textContent = chars + ' characters';
    this.dom.statSentences.textContent = lines + ' lines';
    this.dom.statEstTime.textContent = '~' + this.formatTime(estSecs) + ' reading time';
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.spotiRead = new SpotiReadApp();
});
