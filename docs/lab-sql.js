// Labs of the SQL track (lessons 2-6). Each one mimics the database in plain JavaScript.
(() => {
  const { ALGOS, el, slider, button, panel, box, table } = window.LAB;

  const select = (parent, label, options, onChange) => {
    const s = el('select'); s.setAttribute('aria-label', label);
    options.forEach(([text, value]) => s.append(new Option(text, value)));
    s.onchange = onChange; parent.append(s); return s;
  };
  const check = (parent, label, checked, onChange) => {
    const wrap = el('label', 'check'), input = el('input'); input.type = 'checkbox'; input.checked = checked;
    input.onchange = onChange; wrap.append(input, ' ' + label); parent.append(wrap); return input;
  };
  const titled = (title, node) => { const d = el('div'); d.style.margin = '10px 0'; d.append(el('b', '', title), node); return d; };
  const show = v => v === null ? 'NULL' : v;
  const sum = values => { const v = values.filter(x => x !== null); return v.length ? v.reduce((a, b) => a + b, 0) : null; };
  const tint = (t, rows, color) => rows.forEach(i => { t.firstChild.children[i + 1].style.background = `color-mix(in srgb,var(${color}) 22%,transparent)`; });

  ALGOS.sql_join = root => {
    const { c, out, say } = panel(root);
    const customers = [[1, 'Ada', 10], [2, 'Bora', 20], [3, 'Ceyda', 30]];
    const kind = select(c, 'JOIN türü', [['INNER JOIN', 'inner'], ['LEFT JOIN', 'left'], ['FULL JOIN', 'full']], () => draw()); kind.value = 'left';
    const count = slider(c, 'Ada’nın sipariş sayısı', 0, 4, 2, () => draw());
    const orphan = check(c, 'müşterisi NULL olan sipariş ekle', true, () => draw());
    const filter = select(c, 'tutar koşulu', [['tutar koşulu yok', ''], ['WHERE s.tutar >= 100', 'where'], ['ON … AND s.tutar >= 100', 'on']], () => draw());
    function draw() {
      const orders = [120, 60, 200, 40].slice(0, count()).map((t, i) => [i + 1, 1, t]);
      orders.push([5, 2, 50]); if (orphan.checked) orders.push([6, null, 150]);
      const used = new Set();
      let rows = [];
      customers.forEach(m => {
        const found = orders.filter(s => s[1] === m[0] && (filter.value !== 'on' || s[2] >= 100));
        found.forEach(s => { used.add(s[0]); rows.push([m, s]); });
        if (!found.length && kind.value !== 'inner') rows.push([m, null]);
      });
      if (kind.value === 'full') orders.filter(s => !used.has(s[0])).forEach(s => rows.push([null, s]));
      const before = rows.length;
      if (filter.value === 'where') rows = rows.filter(([, s]) => s && s[2] >= 100);
      const data = rows.map(([m, s]) => [show(m ? m[1] : null), show(m ? m[2] : null), show(s ? s[0] : null), show(s ? s[2] : null)]);
      const query = `SELECT m.ad, m.puan, s.id, s.tutar\nFROM musteri m\n${kind.value.toUpperCase()} JOIN siparis s ON s.musteri_id = m.id`
        + (filter.value === 'on' ? ' AND s.tutar >= 100' : '') + (filter.value === 'where' ? '\nWHERE s.tutar >= 100' : '')
        + '\nORDER BY m.id NULLS LAST, s.id;';
      const sources = el('div', 'bins');
      sources.append(titled('musteri', table(['id', 'ad', 'puan'], customers)), titled('siparis', table(['id', 'musteri_id', 'tutar'], orders.map(s => s.map(show)))));
      out.replaceChildren(sources, el('pre', 'out', query), titled('Sonuç', table(['ad', 'puan', 's.id', 'tutar'], data)));
      const ada = rows.filter(([m]) => m && m[0] === 1).length;
      let note = `${rows.length} satır. count(*) = ${rows.length}, count(s.id) = ${rows.filter(([, s]) => s).length}, sum(m.puan) = ${show(sum(rows.map(([m]) => m ? m[2] : null)))} (musteri tablosunda toplam 60).`;
      if (ada > 1) note += ` Ada ${ada} siparişle eşleştiği için ${ada} satır oldu ve 10 puanı ${ada} kez toplandı.`;
      if (filter.value === 'where') note += before > rows.length ? ` WHERE, JOIN’den sonra ${before - rows.length} satır sildi; tutarı NULL olan (eşleşmemiş müşteri) satırlar da koşulu geçemez.` : ' WHERE bu kez hiç satır silmedi.';
      if (filter.value === 'on') note += kind.value === 'inner' ? ' INNER JOIN’de koşulu ON’a yazmak ile WHERE’e yazmak aynı sonucu verir.' : ' ON koşulu yalnız kimin eşleşeceğini belirler; eşleşmeyen satır yine sonuçta kalır.';
      say.textContent = note;
    }
    draw();
  };

  ALGOS.sql_window = root => {
    const { c, out, say } = panel(root);
    const data = [[1, 'A', 1, 100], [2, 'A', 2, 300], [3, 'A', 2, 200], [4, 'A', 3, 300], [5, 'B', 1, 250], [6, 'B', 2, 150], [7, 'B', 3, 250], [8, 'B', 4, 400]];
    const fn = select(c, 'pencere fonksiyonu', [['row_number', 'row_number'], ['rank', 'rank'], ['dense_rank', 'dense_rank'], ['birikimli toplam (varsayılan çerçeve)', 'range'], ['birikimli toplam (ROWS)', 'rows'], ['lag: önceki satır', 'lag']], () => draw());
    const part = check(c, 'PARTITION BY sube', true, () => draw());
    const pick = slider(c, 'İncelenen sonuç satırı', 1, data.length, 3, () => draw());
    function draw() {
      const f = fn.value, ranking = f === 'row_number' || f === 'rank' || f === 'dense_rank';
      const key = r => ranking ? -r[3] : r[2];
      const rows = [...data].sort((a, b) => (part.checked ? a[1].localeCompare(b[1]) : 0) || key(a) - key(b) || a[0] - b[0]);
      const used = rows.map(r => {
        const same = rows.filter(x => !part.checked || x[1] === r[1]), at = same.indexOf(r);
        if (f === 'row_number') return { value: at + 1, from: same.slice(0, at + 1) };
        if (f === 'rank') { const ahead = same.filter(x => x[3] > r[3]); return { value: ahead.length + 1, from: ahead }; }
        if (f === 'dense_rank') { const ahead = same.filter(x => x[3] > r[3]); return { value: new Set(ahead.map(x => x[3])).size + 1, from: ahead }; }
        if (f === 'lag') { const prev = at ? same[at - 1] : null; return { value: prev ? prev[3] : null, from: prev ? [prev] : [] }; }
        const frame = f === 'range' ? same.filter(x => x[2] <= r[2]) : same.slice(0, at + 1);
        return { value: sum(frame.map(x => x[3])), from: frame };
      });
      const over = [part.checked ? 'PARTITION BY sube' : '', `ORDER BY ${{ row_number: 'tutar DESC, id', rank: 'tutar DESC', dense_rank: 'tutar DESC', range: 'gun', rows: 'gun, id', lag: 'gun, id' }[f]}`, f === 'rows' ? 'ROWS UNBOUNDED PRECEDING' : ''].filter(Boolean).join(' ');
      const call = { row_number: 'row_number()', rank: 'rank()', dense_rank: 'dense_rank()', range: 'sum(tutar)', rows: 'sum(tutar)', lag: 'lag(tutar)' }[f];
      const query = `SELECT id, sube, gun, tutar,\n  ${call} OVER (${over}) AS sonuc\nFROM satis\nORDER BY ${part.checked ? 'sube, ' : ''}${ranking ? 'tutar DESC' : 'gun'}, id;`;
      const at = pick() - 1, row = rows[at], res = used[at];
      const t = table(['id', 'sube', 'gun', 'tutar', 'sonuc'], rows.map((r, i) => [...r, show(used[i].value)]));
      tint(t, res.from.map(x => rows.indexOf(x)), '--warn');
      if (!res.from.includes(row)) tint(t, [at], '--acc');
      t.firstChild.children[at + 1].style.fontWeight = '700';
      out.replaceChildren(el('pre', 'out', query), t);
      const ids = res.from.map(x => x[0]).join(', ');
      const where = part.checked ? `${row[1]} şubesinde` : 'tüm tabloda';
      const text = f === 'row_number' ? `${where} sıradaki ${res.value}. satır. Eşit tutarlarda sırayı id belirliyor.`
        : f === 'rank' ? `${where} tutarı daha büyük ${res.from.length} satır var, rank = ${res.value}. Eşitler aynı sırayı alır, sonrasında numara atlanır.`
        : f === 'dense_rank' ? `${where} daha büyük ${res.value - 1} farklı tutar var, dense_rank = ${res.value}. Numara atlanmaz.`
        : f === 'lag' ? (res.value === null ? `Bu satır ${part.checked ? 'kendi bölümünün' : 'tablonun'} ilk satırı, önceki yok: sonuç NULL.` : `Önceki satır id ${ids}, sonuç ${res.value}. Fark: ${row[3]} - ${res.value} = ${row[3] - res.value}.` + (res.from[0][1] === row[1] ? '' : ' Dikkat: önceki satır başka şubeden.'))
        : `Toplama giren satırlar (id ${ids}), sonuç ${res.value}.` + (f === 'range' ? ' Varsayılan çerçevede aynı günün bütün satırları birlikte girer.' : ' ROWS çerçevesi satır satır ilerler.');
      say.textContent = `Kalın satır id ${row[0]}. Turuncu satırlar hesaba bakılanlar. ${text}`;
    }
    draw();
  };

  ALGOS.sql_index = root => {
    const { c, out, say } = panel(root);
    const sizes = [1000, 10000, 100000, 1000000, 10000000];
    const ratios = [0, 0.001, 0.01, 0.1, 0.5, 1, 5, 10, 25, 50, 100];
    const size = slider(c, 'Tablo boyutu', 0, sizes.length - 1, 2, () => draw());
    const ratio = slider(c, 'Koşula uyan satır', 0, ratios.length - 1, 2, () => draw());
    const [sizeName, ratioName] = c.querySelectorAll('.ctl span');
    const has = check(c, 'musteri_id üzerinde B-tree indeks', true, () => draw());
    const wrapped = check(c, 'koşulda sütuna işlem uygula', false, () => draw());
    const num = n => n.toLocaleString('tr');
    function draw() {
      const n = sizes[size()], p = ratios[ratio()];
      sizeName.textContent = `Tablo boyutu: ${num(n)} satır`;
      ratioName.textContent = `Koşula uyan satır: ${p ? '%' + num(p) : 'tek satır'}`;
      // Model: 100 rows per table page, 200 entries per index page, random read costs 4 sequential ones.
      const pages = n / 100, match = p ? Math.max(1, Math.round(n * p / 100)) : 1;
      let height = 1; for (let k = Math.ceil(n / 200); k > 1; k = Math.ceil(k / 200)) height++;
      const heap = Math.max(1, Math.round(pages * (1 - Math.pow(1 - 1 / pages, match))));
      const indexPages = height - 1 + Math.ceil(match / 200);
      const seqCost = pages, indexCost = 4 * (indexPages + heap);
      const usable = has.checked && !wrapped.checked, useIndex = usable && indexCost < seqCost;
      const max = Math.max(seqCost, usable ? indexCost : 0);
      const bar = (name, cost, chosen) => {
        const row = el('div', 'bar'), fill = el('i'); fill.style.width = `${Math.max(1, 100 * cost / max)}%`;
        if (!chosen) fill.style.opacity = '.35';
        row.style.gridTemplateColumns = '90px 1fr 80px';
        row.append(el('span', '', name), fill, el('span', '', num(Math.round(cost)))); return row;
      };
      const cells = el('div', 'cells'), lit = useIndex ? Math.max(1, Math.round(100 * heap / pages)) : 100;
      for (let i = 0; i < 100; i++) cells.append(el('i', Math.floor((i + 1) * lit / 100) > Math.floor(i * lit / 100) ? 'seen' : ''));
      const query = `SELECT * FROM siparis WHERE musteri_id${wrapped.checked ? ' + 0' : ''} = 42;`;
      const bars = el('div'); bars.append(el('b', '', 'Tahmini maliyet'), bar('tam tarama', seqCost, !useIndex));
      if (usable) bars.append(bar('indeks', indexCost, useIndex));
      out.replaceChildren(el('pre', 'out', query), bars, titled(`Tablo sayfaları (her kare %1; turuncu: okunan)`, cells));
      const read = useIndex ? `İndeks seçildi: ${num(indexPages)} indeks sayfası + ${num(heap)} tablo sayfası okunur (tabloda ${num(pages)} sayfa var).` : `Tam tarama seçildi: ${num(pages)} tablo sayfasının hepsi okunur.`;
      const why = !has.checked ? ' İndeks yok, başka yol da yok.'
        : wrapped.checked ? ' Koşul musteri_id değil, musteri_id + 0 üzerinde: bu indeks kullanılamaz.'
        : useIndex ? ` Uyan satır: ${num(match)}.`
        : ` Uyan satır: ${num(match)}. İndeks yolu ${num(heap)} tablo sayfasını dağınık okuyacaktı; sırayla hepsini okumak daha ucuz.`;
      say.textContent = read + why;
    }
    draw();
  };

  ALGOS.sql_tx = root => {
    const { c, out, say } = panel(root);
    const mode = select(c, 'yöntem', [['READ COMMITTED: oku, hesapla, yaz', 'rc'], ['READ COMMITTED: tek UPDATE', 'atomic'], ['SELECT … FOR UPDATE', 'lock'], ['REPEATABLE READ', 'rr']], () => reset());
    const amounts = [30, 50];
    const steps = () => mode.value === 'atomic' ? ['write', 'commit'] : ['read', 'write', 'commit'];
    let db, version, owner, tx, note;
    const fresh = () => ({ pc: 0, local: null, pending: null, seen: 0, blocked: false, failed: false, lines: [] });
    const sql = (i, step) => {
      const t = tx[i];
      if (step === 'read') return `SELECT bakiye FROM hesap WHERE id = 1${mode.value === 'lock' ? ' FOR UPDATE' : ''};`;
      if (step === 'commit') return 'COMMIT;';
      const value = mode.value === 'atomic' ? `bakiye - ${amounts[i]}` : t.local === null ? '?' : t.local - amounts[i];
      return `UPDATE hesap SET bakiye = ${value} WHERE id = 1;`;
    };
    const done = t => t.pc >= steps().length;
    function exec(i) {
      const t = tx[i], name = `T${i + 1}`;
      if (done(t) || t.blocked || t.failed) return false;
      const step = steps()[t.pc], needsLock = step === 'write' || (step === 'read' && mode.value === 'lock');
      if (needsLock && owner !== null && owner !== i) { t.blocked = true; note = `${name} satır kilidini bekliyor: kilit T${owner + 1}’de.`; return true; }
      if (step === 'write' && mode.value === 'rr' && version !== t.seen) {
        t.failed = true; t.lines.push('ERROR: could not serialize access due to concurrent update');
        note = `${name} hata aldı: okuduktan sonra satır başkasınca değiştirilip COMMIT edilmiş.`; return true;
      }
      const text = sql(i, step);
      if (needsLock) owner = i;
      if (step === 'read') { t.local = db; t.seen = version; t.lines.push(`${text}  → ${db}`); note = `${name} bakiyeyi ${db} olarak okudu.`; }
      if (step === 'write') { t.pending = (mode.value === 'atomic' ? db : t.local) - amounts[i]; t.lines.push(text); note = `${name} ${t.pending} yazdı; COMMIT’e kadar satır kilitli ve diğer işlem eski değeri görür.`; }
      if (step === 'commit') { db = t.pending; version++; owner = null; t.lines.push(text); note = `${name} COMMIT etti, bakiye artık ${db}.`; }
      t.pc++;
      const other = tx[1 - i];
      if (step === 'commit' && other.blocked) { const before = note; other.blocked = false; exec(1 - i); note = `${before} Bekleyen komut çalıştı. ${note}`; }
      return true;
    }
    const reset = () => { db = 100; version = 0; owner = null; tx = [fresh(), fresh()]; note = 'Başlangıç bakiyesi 100. T1 30, T2 50 çekecek; doğru son bakiye 20. Adımları istediğin sırayla ilerlet.'; draw(); };
    const interleave = () => { reset(); while (exec(0) | exec(1)); draw(); };
    const serial = () => { reset(); while (exec(0)); while (exec(1)); draw(); };
    button(c, 'İç içe çalıştır', () => interleave());
    button(c, 'Sırayla çalıştır', () => serial(), 'ghost');
    button(c, 'Baştan', () => reset(), 'ghost');
    function draw() {
      const row = el('div', 'bins');
      tx.forEach((t, i) => {
        const b = el('div', 'bin ' + (done(t) ? 'acc' : ''));
        b.style.flex = '1 1 260px'; b.style.minWidth = '0';
        b.append(el('b', '', `T${i + 1}: ${amounts[i]} çek`));
        const log = el('pre', 'out', t.lines.join('\n') || 'henüz komut yok'); log.style.overflowWrap = 'anywhere'; b.append(log);
        const step = steps()[t.pc];
        if (t.failed) button(b, 'ROLLBACK ve yeniden dene', () => { tx[i] = fresh(); note = `T${i + 1} geri alındı; baştan, yeni veriyle deneyecek.`; draw(); });
        else {
          const next = button(b, done(t) ? 'bitti' : t.blocked ? 'kilit bekliyor' : `çalıştır: ${{ read: 'SELECT', write: 'UPDATE', commit: 'COMMIT' }[step]}`, () => { exec(i); draw(); });
          next.disabled = done(t) || t.blocked;
        }
        row.append(b);
      });
      out.replaceChildren(el('div', 'card', `Kaydedilmiş (COMMIT edilmiş) bakiye: ${db}`), row);
      say.textContent = note + (tx.every(done) ? (db === 20 ? ' İki çekim de işlendi: sonuç doğru.' : ` Kayıp güncelleme: 80 çekildi ama bakiye ${db}. Bir işlemin yazdığı ezildi.`) : '');
    }
    reset();
  };

  ALGOS.sql_model = root => {
    const { c, out, say } = panel(root);
    const design = select(c, 'tasarım', [['Tek geniş tablo', 'flat'], ['Normalize tablolar', 'norm'], ['Yıldız şema', 'star']], () => reset());
    const partial = check(c, 'tek tabloda güncelleme yalnız ilk satırı değiştirsin', false, () => reset());
    const history = check(c, 'yıldız şemada müşteri geçmişini sakla', false, () => reset());
    let customers, orders, moved, ordered, note;
    // customers: [key, id, name, city, current]; orders: [id, customer key, product, amount, city written in the flat row]
    const current = id => customers.find(m => m[1] === id && m[4]);
    const move = () => {
      if (moved) { note = 'Ada zaten İzmir’de.'; return draw(); }
      moved = true;
      const ada = current(1);
      if (design.value === 'flat') {
        const mine = orders.filter(o => o[1] === ada[0]);
        (partial.checked ? mine.slice(0, 1) : mine).forEach(o => { o[4] = 'İzmir'; });
        ada[3] = 'İzmir';
        note = partial.checked ? 'Yalnız 1 satır güncellendi: aynı müşteri artık iki şehirde görünüyor (güncelleme anomalisi).' : `Aynı bilgi için ${mine.length} satır güncellendi.`;
      } else if (design.value === 'star' && history.checked) {
        ada[4] = false; customers.push([4, 1, 'Ada', 'İzmir', true]);
        note = 'dim_musteri’ye yeni sürüm eklendi (SCD tip 2). Eski satışlar eski anahtarda, yani Ankara’da kalır.';
      } else {
        ada[3] = 'İzmir';
        note = `1 satır güncellendi. Eski satışlar da artık İzmir raporunda çıkar${design.value === 'star' ? ' (SCD tip 1: üzerine yazma)' : ''}.`;
      }
      draw();
    };
    const order = () => {
      if (ordered) { note = 'Yeni sipariş zaten eklendi.'; return draw(); }
      ordered = true; const ada = current(1);
      orders.push([5, ada[0], 'kalem', 100, ada[3]]);
      note = `Ada 100 TL’lik yeni sipariş verdi; o anki şehri ${ada[3]}.`; draw();
    };
    const remove = () => {
      const at = orders.findIndex(o => o[0] === 3);
      if (at < 0) { note = 'Sipariş 3 zaten silinmiş.'; return draw(); }
      orders.splice(at, 1);
      note = design.value === 'flat' ? 'Sipariş 3 silindi ve Bora hakkındaki bütün bilgi de gitti (silme anomalisi).' : 'Sipariş 3 silindi; Bora’nın kaydı müşteri tablosunda duruyor.';
      draw();
    };
    const add = () => {
      if (customers.some(m => m[2] === 'Deniz')) { note = 'Deniz zaten kayıtlı.'; return draw(); }
      if (design.value === 'flat') note = 'Deniz eklenemiyor: bu tabloda her satır bir sipariş ve siparis_id zorunlu (ekleme anomalisi).';
      else { customers.push([5, 4, 'Deniz', 'Konya', true]); note = 'Deniz siparişi olmadan kaydedildi.'; }
      draw();
    };
    button(c, 'Ada İzmir’e taşındı', () => move());
    button(c, 'Ada yeni sipariş verdi', () => order());
    button(c, 'Sipariş 3’ü sil', () => remove());
    button(c, 'Siparişsiz müşteri ekle', () => add());
    button(c, 'Baştan', () => reset(), 'ghost');
    const reset = () => {
      customers = [[1, 1, 'Ada', 'Ankara', true], [2, 2, 'Bora', 'İzmir', true], [3, 3, 'Ceyda', 'Bursa', true]];
      orders = [[1, 1, 'kitap', 240, 'Ankara'], [2, 1, 'kalem', 30, 'Ankara'], [3, 2, 'çanta', 400, 'İzmir'], [4, 3, 'kitap', 120, 'Bursa']];
      moved = ordered = false; note = 'Bir olay seç ve tablolarda neyin değiştiğine bak.'; draw();
    };
    function draw() {
      const who = key => customers.find(m => m[0] === key);
      const city = o => design.value === 'flat' ? o[4] : who(o[1])[3];
      const category = p => p === 'kitap' ? 'yayın' : p === 'kalem' ? 'kırtasiye' : 'aksesuar';
      let tables;
      if (design.value === 'flat') {
        tables = [titled('satis', table(['siparis_id', 'musteri', 'sehir', 'urun', 'kategori', 'tutar'], orders.map(o => [o[0], who(o[1])[2], o[4], o[2], category(o[2]), o[3]])))];
      } else {
        const star = design.value === 'star', products = ['kitap', 'kalem', 'çanta'];
        const head = star ? ['musteri_key', 'musteri_id', 'ad', 'sehir', 'guncel'] : ['id', 'ad', 'sehir'];
        const body = customers.map(m => star ? [m[0], m[1], m[2], m[3], m[4] ? 'evet' : 'hayır'] : [m[1], m[2], m[3]]);
        tables = [
          titled(star ? 'dim_musteri' : 'musteri', table(head, body)),
          titled(star ? 'dim_urun' : 'urun', table([star ? 'urun_key' : 'id', 'ad', 'kategori'], products.map((p, i) => [i + 1, p, category(p)]))),
          titled(star ? 'fact_satis' : 'siparis', table(['siparis_id', star ? 'musteri_key' : 'musteri_id', star ? 'urun_key' : 'urun_id', 'tutar'], orders.map(o => [o[0], star ? o[1] : who(o[1])[1], products.indexOf(o[2]) + 1, o[3]]))),
        ];
      }
      const report = new Map();
      orders.forEach(o => report.set(city(o), (report.get(city(o)) || 0) + o[3]));
      const ranked = [...report].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'tr'));
      out.replaceChildren(...tables, titled('Rapor: şehre göre ciro', table(['sehir', 'ciro'], ranked)));
      say.textContent = note;
    }
    reset();
  };
})();
