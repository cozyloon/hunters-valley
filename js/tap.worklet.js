// Takes the microphone in small pieces and makes each one fit for the line: 16,000 values a second, 120 ms at a time.
class Tap extends AudioWorkletProcessor {
  constructor() { super(); this.step = sampleRate / 16000; this.at = 0; this.sum = 0; this.n = 0; this.out = new Float32Array(1920); this.i = 0; }
  process([input]) {
    const d = input && input[0]; if (!d) return true;
    for (const v of d) { this.sum += v; this.n++; if ((this.at += 1) >= this.step) { this.at -= this.step; this.out[this.i++] = this.sum / this.n; this.sum = this.n = 0; if (this.i === 1920) { this.port.postMessage(this.out); this.i = 0; } } }
    return true;
  }
}
registerProcessor('tap', Tap);
