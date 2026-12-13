// System design labs. Simplified, deterministic models; everything runs in the browser.
(() => {
  const { ALGOS, el, slider, button, panel, box, table, hash, rand } = window.LAB;
  const num = (v, digits = 0) => v.toLocaleString('tr', { maximumFractionDigits: digits });
  const select = (parent, label, options, onChange) => {
    const s = el('select'); s.setAttribute('aria-label', label);
    options.forEach(([text, value]) => s.append(new Option(text, value)));
    s.onchange = onChange; parent.append(s); return s;
  };
  const check = (parent, label, checked, onChange) => {
    const wrap = el('label', 'check'), input = el('input'); input.type = 'checkbox'; input.checked = checked; input.onchange = onChange;
    wrap.append(input, ' ' + label); parent.append(wrap); return input;
  };
  const bar = (label, value, max, text, over) => {
    const row = el('div', 'bar'), fill = el('i', over ? 'over' : ''); fill.style.width = `${max ? Math.min(100, 100 * value / max) : 0}%`;
    row.append(el('span', '', label), fill, el('span', '', text)); return row;
  };

  ALGOS.tasarim_balance = root => {
    const { c, out, say } = panel(root);
    const servers = slider(c, 'Sunucu sayısı', 2, 6, 3, () => draw());
    const long = slider(c, 'Uzun istek süresi (kısa = 1)', 1, 30, 15, () => draw());
    const load = slider(c, 'Yük (kapasitenin %’si)', 30, 95, 75, () => draw());
    const broken = check(c, 'sunucu 1 bozuk', false, () => draw());
    const health = check(c, 'sağlık kontrolü', false, () => draw());
    const simulate = leastConnections => {
      const n = servers(), r = rand(12345), count = Array(n).fill(0), free = Array(n).fill(0), open = Array.from({ length: n }, () => []), alive = Array(n).fill(true), waits = [];
      const gap = (0.9 + 0.1 * long()) / (n * load() / 100);
      let next = 0, errors = 0;
      for (let i = 0; i < 1000; i++) {
        const now = i * gap, duration = r() < 0.1 ? long() : 1;
        open.forEach((list, s) => { open[s] = list.filter(end => end > now); });
        let pick = -1;
        for (let k = 0; k < n; k++) {
          const s = (next + k) % n;
          if (!alive[s]) continue;
          if (pick < 0 || open[s].length < open[pick].length) pick = s;
          if (!leastConnections) break;
        }
        next = pick + 1; count[pick]++;
        if (broken.checked && pick === 0) { errors++; if (health.checked && errors >= 3) alive[0] = false; continue; }
        const start = Math.max(now, free[pick]); waits.push(start - now); free[pick] = start + duration; open[pick].push(free[pick]);
      }
      waits.sort((a, b) => a - b);
      return { count, errors, mean: waits.reduce((a, b) => a + b, 0) / waits.length, p95: waits[Math.floor(waits.length * 0.95)] };
    };
    function draw() {
      const rr = simulate(false), lc = simulate(true), most = Math.max(...rr.count, ...lc.count);
      const chart = (title, res) => { const d = el('div'); d.append(el('b', '', title + ': sunucu başına istek'), ...res.count.map((v, i) => bar(`sunucu ${i + 1}`, v, most, v, broken.checked && i === 0))); return d; };
      out.replaceChildren(
        table(['yöntem', 'ortalama bekleme', '%95 bekleme', 'hata'], [['round robin', num(rr.mean, 1), num(rr.p95, 1), rr.errors], ['least connections', num(lc.mean, 1), num(lc.p95, 1), lc.errors]]),
        chart('Round robin', rr), chart('Least connections', lc));
      let text;
      if (broken.checked && !health.checked) text = `Sağlık kontrolü yok: bozuk sunucu 1 istek almaya devam ediyor. Hemen hata döndürdüğü için hep boş görünür; least connections ona ${lc.count[0]}, round robin ${rr.count[0]} istek yolladı.`;
      else if (broken.checked) text = `Sağlık kontrolü 3 hatadan sonra sunucu 1’i listeden çıkardı. Aynı yük artık ${servers() - 1} sunucuda.` + (load() * servers() / (servers() - 1) > 100 ? ' Kalanların kapasitesi yetmiyor, kuyruk büyüyor: yedek kapasite gerekir.' : '');
      else if (long() === 1) text = 'Bütün istekler eşit sürünce sırayla dağıtmak yeterli: iki yöntemde de bekleme yok.';
      else text = `İsteklerin yaklaşık onda biri ${long()} kat uzun. Ortalama bekleme: round robin ${num(rr.mean, 1)}, least connections ${num(lc.mean, 1)}. Round robin meşgul sunucuya da sırası gelince istek yollar.`;
      say.textContent = `${text} (1000 istek; her sunucu aynı anda tek istek işler, süre birimi kısa istektir.)`;
    }
    draw();
  };

  ALGOS.tasarim_scale = root => {
    const { c, out, say } = panel(root);
    const shards = slider(c, 'Shard sayısı', 1, 8, 1, () => draw());
    const replicas = slider(c, 'Shard başına okuma replikası', 0, 4, 0, () => draw());
    const writes = slider(c, 'Yazma oranı (%)', 0, 100, 10, () => draw());
    const hot = slider(c, 'Tek anahtara giden trafik (%)', 0, 90, 0, () => draw());
    const lag = slider(c, 'Replikasyon gecikmesi (ms)', 0, 1000, 200, () => draw());
    const after = slider(c, 'Yazdıktan kaç ms sonra okuyorsun', 0, 1000, 50, () => draw());
    const total = 10000, capacity = 3000;
    function draw() {
      const s = shards(), r = replicas(), nodes = [];
      for (let i = 0; i < s; i++) {
        const share = (1 - hot() / 100) / s + (i === 0 ? hot() / 100 : 0);
        const w = total * share * writes() / 100, read = total * share - w;
        nodes.push({ name: `shard ${i + 1} ana`, load: w + (r ? 0 : read), shard: i, primary: true });
        if (r) nodes.push({ name: r > 1 ? `${i + 1}: replika×${r}` : `${i + 1}: replika`, load: w + read / r, shard: i, primary: false });
      }
      const worst = nodes.reduce((a, b) => b.load > a.load ? b : a), max = Math.max(capacity, worst.load);
      const stale = r > 0 && after() < lag();
      out.replaceChildren(...nodes.map(n => bar(n.name, n.load, max, num(n.load), n.load > capacity)),
        el('div', 'line', r === 0 ? 'Okuma: replika yok, ana kopyadan okursun ve yeni değeri görürsün.'
          : stale ? `Okuma: ${after()} ms sonra replikadan okursan ESKİ değeri görürsün (gecikme ${lag()} ms).` : 'Okuma: replika yetişti, yeni değeri görürsün.'));
      let text = `${num(total)} istek/sn, ${s * (1 + r)} makine, makine başına kapasite ${num(capacity)} işlem/sn. `;
      if (worst.load <= capacity) text += `Hepsi sınırın altında; en yoğunu ${num(worst.load)} işlem/sn.`;
      else {
        text += `Darboğaz: shard ${worst.shard + 1} ${worst.primary ? 'ana kopyası' : 'replikaları'}, ${num(worst.load)} işlem/sn. `;
        const writeLoad = total * ((1 - hot() / 100) / s + (worst.shard === 0 ? hot() / 100 : 0)) * writes() / 100;
        if (hot() >= 20 && s > 1 && worst.shard === 0) text += 'Sıcak anahtar tek shard’da durur; shard eklemek o anahtarı bölmez. ' + (writeLoad > capacity ? 'Yazmaları replika da bölemez.' : 'Okumalarını replika ya da cache bölebilir.');
        else if (writeLoad > capacity) text += 'Yalnız yazmalar bile sınırı aşıyor: replika yazmayı azaltmaz (her replika onları da uygular), shard eklemek böler.';
        else text += 'Yazmalar sığıyor, taşıran okumalar: replika ya da shard ekle.';
      }
      say.textContent = text;
    }
    draw();
  };

  ALGOS.tasarim_queue = root => {
    const { c, out, say } = panel(root);
    const fail = slider(c, 'İş öncesi geçici hata (%)', 0, 60, 20, () => draw());
    const lost = slider(c, 'İş bitti, onay (ack) kayboldu (%)', 0, 60, 20, () => draw());
    const attempts = slider(c, 'En fazla deneme', 1, 6, 3, () => draw());
    const idem = check(c, 'consumer idempotent', false, () => draw());
    // Fixed per message and attempt, so moving a slider only adds or removes failures.
    const chance = key => hash(key) % 100;
    function draw() {
      const once = [], twice = [], never = [], dead = [], log = [];
      let deliveries = 0;
      for (let m = 1; m <= 20; m++) {
        let charges = 0, acked = false;
        for (let a = 1; a <= attempts() && !acked; a++) {
          deliveries++;
          if (m === 7) log.push(`#7, deneme ${a}: mesaj bozuk, her seferinde hata`);
          else if (chance(`hata:${m}:${a}`) < fail()) log.push(`#${m}, deneme ${a}: geçici hata, ödeme alınmadı`);
          else {
            if (idem.checked && charges) log.push(`#${m}, deneme ${a}: zaten işlenmiş, ödeme tekrarlanmadı`); else charges++;
            if (chance(`ack:${m}:${a}`) < lost()) log.push(`#${m}, deneme ${a}: iş yapıldı ama onay kayboldu`); else acked = true;
          }
        }
        const id = '#' + m;
        (charges === 0 ? never : charges === 1 ? once : twice).push(charges > 1 ? `${id} ×${charges}` : id);
        if (!acked) dead.push(id);
      }
      const row = el('div', 'bins');
      [['Bir kez çekildi', once, 'acc'], ['Birden fazla çekildi', twice, ''], ['Hiç çekilmedi', never, ''], ['Dead letter kuyruğu', dead, '']]
        .forEach(([title, items, cls]) => {
          const b = box(`${title} (${items.length})`, items.length ? items : ['yok'], cls);
          if (!cls && items.length) b.querySelectorAll('.blk').forEach(x => { x.style.background = 'var(--bad)'; });
          row.append(b);
        });
      out.replaceChildren(row, ...log.slice(0, 6).map(l => el('div', 'line old', l)), el('div', 'line old', log.length > 6 ? `… ve ${log.length - 6} olay daha` : ''));
      say.textContent = `20 ödeme mesajı, ${deliveries} teslimat. ` +
        (twice.length ? `${twice.length} müşteriden birden fazla kez para çekildi: en-az-bir-kez teslimat tekrar demektir. ` : idem.checked ? 'Idempotent consumer tekrar gelen mesajda ödemeyi yinelemez. ' : 'Bu ayarda çift çekim yok. ') +
        `Dead letter’daki ${dead.length} mesaj incelenmeyi bekler` + (lost() ? '; onayı kaybolanların ödemesi alınmış olabilir.' : '.');
    }
    draw();
  };

  ALGOS.tasarim_paging = root => {
    const { c, out, say } = panel(root);
    const mode = select(c, 'sayfalama yöntemi', [['offset', 'offset'], ['cursor', 'cursor']], () => reset());
    const size = slider(c, 'Sayfa boyutu', 2, 5, 3, () => reset());
    let db, seen, page, offset, cursor, newest, query, done;
    button(c, 'Sonraki sayfa', () => {
      const n = size();
      if (mode.value === 'offset') { query = `SELECT id FROM yazi ORDER BY id DESC\nLIMIT ${n} OFFSET ${offset};`; page = db.slice(offset, offset + n); offset += page.length; }
      else { query = `SELECT id FROM yazi${cursor === null ? '' : ` WHERE id < ${cursor}`}\nORDER BY id DESC LIMIT ${n};`; page = db.filter(id => cursor === null || id < cursor).slice(0, n); if (page.length) cursor = page[page.length - 1]; }
      seen.push(...page); done = !page.length; draw();
    });
    button(c, 'Yeni kayıt ekle', () => { db.unshift(++newest); draw(); }, 'ghost');
    button(c, 'Gördüğün bir kaydı sil', () => { const id = db.find(x => seen.includes(x)); if (id !== undefined) db.splice(db.indexOf(id), 1); draw(); }, 'ghost');
    button(c, 'Baştan', () => reset(), 'ghost');
    const reset = () => { db = Array.from({ length: 12 }, (_, i) => 12 - i); newest = 12; seen = []; page = []; offset = 0; cursor = null; query = '-- henüz sorgu yok'; done = false; draw(); };
    function draw() {
      const repeated = seen.filter((id, i) => seen.indexOf(id) !== i);
      const low = Math.min(...seen), high = Math.max(...seen);
      const skipped = db.filter(id => id > low && id < high && !seen.includes(id));
      const received = box('İstemcinin aldıkları, geliş sırasıyla', seen.length ? [] : ['boş'], '');
      seen.forEach((id, i) => { const b = el('span', 'blk', id); if (seen.indexOf(id) !== i) { b.style.background = 'var(--bad)'; b.textContent = `${id} tekrar`; } received.append(b); });
      const stored = box('Veritabanı (yeniden eskiye); renkliler son sayfa', [], '');
      stored.style.marginBottom = '8px';
      db.forEach(id => { const inPage = page.includes(id), b = el('span', inPage ? 'blk' : 'chip', id); if (!inPage) b.style.margin = '2px'; stored.append(b); });
      out.replaceChildren(el('pre', 'out', query), stored, received);
      say.textContent = (repeated.length ? `Tekrar gelen: ${repeated.join(', ')}. ` : '') + (skipped.length ? `Atlanan: ${skipped.join(', ')}. ` : '') +
        (repeated.length || skipped.length ? 'Offset satır sayar; araya kayıt girip çıkınca sayılan yer kayar.'
          : done ? 'Liste bitti: tekrar ya da atlama yok.'
            : seen.length ? 'Şimdilik tekrar ya da atlama yok. İki sayfa arasında kayıt ekle ya da sil, sonra devam et.' : 'Bir sayfa al, sonra kayıt ekle ya da sil ve sonraki sayfayı iste.');
    }
    reset();
  };

  ALGOS.tasarim_shortener = root => {
    const { c, out, say } = panel(root);
    const daily = slider(c, 'Günde yeni bağlantı (milyon)', 1, 100, 1, () => draw());
    const ratio = slider(c, 'Bağlantı başına okuma', 1, 200, 100, () => draw());
    const years = slider(c, 'Saklama süresi (yıl)', 1, 10, 5, () => draw());
    const length = slider(c, 'Kod uzunluğu', 5, 8, 7, () => draw());
    const hit = slider(c, 'Cache isabet oranı (%)', 0, 99, 80, () => draw());
    const mode = select(c, 'kod üretimi', [['sayaç + base62', 'counter'], ['rastgele kod', 'random']], () => draw());
    const big = new Intl.NumberFormat('tr', { notation: 'compact', compactDisplay: 'long', maximumFractionDigits: 1 });
    const alphabet = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const base62 = (v, width) => { let s = ''; do { s = alphabet[v % 62] + s; v = Math.floor(v / 62); } while (v); return s.padStart(width, '0'); };
    function draw() {
      const perDay = daily() * 1e6, write = perDay / 86400, read = write * ratio();
      const records = perDay * 365 * years(), space = 62 ** length();
      out.replaceChildren(table(['ölçü', 'değer (ortalama)'], [
        ['yazma / saniye', num(write)], ['okuma / saniye', num(read)], ['veritabanına okuma / saniye', num(read * (1 - hit() / 100))],
        ['toplam kayıt', big.format(records)], ['depolama (kayıt başına 500 bayt)', `${num(records * 500 / 1e12, 2)} TB`], [`${length()} karakterlik kod sayısı`, big.format(space)]]));
      const r = rand(2024), codes = [0, 1, 2].map(i => mode.value === 'counter' ? base62(perDay + i, length()) : Array.from({ length: length() }, () => alphabet[Math.floor(r() * 62)]).join(''));
      out.append(el('pre', 'out', 'art arda üç kod: ' + codes.join('  ')));
      let text;
      if (records > space) text = `Kod alanı yetmiyor: ${num(space / perDay)} günde dolar. Kodu uzat ya da saklama süresini kısalt.`;
      else {
        const full = 100 * records / space;
        text = `Süre sonunda kod alanının %${full < 0.01 ? '0,01’den azı' : num(full, 2)} kullanılır. `;
        text += mode.value === 'counter' ? 'Sayaç çakışmaz, ama kodlar sıralıdır ve tahmin edilebilir; birden çok sunucuda sayaç aralığı dağıtmak gerekir.'
          : 'Rastgele kod kolay tahmin edilmez, ama alan doldukça çakışma artar: benzersiz indeks ve yeniden deneme gerekir.';
      }
      say.textContent = text;
    }
    draw();
  };
})();
