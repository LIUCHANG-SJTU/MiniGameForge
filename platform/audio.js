const fs = require('node:fs');
const path = require('node:path');

const sounds = { tap: [510], merge: [523, 659, 784], win: [523, 659, 784, 1047], lose: [330, 247] };

module.exports = function writeSounds(directory) {
  fs.mkdirSync(directory, { recursive: true });
  const rate = 22050;
  const burst = 0.15;
  for (const [name, frequencies] of Object.entries(sounds)) {
    const length = Math.ceil(rate * ((frequencies.length - 1) * 0.09 + burst));
    const data = Buffer.alloc(44 + length * 2);
    data.write('RIFF', 0);
    data.writeUInt32LE(data.length - 8, 4);
    data.write('WAVEfmt ', 8);
    data.writeUInt32LE(16, 16);
    data.writeUInt16LE(1, 20);
    data.writeUInt16LE(1, 22);
    data.writeUInt32LE(rate, 24);
    data.writeUInt32LE(rate * 2, 28);
    data.writeUInt16LE(2, 32);
    data.writeUInt16LE(16, 34);
    data.write('data', 36);
    data.writeUInt32LE(length * 2, 40);
    for (let i = 0; i < length; i++) {
      const time = i / rate;
      const signal = frequencies.reduce((sum, frequency, index) => {
        const t = time - index * 0.09;
        if (t < 0 || t >= burst) return sum;
        return sum + Math.sin(2 * Math.PI * frequency * t) * Math.sin(Math.PI * t / burst) ** 2;
      }, 0);
      data.writeInt16LE(Math.round(signal * 3400), 44 + i * 2);
    }
    fs.writeFileSync(path.join(directory, name + '.wav'), data);
  }
};
