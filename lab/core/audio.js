let rig = null;
let muted = false;
let compressorWasOn = false;
let lockedWasOn = false;
function noiseBuffer(ctx) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}
function loopNoise(ctx, dest, frequency, q) {
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(ctx);
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = frequency;
  filter.Q.value = q;
  source.connect(filter);
  filter.connect(dest);
  source.start();
}
function compressorVoice(ctx, dest) {
  const mix = ctx.createGain();
  mix.gain.value = 1;
  mix.connect(dest);
  const partials = [
    [46, 0.62, "sine"],
    [92, 0.24, "triangle"],
    [138, 0.12, "sine"],
    [230, 0.18, "sine"],
    [322, 0.09, "sine"]
  ];
  for (const [frequency, level, type] of partials) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = frequency;
    const gain = ctx.createGain();
    gain.gain.value = level;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 380;
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(mix);
    osc.start();
  }
  loopNoise(ctx, mix, 68, 0.65);
  const wobble = ctx.createOscillator();
  wobble.frequency.value = 0.55;
  const depth = ctx.createGain();
  depth.gain.value = 0.07;
  wobble.connect(depth);
  depth.connect(mix.gain);
  wobble.start();
}
function hum(ctx, dest, frequency, type = "sawtooth") {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.value = frequency;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = frequency * 4;
  osc.connect(filter);
  filter.connect(dest);
  osc.start();
  return osc;
}
export function unlockAudio() {
  if (typeof window === "undefined") return;
  if (!rig || rig.ctx.state === "closed") {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.7;
    master.connect(ctx.destination);
    const inducer = ctx.createGain();
    const blower = ctx.createGain();
    const compressor = ctx.createGain();
    const fan = ctx.createGain();
    const flame = ctx.createGain();
    const locked = ctx.createGain();
    for (const node of [inducer, blower, compressor, fan, flame, locked]) {
      node.gain.value = 0;
      node.connect(master);
    }
    loopNoise(ctx, inducer, 420, 0.8);
    hum(ctx, inducer, 92);
    loopNoise(ctx, blower, 180, 0.6);
    hum(ctx, blower, 58);
    loopNoise(ctx, blower, 860, 0.62);
    compressorVoice(ctx, compressor);
    loopNoise(ctx, fan, 260, 0.32);
    loopNoise(ctx, fan, 620, 0.5);
    loopNoise(ctx, fan, 1280, 0.85);
    loopNoise(ctx, flame, 520, 0.5);
    loopNoise(ctx, locked, 70, 0.55);
    hum(ctx, locked, 60, "square");
    hum(ctx, locked, 120, "sawtooth");
    rig = { ctx, master, inducer, blower, compressor, fan, flame, locked };
  }
  // Safari may report "interrupted" after a phone call or app switch.
  if (rig.ctx.state !== "running") rig.ctx.resume().catch(() => {});
  return rig.ctx;
}
export function setMuted(next) {
  muted = next;
  if (rig) rig.master.gain.setTargetAtTime(muted ? 0 : 0.7, rig.ctx.currentTime, 0.03);
}
export function isMuted() {
  return muted;
}
function ramp(node, value, tau) {
  if (!rig) return;
  node.gain.setTargetAtTime(value, rig.ctx.currentTime, tau);
}
export function syncEquipmentSound(state) {
  if (!rig) return;
  if (muted) {
    ramp(rig.inducer, 0, 0.05);
    ramp(rig.blower, 0, 0.05);
    ramp(rig.compressor, 0, 0.05);
    ramp(rig.fan, 0, 0.05);
    ramp(rig.flame, 0, 0.05);
    ramp(rig.locked, 0, 0.05);
    compressorWasOn = Boolean(state.compressor);
    lockedWasOn = Boolean(state.compressorLocked);
    return;
  }
  ramp(rig.inducer, state.inducer ? 0.085 : 0, state.inducer ? 0.12 : 0.28);
  ramp(rig.blower, state.blower ? 0.095 : 0, state.blower ? 0.35 : 0.7);
  ramp(rig.fan, state.fan ? 0.14 : 0, state.fan ? 0.55 : 1.25);
  ramp(rig.flame, state.flame ? 0.115 : 0, state.flame ? 0.08 : 0.05);
  const locked = Boolean(state.compressorLocked || state.stalled);
  const running = Boolean(state.compressor) && !state.compressorLocked;
  if (running && !compressorWasOn) playCompressorStart();
  if (locked && !lockedWasOn) playLockedBuzz();
  ramp(rig.compressor, running ? 0.135 : 0, running ? 0.22 : 0.4);
  ramp(rig.locked, locked ? 0.09 : 0, locked ? 0.06 : 0.22);
  compressorWasOn = running;
  lockedWasOn = locked;
}
function tone(frequency, duration, type, gainValue) {
  if (!rig || muted) return;
  const osc = rig.ctx.createOscillator();
  const gain = rig.ctx.createGain();
  osc.type = type;
  osc.frequency.value = frequency;
  gain.gain.value = gainValue;
  osc.connect(gain);
  gain.connect(rig.master);
  const now = rig.ctx.currentTime;
  gain.gain.setValueAtTime(gainValue, now);
  gain.gain.exponentialRampToValueAtTime(1e-4, now + duration);
  osc.start(now);
  osc.stop(now + duration);
}
export function playClick() {
  tone(180, 0.05, "square", 0.05);
  tone(90, 0.08, "triangle", 0.04);
}
export function playContactor(closed) {
  if (!rig || muted) return;
  const now = rig.ctx.currentTime;
  const source = rig.ctx.createBufferSource();
  source.buffer = noiseBuffer(rig.ctx);
  const filter = rig.ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = closed ? 420 : 280;
  const gain = rig.ctx.createGain();
  gain.gain.setValueAtTime(closed ? 0.22 : 0.12, now);
  gain.gain.exponentialRampToValueAtTime(1e-4, now + (closed ? 0.09 : 0.06));
  source.connect(filter);
  filter.connect(gain);
  gain.connect(rig.master);
  source.start(now);
  source.stop(now + 0.1);
  tone(closed ? 78 : 62, 0.11, "triangle", closed ? 0.1 : 0.05);
  tone(closed ? 156 : 118, 0.05, "square", closed ? 0.035 : 0.02);
}
function playCompressorStart() {
  if (!rig || muted) return;
  const now = rig.ctx.currentTime;
  const osc = rig.ctx.createOscillator();
  const gain = rig.ctx.createGain();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(38, now);
  osc.frequency.exponentialRampToValueAtTime(52, now + 0.35);
  gain.gain.setValueAtTime(1e-4, now);
  gain.gain.exponentialRampToValueAtTime(0.09, now + 0.08);
  gain.gain.exponentialRampToValueAtTime(1e-4, now + 0.55);
  osc.connect(gain);
  gain.connect(rig.master);
  osc.start(now);
  osc.stop(now + 0.56);
}
function playLockedBuzz() {
  if (!rig || muted) return;
  tone(60, 0.35, "square", 0.05);
  tone(120, 0.28, "sawtooth", 0.03);
}
export function playWhoosh() {
  if (!rig || muted) return;
  const source = rig.ctx.createBufferSource();
  source.buffer = noiseBuffer(rig.ctx);
  const filter = rig.ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 700;
  const gain = rig.ctx.createGain();
  const now = rig.ctx.currentTime;
  gain.gain.setValueAtTime(1e-4, now);
  gain.gain.exponentialRampToValueAtTime(0.12, now + 0.04);
  gain.gain.exponentialRampToValueAtTime(1e-4, now + 0.45);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(rig.master);
  source.start(now);
  source.stop(now + 0.5);
}
export function playBeep() {
  tone(2100, 0.12, "square", 0.04);
}
