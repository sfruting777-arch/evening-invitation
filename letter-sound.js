const LetterSound = (() => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  const url = new URL('./there-is-romance-letter.mp3', document.currentScript.src);
  let context, buffer, source, gain, active = false;
  function prepare() {
    if (!Audio) return;
    try {
      context ??= new Audio();
      // iOS Safari requires unlocking the context directly inside the Wake tap.
      void context.resume().catch(() => {});
      buffer ??= fetch(url).then(response => {
        if (!response.ok) throw new Error('Letter soundtrack unavailable');
        return response.arrayBuffer();
      }).then(bytes => context.decodeAudioData(bytes)).catch(() => {
        buffer = null;
        return null;
      });
    } catch { /* The letter still works without music. */ }
  }
  async function enter() {
    active = true;
    const music = await buffer;
    if (!active || !music || !context || source) return;
    source = context.createBufferSource();
    gain = context.createGain();
    source.buffer = music;
    source.connect(gain).connect(context.destination);
    source.onended = () => {
      source?.disconnect();
      gain?.disconnect();
      source = gain = null;
    };
    const now = context.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(.32, now + 1.2);
    source.start(now);
  }
  function stop(fade = .62) {
    active = false;
    if (!source) return;
    const now = context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(0, now + fade);
    source.stop(now + fade);
  }
  return {prepare, enter, stop};
})();
