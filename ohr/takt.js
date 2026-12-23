// Reicht Mikrofondaten in kleinen Paketen weiter.
class Takt extends AudioWorkletProcessor {
  constructor() { super(); this.b = new Float32Array(2048); this.n = 0; }
  process(ein) {
    const k = ein[0] && ein[0][0]; if (!k) return true;
    for (let i = 0; i < k.length; i++) { this.b[this.n++] = k[i]; if (this.n === this.b.length) { this.port.postMessage(this.b); this.b = new Float32Array(2048); this.n = 0; } }
    return true;
  }
}
registerProcessor('takt', Takt);
