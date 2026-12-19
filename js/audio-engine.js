window.AetherAudio = (function () {
  const EQ_FREQS = [60, 230, 910, 3600, 14000];
  const EQ_TYPES = ['lowshelf', 'peaking', 'peaking', 'peaking', 'highshelf'];

  let ctx = null;
  let preBus = null;
  let eqFilters = [];
  let masterFilter = null;
  let delayNode = null;
  let delayFeedback = null;
  let delayWet = null;
  let masterGain = null;
  let compressor = null;
  let analyser = null;

  // Local file HTMLAudioElement
  let audioEl = null;
  let mediaSource = null;

  // Noise buffer for snares & hi-hats
  let noiseBuffer = null;

  // State
  let currentTrack = null;
  let isPlaying = false;
  let volume = 0.78;
  let isMuted = false;
  let playbackSpeed = 1.0;
  let filterCutoff = 18000;
  let delayMix = 0.22;
  let eqGains = [0, 0, 0, 0, 0];

  // Synth sequencer state
  let schedulerTimer = null;
  let nextStepTime = 0;
  let currentStep = 0;
  let synthElapsed = 0;
  let lastTickPerf = 0;
  let rafTimeLoop = null;

  let onEndedCallback = null;
  let onTimeUpdateCallback = null;
  let onErrorCallback = null;

  function usesMediaElement(track) {
    return Boolean(track && (track.isLocal || track.isRemote));
  }

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    ctx = new AudioCtx();

    preBus = ctx.createGain();
    preBus.gain.value = 0.9;

    // 5-band EQ
    eqFilters = EQ_FREQS.map((freq, idx) => {
      const f = ctx.createBiquadFilter();
      f.type = EQ_TYPES[idx];
      f.frequency.value = freq;
      f.Q.value = 1.1;
      f.gain.value = eqGains[idx];
      return f;
    });

    for (let i = 0; i < eqFilters.length - 1; i++) {
      eqFilters[i].connect(eqFilters[i + 1]);
    }

    masterFilter = ctx.createBiquadFilter();
    masterFilter.type = 'lowpass';
    masterFilter.frequency.value = filterCutoff;
    masterFilter.Q.value = 0.7;

    // Warm spatial delay
    delayNode = ctx.createDelay(1.0);
    delayNode.delayTime.value = 0.34;
    delayFeedback = ctx.createGain();
    delayFeedback.gain.value = 0.34;
    const delayTone = ctx.createBiquadFilter();
    delayTone.type = 'lowpass';
    delayTone.frequency.value = 2400;
    delayWet = ctx.createGain();
    delayWet.gain.value = delayMix;

    masterGain = ctx.createGain();
    masterGain.gain.value = isMuted ? 0 : volume;

    compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.005;
    compressor.release.value = 0.18;

    analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.82;

    // Wire graph
    preBus.connect(eqFilters[0]);
    eqFilters[eqFilters.length - 1].connect(masterFilter);

    // Dry
    masterFilter.connect(masterGain);

    // Wet Delay
    masterFilter.connect(delayNode);
    delayNode.connect(delayTone);
    delayTone.connect(delayFeedback);
    delayFeedback.connect(delayNode);
    delayTone.connect(delayWet);
    delayWet.connect(masterGain);

    masterGain.connect(compressor);
    compressor.connect(analyser);
    analyser.connect(ctx.destination);

    // Build reusable noise buffer
    const bufferSize = ctx.sampleRate * 1.5;
    noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    // Persistent HTMLAudioElement for uploaded local files & remote streams
    audioEl = new Audio();
    audioEl.crossOrigin = 'anonymous';
    audioEl.addEventListener('ended', () => {
      if (usesMediaElement(currentTrack) && !currentTrack.isLive) {
        isPlaying = false;
        if (onEndedCallback) onEndedCallback();
      }
    });
    audioEl.addEventListener('error', () => {
      if (usesMediaElement(currentTrack)) {
        isPlaying = false;
        if (onErrorCallback) onErrorCallback();
      }
    });
    mediaSource = ctx.createMediaElementSource(audioEl);
    mediaSource.connect(preBus);
  }

  // --- Synth Instruments ---
  function triggerKick(time, style) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';

    const startFreq = style === 'techno' ? 155 : style === 'lofi' ? 110 : 135;
    const endFreq = style === 'lofi' ? 42 : 36;
    const decay = style === 'techno' ? 0.32 : style === 'lofi' ? 0.24 : 0.28;

    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(endFreq, time + 0.085);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(style === 'lofi' ? 0.62 : 0.85, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, time + decay);

    osc.connect(gain);
    gain.connect(preBus);
    osc.start(time);
    osc.stop(time + decay + 0.02);
  }

  function triggerSnare(time, style) {
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = style === 'lofi' ? 'lowpass' : 'bandpass';
    filter.frequency.value = style === 'lofi' ? 1600 : 2100;
    filter.Q.value = 0.8;

    const gain = ctx.createGain();
    const dur = style === 'synthwave' ? 0.22 : 0.14;
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(style === 'lofi' ? 0.22 : 0.34, time + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(preBus);
    noise.start(time);
    noise.stop(time + dur + 0.02);

    // Body snap
    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(185, time);
    body.frequency.exponentialRampToValueAtTime(95, time + 0.07);
    bodyGain.gain.setValueAtTime(0.24, time);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, time + 0.09);
    body.connect(bodyGain);
    bodyGain.connect(preBus);
    body.start(time);
    body.stop(time + 0.1);
  }

  function triggerHat(time, open, style) {
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = style === 'lofi' ? 5200 : 7200;

    const gain = ctx.createGain();
    const dur = open ? 0.14 : 0.045;
    const peak = open ? 0.13 : 0.08;
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    noise.connect(hp);
    hp.connect(gain);
    gain.connect(preBus);
    noise.start(time);
    noise.stop(time + dur + 0.01);
  }

  function triggerBass(time, midi, dur, synth) {
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    const freq = midiToFreq(midi);
    osc.type = synth.bassType || 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(synth.cutoff * 0.75, 1100), time);
    filter.frequency.exponentialRampToValueAtTime(220, time + dur);
    filter.Q.value = 3.2;

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.28, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    gain.connect(preBus);

    osc.start(time);
    sub.start(time);
    osc.stop(time + dur + 0.02);
    sub.stop(time + dur + 0.02);
  }

  function triggerPadChord(time, chordNotes, dur, synth) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(synth.cutoff * 0.55, time);
    filter.frequency.linearRampToValueAtTime(synth.cutoff, time + dur * 0.45);
    filter.frequency.linearRampToValueAtTime(synth.cutoff * 0.5, time + dur);

    const chordGain = ctx.createGain();
    chordGain.gain.setValueAtTime(0.001, time);
    chordGain.gain.linearRampToValueAtTime(0.11, time + Math.min(0.45, dur * 0.3));
    chordGain.gain.setValueAtTime(0.095, time + dur * 0.7);
    chordGain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    filter.connect(chordGain);
    chordGain.connect(preBus);

    chordNotes.forEach((midi) => {
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      oscA.type = synth.padType || 'sawtooth';
      oscB.type = synth.padType || 'sawtooth';
      const f = midiToFreq(midi);
      oscA.frequency.setValueAtTime(f, time);
      oscB.frequency.setValueAtTime(f, time);
      oscA.detune.value = -7;
      oscB.detune.value = 7;

      oscA.connect(filter);
      oscB.connect(filter);
      oscA.start(time);
      oscB.start(time);
      oscA.stop(time + dur + 0.05);
      oscB.stop(time + dur + 0.05);
    });
  }

  function triggerArp(time, midi, dur, synth) {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = synth.leadType || 'triangle';
    osc.frequency.setValueAtTime(midiToFreq(midi + 12), time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(synth.cutoff * 1.4, time);
    filter.frequency.exponentialRampToValueAtTime(480, time + dur);
    filter.Q.value = 1.8;

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.13, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(preBus);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  function scheduleStep(stepIndex, time) {
    if (!currentTrack || usesMediaElement(currentTrack)) return;
    const synth = currentTrack.synth;
    const stepInBar = stepIndex % 16;
    const barIndex = Math.floor(stepIndex / 16);
    const chordIdx = barIndex % synth.chords.length;
    const chord = synth.chords[chordIdx];

    const effectiveBpm = currentTrack.bpm * playbackSpeed;
    const stepDur = 60 / effectiveBpm / 4; // 16th note

    // Arrangement dynamics (16-bar phrase cycle)
    const sectionBar = barIndex % 16;
    const isBreakdown = sectionBar >= 12 && sectionBar <= 13;
    const isIntro = barIndex < 1;

    // Chord pad on start of every bar
    if (stepInBar === 0) {
      triggerPadChord(time, chord, stepDur * 15.5, synth);
    }

    // Drums by genre style
    const dStyle = synth.drumStyle;
    if (dStyle !== 'ambient' && !isBreakdown) {
      if (dStyle === 'techno' || dStyle === 'house') {
        if (stepInBar % 4 === 0) triggerKick(time, dStyle);
        if (stepInBar === 4 || stepInBar === 12) triggerSnare(time, dStyle);
        if (stepInBar % 4 === 2) triggerHat(time, true, dStyle);
        else if (stepInBar % 2 === 1 && !isIntro) triggerHat(time, false, dStyle);
      } else if (dStyle === 'synthwave') {
        if (stepInBar === 0 || stepInBar === 8 || stepInBar === 10) triggerKick(time, dStyle);
        if (stepInBar === 4 || stepInBar === 12) triggerSnare(time, dStyle);
        if (stepInBar % 2 === 0) triggerHat(time, stepInBar === 14, dStyle);
      } else if (dStyle === 'lofi') {
        if (stepInBar === 0 || stepInBar === 7 || stepInBar === 10) triggerKick(time, dStyle);
        if (stepInBar === 4 || stepInBar === 12) triggerSnare(time, dStyle);
        if (stepInBar % 2 === 0) triggerHat(time, false, dStyle);
      }
    } else if (dStyle === 'ambient' && stepInBar === 0) {
      triggerKick(time, 'lofi');
    }

    // Bassline
    if (!isIntro && synth.bassPattern[stepInBar]) {
      const rootMidi = chord[0] + (synth.bassRootOffset || -12);
      triggerBass(time, rootMidi, stepDur * 1.4, synth);
    }

    // Arpeggio / Melody
    const arpDegree = synth.arpPattern[stepInBar];
    if (arpDegree >= 0) {
      const noteMidi = chord[arpDegree % chord.length];
      triggerArp(time, noteMidi, stepDur * 1.65, synth);
    }
  }

  function runScheduler() {
    if (!isPlaying || !ctx || !currentTrack || usesMediaElement(currentTrack)) return;
    const effectiveBpm = currentTrack.bpm * playbackSpeed;
    const stepDur = 60 / effectiveBpm / 4;

    while (nextStepTime < ctx.currentTime + 0.14) {
      scheduleStep(currentStep, nextStepTime);
      nextStepTime += stepDur;
      currentStep++;
    }
  }

  function startTimeLoop() {
    cancelAnimationFrame(rafTimeLoop);
    lastTickPerf = performance.now();

    function tick(now) {
      if (!isPlaying) return;
      const dt = (now - lastTickPerf) / 1000;
      lastTickPerf = now;

      if (currentTrack) {
        if (usesMediaElement(currentTrack) && audioEl) {
          const rawDur = Number.isFinite(audioEl.duration) ? audioEl.duration : (currentTrack.duration || 0);
          if (onTimeUpdateCallback) {
            onTimeUpdateCallback(audioEl.currentTime || 0, currentTrack.isLive ? 0 : rawDur);
          }
        } else {
          synthElapsed += dt * playbackSpeed;
          if (synthElapsed >= currentTrack.duration) {
            synthElapsed = currentTrack.duration;
            pause();
            if (onEndedCallback) onEndedCallback();
            return;
          }
          if (onTimeUpdateCallback) {
            onTimeUpdateCallback(synthElapsed, currentTrack.duration);
          }
        }
      }
      rafTimeLoop = requestAnimationFrame(tick);
    }
    rafTimeLoop = requestAnimationFrame(tick);
  }

  function loadTrack(track, autoPlay = false) {
    const wasPlaying = isPlaying;
    stopInternal();
    currentTrack = track;
    synthElapsed = 0;
    currentStep = 0;

    if (usesMediaElement(track)) {
      ensureContext();
      audioEl.src = track.streamUrl || track.url;
      audioEl.playbackRate = playbackSpeed;
      audioEl.load();
    }

    if (onTimeUpdateCallback) {
      onTimeUpdateCallback(0, track.duration || 0);
    }

    if (autoPlay || wasPlaying) {
      play();
    }
  }

  function stopInternal() {
    isPlaying = false;
    clearInterval(schedulerTimer);
    schedulerTimer = null;
    cancelAnimationFrame(rafTimeLoop);
    if (audioEl && !audioEl.paused) {
      audioEl.pause();
    }
  }

  function play() {
    if (!currentTrack) return;
    ensureContext();
    isPlaying = true;

    if (usesMediaElement(currentTrack)) {
      audioEl.playbackRate = playbackSpeed;
      audioEl.play().catch(() => {
        if (onErrorCallback) onErrorCallback();
      });
    } else {
      nextStepTime = ctx.currentTime + 0.05;
      clearInterval(schedulerTimer);
      schedulerTimer = setInterval(runScheduler, 25);
    }
    startTimeLoop();
  }

  function pause() {
    isPlaying = false;
    clearInterval(schedulerTimer);
    schedulerTimer = null;
    cancelAnimationFrame(rafTimeLoop);
    if (audioEl && !audioEl.paused) {
      audioEl.pause();
    }
  }

  function toggle() {
    if (isPlaying) pause();
    else play();
    return isPlaying;
  }

  function seek(seconds) {
    if (!currentTrack || currentTrack.isLive) return;
    if (usesMediaElement(currentTrack) && audioEl) {
      const dur = Number.isFinite(audioEl.duration) ? audioEl.duration : currentTrack.duration;
      audioEl.currentTime = Math.max(0, Math.min(seconds, dur));
      if (onTimeUpdateCallback) {
        onTimeUpdateCallback(audioEl.currentTime, dur);
      }
    } else {
      synthElapsed = Math.max(0, Math.min(seconds, currentTrack.duration));
      const effectiveBpm = currentTrack.bpm * playbackSpeed;
      const stepDur = 60 / effectiveBpm / 4;
      currentStep = Math.floor(synthElapsed / stepDur);
      if (onTimeUpdateCallback) {
        onTimeUpdateCallback(synthElapsed, currentTrack.duration);
      }
    }
  }

  function setVolume(val) {
    volume = Math.max(0, Math.min(1, val));
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(isMuted ? 0 : volume, ctx.currentTime, 0.02);
    }
  }

  function setMuted(muted) {
    isMuted = muted;
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(isMuted ? 0 : volume, ctx.currentTime, 0.02);
    }
  }

  function setEqBand(index, db) {
    eqGains[index] = db;
    if (eqFilters[index] && ctx) {
      eqFilters[index].gain.setTargetAtTime(db, ctx.currentTime, 0.03);
    }
  }

  function setFilterCutoff(hz) {
    filterCutoff = hz;
    if (masterFilter && ctx) {
      masterFilter.frequency.setTargetAtTime(hz, ctx.currentTime, 0.03);
    }
  }

  function setDelayMix(amount) {
    delayMix = amount;
    if (delayWet && ctx) {
      delayWet.gain.setTargetAtTime(amount, ctx.currentTime, 0.03);
    }
  }

  function setPlaybackSpeed(rate) {
    playbackSpeed = rate;
    if (audioEl) {
      audioEl.playbackRate = rate;
    }
  }

  function getAnalyserData(freqData, timeData) {
    if (!analyser || !isPlaying) {
      return 0;
    }
    if (freqData) analyser.getByteFrequencyData(freqData);
    if (timeData) analyser.getByteTimeDomainData(timeData);

    if (freqData) {
      let bassSum = 0;
      for (let i = 0; i < 10; i++) bassSum += freqData[i];
      return bassSum / (10 * 255);
    }
    return 0;
  }

  function getTimeState() {
    if (!currentTrack) return { currentTime: 0, duration: 0, isPlaying: false };
    const mediaDur = audioEl && Number.isFinite(audioEl.duration) ? audioEl.duration : (currentTrack.duration || 0);
    const dur = usesMediaElement(currentTrack) ? (currentTrack.isLive ? 0 : mediaDur) : currentTrack.duration;
    const cur = usesMediaElement(currentTrack) && audioEl ? (audioEl.currentTime || 0) : synthElapsed;
    return { currentTime: cur, duration: dur, isPlaying };
  }

  return {
    loadTrack,
    play,
    pause,
    toggle,
    seek,
    setVolume,
    setMuted,
    setEqBand,
    setFilterCutoff,
    setDelayMix,
    setPlaybackSpeed,
    getAnalyserData,
    getTimeState,
    getIsPlaying: () => isPlaying,
    getBinCount: () => (analyser ? analyser.frequencyBinCount : 256),
    onEnded: (cb) => { onEndedCallback = cb; },
    onTimeUpdate: (cb) => { onTimeUpdateCallback = cb; },
    onError: (cb) => { onErrorCallback = cb; },
    EQ_FREQS
  };
})();
