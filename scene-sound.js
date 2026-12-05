const [LetterSound, SleepSound] = (() => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  const base = document.currentScript.src;
  let context;
  function cue(file, volume, fadeIn) {
    const url = new URL(file, base);
    let buffer, playing, revision = 0;
    function prepare() {
      if (!Audio) return;
      try {
        context ??= new Audio();
        // Keep this call inside the real tap to unlock sound on iPhone.
        if (context.state !== 'running') void context.resume().catch(() => {});
        buffer ??= fetch(url).then(response => {
          if (!response.ok) throw new Error('Soundtrack unavailable');
          return response.arrayBuffer();
        }).then(bytes => context.decodeAudioData(bytes)).catch(() => {
          buffer = null;
          return null;
        });
      } catch { /* Leave the visual scenes usable without sound. */ }
    }
    async function enter() {
      const current = ++revision;
      const music = await buffer;
      if (current !== revision || !music || !context || playing) return;
      const source = context.createBufferSource(), gain = context.createGain();
      source.buffer = music;
      source.connect(gain).connect(context.destination);
      const now = context.currentTime;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(volume, now + fadeIn);
      source.onended = () => {
        source.disconnect();
        gain.disconnect();
        if (playing?.source === source) playing = null;
      };
      playing = {source, gain};
      source.start(now);
    }
    function stop(fade = .62) {
      ++revision;
      if (!playing) return;
      const {source, gain} = playing;
      playing = null;
      const now = context.currentTime;
      if (fade > 0) {
        if (typeof gain.gain.cancelAndHoldAtTime === 'function') gain.gain.cancelAndHoldAtTime(now);
        else {
          const value = gain.gain.value;
          gain.gain.cancelScheduledValues(now);
          gain.gain.setValueAtTime(value, now);
        }
        gain.gain.linearRampToValueAtTime(0, now + fade);
      }
      source.stop(now + fade);
    }
    return {prepare, enter, stop};
  }
  return [cue('./there-is-romance-letter.mp3', .32, 1.2), cue('./sleepy-music-box.mp3', .42, .55)];
})();
