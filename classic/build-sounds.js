// sound-candidates/*.mp3 를 sounds.js 로 묶는다. (더블클릭으로 연 페이지는 mp3를 직접 읽지 못함)
// 실행: node build-sounds.js
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'sound-candidates');
const out = {};
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.mp3')).sort())
  out[f.slice(0, -4)] = fs.readFileSync(path.join(dir, f)).toString('base64');
fs.writeFileSync(path.join(__dirname, 'sounds.js'), 'globalThis.SOUNDS = ' + JSON.stringify(out) + ';\n');
console.log(Object.keys(out).join(', '));
