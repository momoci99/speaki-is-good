// 각 정렬은 배열을 직접 바꾸면서 동작을 하나씩 내보내는 제너레이터다.
// ['cmp', i, j] 비교 / ['swap', i, j] 교환 / ['set', i] 쓰기
(function () {
  function* swap(a, i, j) {
    [a[i], a[j]] = [a[j], a[i]];
    yield ['swap', i, j];
  }

  function* selection(a) {
    for (let i = 0; i < a.length - 1; i++) {
      let m = i;
      for (let j = i + 1; j < a.length; j++) {
        yield ['cmp', m, j];
        if (a[j] < a[m]) m = j;
      }
      if (m !== i) yield* swap(a, i, m);
    }
  }

  function* insertion(a) {
    for (let i = 1; i < a.length; i++) {
      for (let j = i; j > 0; j--) {
        yield ['cmp', j - 1, j];
        if (a[j - 1] <= a[j]) break;
        yield* swap(a, j - 1, j);
      }
    }
  }

  function* bubble(a) {
    for (let end = a.length - 1; end > 0; end--) {
      let moved = false;
      for (let j = 0; j < end; j++) {
        yield ['cmp', j, j + 1];
        if (a[j] > a[j + 1]) { yield* swap(a, j, j + 1); moved = true; }
      }
      if (!moved) return;
    }
  }

  function* cocktail(a) {
    let lo = 0, hi = a.length - 1;
    while (lo < hi) {
      for (let j = lo; j < hi; j++) {
        yield ['cmp', j, j + 1];
        if (a[j] > a[j + 1]) yield* swap(a, j, j + 1);
      }
      hi--;
      for (let j = hi; j > lo; j--) {
        yield ['cmp', j - 1, j];
        if (a[j - 1] > a[j]) yield* swap(a, j - 1, j);
      }
      lo++;
    }
  }

  function* shell(a) {
    for (let gap = a.length >> 1; gap > 0; gap >>= 1) {
      for (let i = gap; i < a.length; i++) {
        for (let j = i; j >= gap; j -= gap) {
          yield ['cmp', j - gap, j];
          if (a[j - gap] <= a[j]) break;
          yield* swap(a, j - gap, j);
        }
      }
    }
  }

  function* merge(a, lo = 0, hi = a.length) {
    if (hi - lo < 2) return;
    const mid = (lo + hi) >> 1;
    yield* merge(a, lo, mid);
    yield* merge(a, mid, hi);
    const L = a.slice(lo, mid), R = a.slice(mid, hi);
    let i = 0, j = 0;
    for (let k = lo; k < hi; k++) {
      if (i < L.length && j < R.length) yield ['cmp', lo + i, mid + j];
      a[k] = j >= R.length || (i < L.length && L[i] <= R[j]) ? L[i++] : R[j++];
      yield ['set', k];
    }
  }

  function* quick(a, lo = 0, hi = a.length - 1) {
    if (lo >= hi) return;
    yield* swap(a, (lo + hi) >> 1, hi);
    let p = lo;
    for (let j = lo; j < hi; j++) {
      yield ['cmp', j, hi];
      if (a[j] < a[hi]) { if (p !== j) yield* swap(a, p, j); p++; }
    }
    if (p !== hi) yield* swap(a, p, hi);
    yield* quick(a, lo, p - 1);
    yield* quick(a, p + 1, hi);
  }

  function* heap(a) {
    function* sift(i, n) {
      for (;;) {
        let c = 2 * i + 1;
        if (c >= n) return;
        if (c + 1 < n) { yield ['cmp', c, c + 1]; if (a[c + 1] > a[c]) c++; }
        yield ['cmp', i, c];
        if (a[i] >= a[c]) return;
        yield* swap(a, i, c);
        i = c;
      }
    }
    for (let i = (a.length >> 1) - 1; i >= 0; i--) yield* sift(i, a.length);
    for (let n = a.length - 1; n > 0; n--) { yield* swap(a, 0, n); yield* sift(0, n); }
  }

  function* radix(a) {
    for (let bit = 1; bit < a.length; bit <<= 1) {
      const out = [...a.filter(v => !(v & bit)), ...a.filter(v => v & bit)];
      for (let i = 0; i < a.length; i++) { a[i] = out[i]; yield ['set', i]; }
    }
  }

  function* bogo(a) {
    while (a.some((v, i) => v !== i)) {
      for (let i = a.length - 1; i > 0; i--) yield* swap(a, i, Math.floor(Math.random() * (i + 1)));
    }
  }

  globalThis.SORTS = [
    { name: '선택 정렬', en: 'Selection Sort', run: selection },
    { name: '삽입 정렬', en: 'Insertion Sort', run: insertion },
    { name: '버블 정렬', en: 'Bubble Sort', run: bubble },
    { name: '칵테일 정렬', en: 'Cocktail Sort', run: cocktail },
    { name: '셸 정렬', en: 'Shell Sort', run: shell },
    { name: '병합 정렬', en: 'Merge Sort', run: merge },
    { name: '퀵 정렬', en: 'Quick Sort', run: quick },
    { name: '힙 정렬', en: 'Heap Sort', run: heap },
    { name: '기수 정렬', en: 'Radix Sort', run: radix },
    { name: '보고 정렬', en: 'Bogo Sort', run: bogo, endless: true },
  ];
})();
