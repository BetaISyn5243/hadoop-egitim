// Labs of the "algo" track (lessons 2-6). The block between pure:start and pure:end has no DOM access.
(() => {
  const { ALGOS, el, slider, button, panel, box, table, hash, rand } = window.LAB;

  // pure:start
  // Every frame holds a snapshot of the array, so the lab can simply step through them.
  const mergeFrames = input => {
    const a = input.slice(), frames = [{ a: a.slice(), comps: 0, on: [], range: null, note: 'Başlangıç.' }];
    let comps = 0;
    const sort = (lo, hi) => {
      if (hi - lo < 2) return;
      const mid = (lo + hi) >> 1;
      sort(lo, mid); sort(mid, hi);
      const left = a.slice(lo, mid), right = a.slice(mid, hi);
      let i = 0, j = 0, k = lo;
      while (i < left.length && j < right.length) {
        comps++;
        const x = left[i], y = right[j], v = x <= y ? left[i++] : right[j++];
        a[k++] = v;
        // Output so far, then what is left of both halves: always the same elements, just reordered.
        [...left.slice(i), ...right.slice(j)].forEach((w, n) => { a[k + n] = w; });
        frames.push({ a: a.slice(), comps, on: [k - 1], range: [lo, hi - 1], note: `Birleştirme: ${x} ile ${y} karşılaştırıldı, ${v} sıraya yazıldı.` });
      }
      frames.push({ a: a.slice(), comps, on: [], range: [lo, hi - 1], note: 'Bu parça sıralandı; kalanlar karşılaştırmasız sona eklendi.' });
    };
    sort(0, a.length);
    frames.push({ a: a.slice(), comps, on: [], range: null, note: 'Sıralama bitti.' });
    return frames;
  };

  // Lomuto partition. pivotMode: 'last', 'middle' or 'random'.
  const quickFrames = (input, pivotMode, random) => {
    const a = input.slice(), frames = [{ a: a.slice(), comps: 0, on: [], range: null, note: 'Başlangıç.' }];
    let comps = 0;
    const swap = (i, j) => { const t = a[i]; a[i] = a[j]; a[j] = t; };
    const sort = (lo, hi) => {
      if (lo >= hi) return;
      const p = pivotMode === 'last' ? hi : pivotMode === 'middle' ? (lo + hi) >> 1 : lo + Math.floor(random() * (hi - lo + 1));
      swap(p, hi);
      const pivot = a[hi];
      let i = lo;
      for (let j = lo; j < hi; j++) {
        comps++;
        const v = a[j], small = v < pivot;
        let at = j;
        if (small) { swap(i, j); at = i; i++; }
        frames.push({ a: a.slice(), comps, on: [at, hi], range: [lo, hi], note: `Pivot ${pivot}: ${v} ${small ? 'küçük, sola alındı' : 'küçük değil, yerinde kaldı'}.` });
      }
      swap(i, hi);
      frames.push({ a: a.slice(), comps, on: [i], range: [lo, hi], note: `Pivot ${pivot} son yerine oturdu: solunda ${i - lo}, sağında ${hi - i} eleman.` });
      sort(lo, i - 1); sort(i + 1, hi);
    };
    sort(0, a.length - 1);
    frames.push({ a: a.slice(), comps, on: [], range: null, note: 'Sıralama bitti.' });
    return frames;
  };

  const sortInput = (kind, n) => {
    const r = rand(5), up = Array.from({ length: n }, (_, i) => i + 1);
    if (kind === 'sorted') return up;
    if (kind === 'reversed') return up.reverse();
    if (kind === 'few') return up.map(() => 1 + Math.floor(r() * 3));
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [up[i], up[j]] = [up[j], up[i]]; }
    return up;
  };

  // Chaining hash table. Doubles the bucket count when keys / buckets exceeds maxLoad (0 = never).
  const hashInsert = (t, key, hashFn, maxLoad) => {
    t.buckets[hashFn(key) % t.buckets.length].push(key);
    t.size++;
    if (!maxLoad || t.size / t.buckets.length <= maxLoad) return 0;
    const old = t.buckets.flat();
    t.buckets = Array.from({ length: t.buckets.length * 2 }, () => []);
    old.forEach(k => t.buckets[hashFn(k) % t.buckets.length].push(k));
    t.resizes++; t.moved += old.length;
    return old.length;
  };

  // Binary min-heap of [priority, sequence] pairs; equal priorities leave in arrival order.
  const less = (x, y) => x[0] < y[0] || (x[0] === y[0] && x[1] < y[1]);
  const heapPush = (h, item) => {
    let i = h.push(item) - 1, comps = 0, swaps = 0;
    while (i > 0) {
      const up = (i - 1) >> 1;
      comps++;
      if (!less(h[i], h[up])) break;
      [h[i], h[up]] = [h[up], h[i]]; swaps++; i = up;
    }
    return { comps, swaps, at: i };
  };
  const heapPop = h => {
    const top = h[0], last = h.pop();
    let i = 0, comps = 0, swaps = 0;
    if (h.length) {
      h[0] = last;
      for (;;) {
        let child = 2 * i + 1;
        if (child >= h.length) break;
        if (child + 1 < h.length) { comps++; if (less(h[child + 1], h[child])) child++; }
        comps++;
        if (!less(h[child], h[i])) break;
        [h[i], h[child]] = [h[child], h[i]]; swaps++; i = child;
      }
    }
    return { item: top, comps, swaps, at: i };
  };

  // Grid search. Cells are numbered row by row. Each frame expands one cell.
  const gridSearch = (walls, w, h, start, goal, mode) => {
    const next = c => {
      const x = c % w, y = (c - x) / w, out = [];
      if (x + 1 < w) out.push(c + 1);
      if (y + 1 < h) out.push(c + w);
      if (x > 0) out.push(c - 1);
      if (y > 0) out.push(c - w);
      return out.filter(n => !walls.has(n));
    };
    const parent = new Map(), visited = [], frames = [];
    // BFS: a queue, a cell is marked when it is added. DFS: a stack, a cell is marked when it is taken.
    const todo = [[start, -1]], queued = new Set([start]), done = new Set();
    let found = false;
    while (todo.length && !found) {
      const [c, from] = mode === 'bfs' ? todo.shift() : todo.pop();
      if (done.has(c)) continue;
      done.add(c); parent.set(c, from); visited.push(c);
      if (c === goal) found = true;
      else if (mode === 'bfs') next(c).forEach(n => { if (!queued.has(n)) { queued.add(n); todo.push([n, c]); } });
      else next(c).reverse().forEach(n => { if (!done.has(n)) todo.push([n, c]); });
      frames.push({ current: c, waiting: found ? [] : todo.map(t => t[0]).filter(n => !done.has(n)) });
    }
    const path = [];
    if (found) for (let c = goal; c !== -1; c = parent.get(c)) path.unshift(c);
    return { visited, frames, path, parent };
  };

  // Minimum number of coins for every amount from 0 to target.
  const coinTable = (coins, target) => {
    const best = [0], pick = [0], tries = [[]];
    for (let a = 1; a <= target; a++) {
      best[a] = Infinity; tries[a] = [];
      coins.filter(c => c <= a).forEach(c => {
        tries[a].push([c, a - c]);
        if (best[a - c] + 1 < best[a]) { best[a] = best[a - c] + 1; pick[a] = c; }
      });
    }
    return { best, pick, tries };
  };
  // Number of function calls: without memory every branch is recomputed; with memory each amount is expanded once.
  const naiveCalls = (coins, target) => {
    const calls = [1];
    for (let a = 1; a <= target; a++) calls[a] = 1 + coins.filter(c => c <= a).reduce((s, c) => s + calls[a - c], 0);
    return calls[target];
  };
  const memoCalls = (coins, target) => {
    let calls = 1;
    for (let a = 1; a <= target; a++) calls += coins.filter(c => c <= a).length;
    return calls;
  };
  const greedyCoins = (coins, target) => {
    const used = [];
    [...coins].sort((a, b) => b - a).forEach(c => { while (target >= c) { used.push(c); target -= c; } });
    return used;
  };
  // pure:end

  const num = n => n.toLocaleString('tr');
  const select = (parent, label, options, onChange) => {
    const s = el('select'); s.setAttribute('aria-label', label);
    options.forEach(([text, value]) => s.append(new Option(text, value)));
    s.onchange = onChange; parent.append(s);
    return s;
  };
  // Shared "step through a list of frames" buttons; returns the current position.
  const stepper = (parent, length, draw) => {
    let at = 0;
    const go = n => { at = Math.min(length(), Math.max(0, n)); draw(); };
    button(parent, 'Sonraki adım', () => go(at + 1));
    button(parent, '10 adım', () => go(at + 10), 'ghost');
    button(parent, 'Sonuna git', () => go(length()), 'ghost');
    button(parent, 'Baştan', () => go(0), 'ghost');
    return { at: () => at, reset: () => { at = 0; } };
  };

  ALGOS.algo_sort = root => {
    const { c, out, say } = panel(root);
    const algo = select(c, 'algoritma', [['merge sort', 'merge'], ['quicksort', 'quick']], () => reset());
    const kind = select(c, 'girdi', [['girdi: karışık', 'random'], ['girdi: zaten sıralı', 'sorted'], ['girdi: ters sıralı', 'reversed'], ['girdi: yalnız 3 farklı değer', 'few']], () => reset());
    const pivot = select(c, 'pivot', [['pivot: son eleman', 'last'], ['pivot: ortadaki', 'middle'], ['pivot: rastgele', 'random']], () => reset());
    const size = slider(c, 'Eleman sayısı', 4, 32, 16, () => reset());
    let frames = [], other = 0;
    const step = stepper(c, () => frames.length - 1, () => draw());
    function reset() {
      const input = sortInput(kind.value, size());
      const merge = mergeFrames(input), quick = quickFrames(input, pivot.value, rand(99));
      frames = algo.value === 'merge' ? merge : quick;
      other = (algo.value === 'merge' ? quick : merge).at(-1).comps;
      pivot.disabled = algo.value === 'merge';
      step.reset(); draw();
    }
    function draw() {
      const f = frames[step.at()], n = f.a.length, top = Math.max(...f.a);
      const row = el('div');
      row.style.cssText = 'display:flex;align-items:flex-end;gap:2px;height:190px';
      f.a.forEach((v, i) => {
        const col = el('div');
        col.style.cssText = 'flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;height:100%;min-width:0';
        const bar = el('i');
        const color = f.on.includes(i) ? 'var(--warn)' : !f.range || (i >= f.range[0] && i <= f.range[1]) ? 'var(--acc)' : 'var(--line)';
        bar.style.cssText = `width:100%;height:${Math.round(85 * v / top)}%;background:${color};border-radius:3px 3px 0 0`;
        const label = el('small', '', v); label.style.cssText = `font-size:${n > 16 ? 8 : 12}px;line-height:1.4`;
        col.append(bar, label); row.append(col);
      });
      out.replaceChildren(row);
      const total = frames.at(-1).comps;
      say.textContent = `${f.note} Karşılaştırma: ${f.comps} (bitişte ${total}). Aynı girdide ${algo.value === 'merge' ? 'quicksort' : 'merge sort'}: ${other}. `
        + `Ölçü için: n·log₂n ≈ ${Math.round(n * Math.log2(n))}, n(n−1)/2 = ${n * (n - 1) / 2}.`;
    }
    reset();
  };

  ALGOS.algo_hashtable = root => {
    const { c, out, say } = panel(root);
    const words = ['elma', 'armut', 'kiraz', 'muz', 'incir', 'nar', 'üzüm', 'kayısı', 'şeftali', 'karpuz', 'kavun', 'çilek', 'ayva', 'erik', 'dut', 'vişne', 'limon', 'portakal', 'mandalina', 'greyfurt',
      'ananas', 'kivi', 'avokado', 'hurma', 'ceviz', 'fındık', 'badem', 'fıstık', 'kestane', 'zeytin', 'domates', 'biber', 'patlıcan', 'kabak', 'havuç', 'soğan', 'sarımsak', 'ıspanak', 'marul', 'turp'];
    const fn = select(c, 'hash fonksiyonu', [['iyi hash (karıştırır)', 'good'], ['kötü hash (kelime uzunluğu)', 'bad']], () => reset());
    const limit = select(c, 'büyütme eşiği', [['yük oranı > 0,75 ise büyüt', 0.75], ['yük oranı > 2 ise büyüt', 2], ['yük oranı > 4 ise büyüt', 4], ['hiç büyütme', 0]], () => reset());
    const hashFn = k => fn.value === 'good' ? hash(k) : k.length;
    let t, note;
    const add = n => {
      let added = 0, moved = 0;
      for (; added < n && t.size < words.length; added++) moved += hashInsert(t, words[t.size], hashFn, Number(limit.value));
      note = !added ? 'Eklenecek kelime kalmadı.' : added === 1 ? `"${words[t.size - 1]}" eklendi.` : `${added} kelime eklendi.`;
      if (moved) note += ` Tablo büyüdü: ${moved} anahtar yeniden yerleştirildi.`;
      draw();
    };
    const find = key => {
      const index = hashFn(key) % t.buckets.length, chain = t.buckets[index], at = chain.indexOf(key);
      note = at >= 0 ? `"${key}": kova ${index}, ${at + 1} karşılaştırmada bulundu.`
        : `"${key}" tabloda yok: kova ${index} içinde ${chain.length} karşılaştırmadan sonra anlaşıldı.`;
      draw(index);
    };
    button(c, '1 anahtar ekle', () => add(1));
    button(c, '8 anahtar ekle', () => add(8), 'ghost');
    button(c, 'Olmayan anahtar ara (mango)', () => find('mango'), 'ghost');
    button(c, 'Baştan', () => reset(), 'ghost');
    function reset() {
      t = { buckets: [[], [], [], []], size: 0, resizes: 0, moved: 0 };
      note = 'Bir anahtar ekle; aramak için tablodaki bir kelimeye tıkla.';
      draw();
    }
    function draw(looked) {
      out.replaceChildren(...t.buckets.map((chain, i) => {
        const row = el('div', 'line', `kova ${i}: `);
        if (i === looked) row.style.color = 'var(--warn)';
        chain.forEach((k, j) => { if (j) row.append(' → '); button(row, k, () => find(k), 'chip'); });
        if (!chain.length) row.append(el('small', '', 'boş'));
        return row;
      }));
      const lengths = t.buckets.map(b => b.length);
      const average = t.size ? lengths.reduce((s, l) => s + l * (l + 1) / 2, 0) / t.size : 0;
      say.textContent = `${note} Anahtar: ${t.size}, kova: ${t.buckets.length}, yük oranı: ${(t.size / t.buckets.length).toFixed(2)}. En uzun zincir: ${Math.max(...lengths)}. `
        + `Var olan bir anahtarı bulmak ortalama ${average.toFixed(2)} karşılaştırma. Büyütme: ${t.resizes} kez, toplam ${t.moved} taşıma.`;
    }
    out.before(say); // the table gets long; keep the explanation next to the buttons
    reset();
  };

  ALGOS.algo_heap = root => {
    const { c, out, say } = panel(root);
    const priority = slider(c, 'Yeni işin önceliği (1 = en acil)', 1, 9, 5, () => {});
    let stack, queue, heap, count, note, marked, r;
    const name = j => `${j[2]}·${j[0]}`;
    const add = p => {
      if (heap.length >= 15) { note = 'Bu deneyde en fazla 15 iş bekler. Önce iş al.'; return null; }
      const job = [p, count, 'iş' + (count + 1)];
      count++;
      stack.push(job); queue.push(job);
      const cost = heapPush(heap, job);
      marked = cost.at;
      note = `${job[2]} (öncelik ${p}) eklendi. Heap'te ${cost.comps} karşılaştırma, ${cost.swaps} yer değiştirme.`;
      return job;
    };
    button(c, 'İş ekle', () => { add(priority()); draw(); });
    button(c, '5 rastgele iş ekle', () => { for (let i = 0; i < 5; i++) add(1 + Math.floor(r() * 9)); draw(); }, 'ghost');
    button(c, 'İş al', () => {
      if (!heap.length) note = 'Alınacak iş yok.';
      else {
        const n = heap.length, a = stack.pop(), b = queue.shift(), h = heapPop(heap);
        marked = heap.length ? h.at : -1;
        note = `Yığın ${a[2]} aldı (en son giren), kuyruk ${b[2]} aldı (ilk giren), heap ${h.item[2]} aldı (öncelik ${h.item[0]}). `
          + `Heap bunun ardından düzenini ${h.comps} karşılaştırmayla kurdu; sırasız bir listede en acil işi bulmak ${n - 1} karşılaştırma isterdi.`;
      }
      draw();
    }, 'ghost');
    button(c, 'Baştan', () => reset(), 'ghost');
    function reset() {
      stack = []; queue = []; heap = []; count = 0; r = rand(3);
      [6, 2, 8, 4, 1].forEach(add);
      marked = -1; note = 'Beş iş bekliyor. "İş al" ile üç yapıyı karşılaştır.';
      draw();
    }
    function draw() {
      const row = (title, jobs) => box(title, jobs.length ? jobs.map(name) : ['boş']);
      const tree = el('div');
      tree.append(el('b', '', 'Heap ağaç olarak (her düğüm çocuklarından önce gelir)'));
      for (let start = 0, width = 1; start < heap.length; start += width, width *= 2) {
        const level = el('div');
        level.style.cssText = `display:grid;grid-template-columns:repeat(${width},minmax(0,1fr));text-align:center`;
        heap.slice(start, start + width).forEach((job, i) => {
          const cell = el('span', '', String(job[0]));
          cell.title = name(job);
          cell.style.cssText = `justify-self:center;min-width:26px;margin:3px 0;border:2px solid var(${start + i === marked ? '--warn' : '--line'});border-radius:99px;font-size:13px`;
          level.append(cell);
        });
        tree.append(level);
      }
      const lists = el('div', 'bins');
      lists.append(row('Yığın (sağdan alınır)', stack), row('Kuyruk (soldan alınır)', queue), row('Heap dizisi (soldan alınır)', heap));
      out.replaceChildren(lists, tree);
      say.textContent = `${note} (Kutulardaki "iş3·8": üçüncü iş, öncelik 8.)`;
    }
    reset();
  };

  ALGOS.algo_grid = root => {
    const { c, out, say } = panel(root);
    const W = 15, H = 10, S = 40, start = 4 * W + 1, goal = 4 * W + 13;
    const mode = select(c, 'arama yöntemi', [['BFS (kuyruk)', 'bfs'], ['DFS (yığın)', 'dfs']], () => reset());
    const canvas = el('canvas'); canvas.width = W * S; canvas.height = H * S;
    canvas.setAttribute('aria-label', 'ızgara: hücreye tıklayarak duvar ekle veya kaldır');
    out.append(canvas);
    const initial = () => new Set([1, 2, 3, 4, 5, 6].map(y => y * W + 7).concat([6 * W + 4, 6 * W + 5, 6 * W + 6, 2 * W + 10, 3 * W + 10, 4 * W + 10, 5 * W + 10]));
    let walls = initial(), result;
    const step = stepper(c, () => result.frames.length, () => draw());
    button(c, 'Rastgele duvarlar', () => {
      seed++;
      const r = rand(seed * 101);
      walls = new Set(Array.from({ length: W * H }, (_, i) => i).filter(i => i !== start && i !== goal && r() < 0.3));
      reset();
    }, 'ghost');
    button(c, 'Duvarları sil', () => { walls = new Set(); reset(); }, 'ghost');
    let seed = 1;
    canvas.onclick = e => {
      const b = canvas.getBoundingClientRect();
      const x = Math.floor((e.clientX - b.left) / b.width * W), y = Math.floor((e.clientY - b.top) / b.height * H);
      const cell = y * W + x;
      if (x < 0 || y < 0 || x >= W || y >= H || cell === start || cell === goal) return;
      if (walls.has(cell)) walls.delete(cell); else walls.add(cell);
      reset();
    };
    function reset() { result = gridSearch(walls, W, H, start, goal, mode.value); step.reset(); draw(); }
    function draw() {
      const g = canvas.getContext('2d'), css = n => getComputedStyle(document.documentElement).getPropertyValue(n);
      const at = step.at(), over = at === result.frames.length;
      const seen = new Set(result.visited.slice(0, at)), waiting = new Set(at ? result.frames[at - 1].waiting : [start]);
      const path = new Set(over ? result.path : []);
      // Distance from the start along the edges the search actually used.
      const depth = new Map();
      result.visited.slice(0, at).forEach(cell => { const p = result.parent.get(cell); depth.set(cell, p === -1 ? 0 : depth.get(p) + 1); });
      g.clearRect(0, 0, W * S, H * S);
      g.font = 'bold 15px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let cell = 0; cell < W * H; cell++) {
        const x = (cell % W) * S, y = Math.floor(cell / W) * S;
        g.fillStyle = walls.has(cell) ? css('--mut') : path.has(cell) ? css('--acc') : seen.has(cell) || waiting.has(cell) ? css('--warn') : css('--line');
        g.globalAlpha = walls.has(cell) || path.has(cell) ? 1 : seen.has(cell) ? 0.5 : waiting.has(cell) ? 0.95 : 0.45;
        g.fillRect(x + 1, y + 1, S - 2, S - 2);
        g.globalAlpha = 1; g.fillStyle = css('--ink');
        const text = cell === start ? 'B' : cell === goal ? 'H' : depth.has(cell) ? depth.get(cell) : '';
        g.fillText(text, x + S / 2, y + S / 2);
      }
      const found = result.path.length > 0, label = mode.value === 'bfs' ? 'BFS' : 'DFS';
      say.textContent = `${label}: ${at} hücre gezildi. `
        + (!over ? 'Koyu sarı: sırada bekleyen. Soluk sarı: gezilmiş. Rakam: başlangıçtan kaç adımda ulaşıldığı.'
          : !found ? 'Hedefe yol yok: ulaşılabilen her hücre gezildi.'
            : `Hedefe ${result.path.length - 1} adımlık yol bulundu.` + (mode.value === 'bfs' ? ' Bu en kısa yollardan biri.' : ' DFS en kısa yolu garanti etmez; BFS ile karşılaştır.'))
        + ' B: başlangıç, H: hedef. Duvar koymak için hücreye tıkla.';
    }
    reset();
  };

  ALGOS.algo_dp = root => {
    const { c, out, say } = panel(root);
    const sets = [[1, 3, 4], [1, 5, 10, 25], [1, 7, 10]];
    const coinsSelect = select(c, 'paralar', sets.map((s, i) => [`paralar: ${s.join(', ')}`, i]), () => reset());
    const amount = slider(c, 'Hedef tutar', 1, 30, 10, () => reset());
    let coins, result;
    const step = stepper(c, () => amount(), () => draw());
    function reset() { coins = sets[coinsSelect.value]; result = coinTable(coins, amount()); step.reset(); draw(); }
    function draw() {
      const target = amount(), at = step.at(), sources = new Set(at ? result.tries[at].map(t => t[1]) : []);
      const cells = el('div');
      cells.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(46px,1fr));gap:4px';
      for (let a = 0; a <= target; a++) {
        const cell = el('div');
        cell.style.cssText = `border:2px solid var(${a === at ? '--acc' : sources.has(a) ? '--warn' : '--line'});border-radius:8px;text-align:center;padding:2px 0`;
        const small = el('small', '', a); small.style.color = 'var(--mut)';
        cell.append(small, el('br'), el('b', '', a <= at ? result.best[a] : '·'));
        cells.append(cell);
      }
      const calls = table(['Yöntem', 'İş'], [
        ['Saf özyineleme', `${num(naiveCalls(coins, target))} çağrı`],
        ['Hafızalı (memo)', `${num(memoCalls(coins, target))} çağrı`],
        ['Tablo (aşağıdan yukarı)', `${target} hücre, ${memoCalls(coins, target) - 1} deneme`]]);
      out.replaceChildren(el('p', '', 'Hücre: üstte tutar, altta o tutar için en az para sayısı.'), cells, calls);
      let text = 'dp[0] = 0: sıfır tutar için para gerekmez.';
      if (at) {
        const options = result.tries[at].map(([coin, rest]) => `${coin} + dp[${rest}] → ${1 + result.best[rest]}`).join(', ');
        text = `dp[${at}]: ${options}. En küçüğü ${result.best[at]}.`;
      }
      if (at === target) {
        const used = [];
        for (let a = target; a > 0; a -= result.pick[a]) used.push(result.pick[a]);
        const greedy = greedyCoins(coins, target);
        text += ` Sonuç: ${used.join(' + ')} (${used.length} para). Hep en büyük parayı seçmek: ${greedy.join(' + ')} (${greedy.length} para)`
          + (greedy.length > used.length ? ', yani en iyi değil.' : ', bu tutarda o da en iyi.');
      }
      say.textContent = text;
    }
    reset();
  };
})();
