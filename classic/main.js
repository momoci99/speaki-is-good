(function () {
  const $ = id => document.getElementById(id);
  const cv = $('cv'), g = cv.getContext('2d');
  const HUD = 34;

  // ---------- 그림 ----------
  let picture = placeholder();
  let sheet = null; // 화면 크기에 맞춰 그려둔 완성본. 여기서 세로 조각을 떼어 쓴다.

  function placeholder() {
    const c = document.createElement('canvas');
    c.width = 1280; c.height = 720;
    const p = c.getContext('2d');
    const oval = (x, y, rx, ry, fill) => {
      p.beginPath(); p.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      p.fillStyle = fill; p.fill();
    };
    const bg = p.createLinearGradient(0, 0, 1280, 0);
    bg.addColorStop(0, '#ffe3ea'); bg.addColorStop(1, '#cfe6ff');
    p.fillStyle = bg; p.fillRect(0, 0, 1280, 720);
    oval(640, 390, 480, 300, '#6b4a52');
    oval(640, 390, 468, 288, '#fff6ee');
    oval(300, 470, 105, 65, '#ffa3ad');
    oval(980, 470, 105, 65, '#ffa3ad');
    for (const x of [440, 840]) {
      oval(x, 350, 62, 76, '#3b2a30');
      oval(x - 18, 322, 22, 26, '#fff');
      oval(x + 22, 378, 12, 14, '#fff');
      oval(x + 40, 440, 18, 24, '#a9dcff');
    }
    oval(640, 500, 72, 62, '#6b4a52');
    oval(640, 512, 56, 44, '#f0707f');
    p.fillStyle = '#6b4a52'; p.font = 'bold 30px sans-serif'; p.textAlign = 'center';
    p.fillText('임시 볼따구 · 스피키 그림을 끌어다 놓으세요', 640, 55);
    return c;
  }

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    cv.width = Math.max(1, Math.round(cv.clientWidth * dpr));
    cv.height = Math.max(1, Math.round(cv.clientHeight * dpr));
    const top = HUD * dpr;
    sheet = document.createElement('canvas');
    sheet.width = cv.width;
    sheet.height = Math.max(1, Math.round(cv.height - top));
    const s = sheet.getContext('2d');
    s.fillStyle = '#fff'; s.fillRect(0, 0, sheet.width, sheet.height);
    // 여백 조각은 정렬돼도 티가 안 나므로, 비율을 무시하고 화면을 꽉 채운다.
    s.drawImage(picture, 0, 0, sheet.width, sheet.height);
  }

  function loadPicture(src) {
    const im = new Image();
    im.onload = () => { picture = im; resize(); };
    im.src = src;
  }

  // ---------- 소리 ----------
  const sounds = Object.entries(globalThis.SOUNDS || {}).map(([name, b64]) => ({ name, b64 }));
  let ac = null, master = null, clip = null, lastBlip = 0, full = null;

  function fillSounds(selected) {
    $('sound').innerHTML = '';
    sounds.forEach((s, i) => $('sound').add(new Option(s.name, i)));
    $('sound').add(new Option('삑삑음', 'beep'));
    $('sound').value = selected;
  }

  function initAudio() {
    if (ac) return;
    ac = new AudioContext();
    master = ac.createGain();
    master.gain.value = $('vol').value / 100;
    master.connect(ac.destination);
  }

  async function chooseSound() {
    stopFull();
    const s = sounds[$('sound').value];
    clip = null;
    if (!s || !ac) return;
    try {
      if (!s.clip) {
        const bytes = s.bytes || Uint8Array.from(atob(s.b64), c => c.charCodeAt(0)).buffer;
        s.clip = trim(await ac.decodeAudioData(bytes.slice(0)));
      }
      if (sounds[$('sound').value] === s) clip = s.clip;
    } catch (e) {
      alert(`"${s.name}" 소리를 읽지 못했어요.`);
    }
  }

  // 앞뒤 무음을 빼야 조각마다 소리가 난다.
  function trim(buf) {
    const d = buf.getChannelData(0);
    let a = 0, b = d.length - 1;
    while (a < b && Math.abs(d[a]) < 0.02) a++;
    while (b > a && Math.abs(d[b]) < 0.02) b--;
    if (a >= b) return { buf, from: 0, len: buf.duration };
    return { buf, from: a / buf.sampleRate, len: (b - a) / buf.sampleRate };
  }

  function blip(value) {
    if (!ac || ac.currentTime - lastBlip < 0.04) return;
    const t = lastBlip = ac.currentTime;
    const dur = clip ? Math.min(0.2, Math.max(0.08, clip.len / n)) : 0.07;
    const env = ac.createGain();
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(clip ? 0.8 : 0.2, t + 0.008);
    env.gain.linearRampToValueAtTime(0, t + dur);
    env.connect(master);
    let src;
    if (clip) {
      src = ac.createBufferSource();
      src.buffer = clip.buf;
      const at = Math.min(clip.len * value / n, Math.max(0, clip.len - dur));
      src.start(t, clip.from + at, dur);
    } else {
      src = ac.createOscillator();
      src.type = 'triangle';
      src.frequency.value = 200 + 1000 * value / n;
      src.start(t);
      src.stop(t + dur);
    }
    src.connect(env);
  }

  function playFull() {
    if (!ac || !clip) return;
    full = ac.createBufferSource();
    full.buffer = clip.buf;
    full.connect(master);
    full.start(0, clip.from, clip.len);
  }

  function stopFull() {
    if (full) { full.stop(); full = null; }
  }

  // ---------- 진행 ----------
  // idle → shuffle → sort → sweep(정상화 완료) → 다음 정렬
  let n = 100, a = [], phase = 'idle', paused = false;
  let algo = 0, gen = null, rate = 0, debt = 0, clock = 0, sweepLen = 1;
  let marks = [], cmps = 0, moves = 0, elapsed = 0;

  const identity = () => Array.from({ length: n }, (_, i) => i);
  function* shuffler(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
      yield ['swap', i, j];
    }
  }

  function begin(i) {
    stopFull();
    algo = (i + SORTS.length) % SORTS.length;
    $('algo').value = algo;
    n = +$('count').value;
    a = identity();
    gen = shuffler(a);
    rate = n / 1.2;
    marks = []; cmps = moves = elapsed = debt = clock = 0;
    phase = 'shuffle';
  }

  function beginSort() {
    const s = SORTS[algo];
    if (s.endless) rate = n * 6;
    else {
      // 미리 한 번 돌려 동작 수를 세고, 어떤 정렬이든 정한 길이에 끝나게 한다.
      let total = 0;
      for (const _ of s.run(a.slice())) total++;
      rate = total / +$('secs').value;
    }
    gen = s.run(a);
    debt = 0;
    phase = 'sort';
  }

  function beginSweep() {
    phase = 'sweep';
    marks = []; clock = 0;
    sweepLen = clip ? Math.max(0.8, clip.len) : 1;
    playFull();
  }

  function step(dt) {
    if (phase === 'shuffle' || phase === 'sort') {
      if (phase === 'sort') elapsed += dt;
      debt += rate * dt;
      let touched = -1;
      while (debt >= 1) {
        debt--;
        const r = gen.next();
        if (r.done) {
          if (phase === 'shuffle') beginSort(); else beginSweep();
          return;
        }
        const [type, i, j] = r.value;
        marks = j === undefined ? [i] : [i, j];
        touched = a[marks[marks.length - 1]];
        if (phase === 'sort') { if (type === 'cmp') cmps++; else moves++; }
      }
      if (touched >= 0) blip(touched);
      // 보고 정렬은 사실상 끝나지 않으므로 정한 길이가 지나면 포기한다.
      if (phase === 'sort' && SORTS[algo].endless && elapsed > +$('secs').value) {
        phase = 'fail'; marks = []; clock = 0;
      }
    } else if (phase === 'sweep' || phase === 'fail') {
      clock += dt;
      if (phase === 'sweep' && !clip && clock < sweepLen) blip(n * clock / sweepLen);
      if (clock > (phase === 'sweep' ? sweepLen : 1) + 1.2) begin(algo + 1);
    }
  }

  function draw() {
    const W = cv.width, H = cv.height, top = H - sheet.height, dpr = window.devicePixelRatio || 1;
    const x = i => Math.round(i * W / n);
    g.fillStyle = '#111'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < n; i++) {
      const v = a[i], sw = x(v + 1) - x(v);
      if (sw > 0) g.drawImage(sheet, x(v), 0, sw, sheet.height, x(i), top, x(i + 1) - x(i), sheet.height);
    }
    if (phase === 'shuffle' || phase === 'sort') {
      g.fillStyle = 'rgba(0,0,0,.18)';
      for (let i = 1; i < n; i++) g.fillRect(x(i), top, 1, sheet.height);
    }
    g.fillStyle = 'rgba(255,70,90,.6)';
    for (const i of marks) g.fillRect(x(i), top, x(i + 1) - x(i), sheet.height);
    if (phase === 'sweep') {
      const p = Math.min(1, clock / sweepLen);
      const fade = Math.max(0, 1 - Math.max(0, clock - sweepLen) / 0.6);
      g.fillStyle = `rgba(110,200,255,${0.4 * fade})`;
      g.fillRect(0, top, W * p, sheet.height);
    }
    const s = SORTS[algo];
    const note = { idle: '시작을 눌러주세요', shuffle: '비정상화 중...', sort: '정상화 중...', sweep: '정상화 완료!', fail: '정상화 실패...' }[phase];
    g.textBaseline = 'middle'; g.textAlign = 'left';
    g.fillStyle = '#fff'; g.font = `bold ${15 * dpr}px system-ui, sans-serif`;
    const title = `${s.name} (${s.en})`;
    g.fillText(title, 12 * dpr, top / 2);
    const tx = 12 * dpr + g.measureText(title).width + 18 * dpr;
    g.font = `${12 * dpr}px system-ui, sans-serif`;
    g.fillText(`비교 ${cmps} | 이동 ${moves} | ${elapsed.toFixed(1)}초 | ${paused ? '일시정지' : note}`, tx, top / 2);
  }

  let last = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!paused) step(dt);
    draw();
    requestAnimationFrame(frame);
  }

  // ---------- 조작 ----------
  function setPaused(p) {
    paused = p;
    if (ac) p ? ac.suspend() : ac.resume();
    $('start').textContent = p ? '계속' : '일시정지';
  }
  async function toggle() {
    if (phase === 'idle') {
      initAudio();
      setPaused(false);
      begin(+$('algo').value);
      await chooseSound();
    } else setPaused(!paused);
  }
  async function go(i) {
    if (phase === 'idle') { $('algo').value = (i + SORTS.length) % SORTS.length; return toggle(); }
    setPaused(false);
    begin(i);
  }

  async function takeFiles(files) {
    for (const f of files) {
      if (f.type.startsWith('image/')) loadPicture(URL.createObjectURL(f));
      else if (f.type.startsWith('audio/')) {
        sounds.push({ name: f.name, bytes: await f.arrayBuffer() });
        fillSounds(sounds.length - 1);
        await chooseSound();
      }
    }
  }

  SORTS.forEach((s, i) => $('algo').add(new Option(s.name, i)));
  fillSounds(sounds.length ? 0 : 'beep');
  $('start').onclick = toggle;
  $('next').onclick = () => go(algo + 1);
  $('algo').onchange = () => go(+$('algo').value);
  $('count').oninput = () => {
    $('countV').textContent = $('count').value;
    if (phase === 'idle') { n = +$('count').value; a = identity(); } else begin(algo);
  };
  $('secs').oninput = () => { $('secsV').textContent = $('secs').value + '초'; };
  $('secs').onchange = () => { if (phase !== 'idle') begin(algo); };
  $('sound').onchange = chooseSound;
  $('vol').oninput = () => { if (master) master.gain.value = $('vol').value / 100; };
  $('pick').onclick = () => $('file').click();
  $('file').onchange = () => { takeFiles([...$('file').files]); $('file').value = ''; };
  window.addEventListener('dragover', e => { e.preventDefault(); document.body.classList.add('drag'); });
  window.addEventListener('dragleave', () => document.body.classList.remove('drag'));
  window.addEventListener('drop', e => {
    e.preventDefault();
    document.body.classList.remove('drag');
    takeFiles([...e.dataTransfer.files]);
  });
  window.addEventListener('resize', resize);

  a = identity();
  resize();
  loadPicture('speaki.png'); // 폴더에 있으면 자동으로 쓰고, 없으면 임시 그림 그대로
  requestAnimationFrame(t => { last = t; frame(t); });
})();
