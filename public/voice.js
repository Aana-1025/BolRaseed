export function speechProvider(win = window) {
  const Recognition = win.SpeechRecognition || win.webkitSpeechRecognition;
  let recognition;
  let turn = 0;
  let timer;
  let previous;
  let speechTurn = 0;
  let voiceTimer;

  function release() {
    win.clearTimeout(timer);
    recognition = null;
  }

  function abort() {
    const current = recognition;
    turn++;
    release();
    current?.abort();
  }

  function cancel() {
    speechTurn++;
    win.clearTimeout(voiceTimer);
    win.speechSynthesis?.cancel();
  }

  return {
    available: () => Boolean(Recognition && win.isSecureContext),
    start(locale, { onStart, onPartial, onFinal, onError }) {
      const id = ++turn;
      const active = () => id === turn && recognition;
      cancel();
      let finished = false;
      const fail = code => {
        if (!active() || finished) return;
        finished = true;
        abort();
        onError(code);
      };
      try {
        const instance = new Recognition();
        recognition = instance;
        instance.lang = locale;
        instance.continuous = false;
        instance.interimResults = true;
        instance.maxAlternatives = 3;
        instance.onstart = () => { if (active()) onStart(); };
        instance.onresult = event => {
          if (!active() || finished) return;
          const result = event.results[event.resultIndex];
          const words = result[0].transcript.trim();
          if (!result.isFinal) return onPartial(words);
          if (!words) return fail('no-speech');
          finished = true;
          const alternatives = Array.from(result).slice(1).map(alternative => alternative.transcript.trim()).filter(Boolean);
          const confidence = result[0].confidence;
          abort();
          onFinal(words, { alternatives, lowConfidence: confidence > 0 && confidence < 0.45 });
        };
        instance.onnomatch = () => fail('no-speech');
        instance.onerror = event => fail(event.error);
        instance.onend = () => fail('no-speech');
        timer = win.setTimeout(() => fail('no-speech'), 18000);
        instance.start();
      } catch {
        abort();
        onError('audio-capture');
      }
    },
    stop() { recognition?.stop(); },
    abort,
    cancel,
    clear() { previous = undefined; cancel(); abort(); },
    speak(text, locale, playback = {}) {
      abort();
      cancel();
      previous = { text, locale };
      const synthesizer = win.speechSynthesis;
      if (!synthesizer || !win.SpeechSynthesisUtterance) return playback.error?.('unavailable');
      const id = ++speechTurn;
      function queue(voices) {
        if (id !== speechTurn) return;
        win.clearTimeout(voiceTimer);
        const language = locale.toLowerCase();
        const voice = voices.find(candidate => candidate.lang.toLowerCase().replace('_', '-') === language) ??
          voices.find(candidate => candidate.lang.toLowerCase().split(/[-_]/)[0] === language.split('-')[0]);
        if (!voice) return playback.error?.('unavailable');
        const utterance = new win.SpeechSynthesisUtterance(text);
        utterance.lang = locale;
        utterance.voice = voice;
        utterance.rate = locale === 'hi-IN' ? 0.92 : 0.95;
        const finish = error => {
          if (id !== speechTurn) return;
          speechTurn++;
          win.clearTimeout(voiceTimer);
          if (error) playback.error?.(error);
          else playback.end?.();
        };
        utterance.onstart = () => { if (id === speechTurn) playback.start?.(); };
        utterance.onend = () => finish();
        utterance.onerror = () => finish('failed');
        voiceTimer = win.setTimeout(() => { finish('failed'); synthesizer.cancel(); }, Math.max(12000, text.length * 110));
        try { synthesizer.speak(utterance); } catch { finish('failed'); }
      }
      const voices = synthesizer.getVoices();
      if (voices.length) queue(voices);
      else {
        // Some browsers initially return an empty list while voices are enumerated.
        synthesizer.addEventListener('voiceschanged', () => queue(synthesizer.getVoices()), { once: true });
        voiceTimer = win.setTimeout(() => {
          if (id !== speechTurn) return;
          const loaded = synthesizer.getVoices();
          if (loaded.length) queue(loaded);
          else { speechTurn++; playback.error?.('unavailable'); }
        }, 1000);
      }
    },
    replay(playback) {
      if (previous) this.speak(previous.text, previous.locale, playback);
    }
  };
}
