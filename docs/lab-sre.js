// SRE path labs. Simplified, deterministic models; everything runs in the browser.
(() => {
  const { ALGOS, el, slider, button, panel, table, rand } = window.LAB;
  const num = (v, digits = 0) => v.toLocaleString('tr', { maximumFractionDigits: digits });
  const select = (parent, label, options, onChange) => {
    const s = el('select'); s.setAttribute('aria-label', label); s.style.maxWidth = '100%';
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

  ALGOS.sre_slo = root => {
    const { c, out, say } = panel(root);
    const slo = select(c, 'SLO', [['SLO %99', 99], ['SLO %99,5', 99.5], ['SLO %99,9', 99.9], ['SLO %99,99', 99.99]], () => draw());
    slo.value = '99.9';
    const traffic = slider(c, 'Saniyede istek', 1, 500, 50, () => draw());
    const minutes = slider(c, 'Arıza süresi (dk)', 0, 180, 20, () => draw());
    const share = slider(c, 'Arızada hata oranı (%)', 0, 100, 100, () => draw());
    function draw() {
      const total = traffic() * 28 * 86400, budget = total * (100 - Number(slo.value)) / 100;
      const bad = traffic() * minutes() * 60 * share() / 100, used = 100 * bad / budget;
      out.replaceChildren(
        table(['28 günde', 'istek'], [['geçerli', num(total)], ['bütçe (izin verilen kötü)', num(budget)], ['bu arızada kötü', num(bad)]]),
        bar('harcanan', used, 100, `%${num(used)}`, used > 100));
      say.textContent = (used > 100 ? 'Bütçe aşıldı: yayınları yavaşlat, güvenilirlik işine dön.' : `Bütçenin %${num(100 - used)} kadarı duruyor.`)
        + ' Trafiği değiştirince yüzde aynı kalır: sabit trafikte bütçe, süre ve oranla harcanır.';
    }
    draw();
  };

  ALGOS.sre_percentile = root => {
    const { c, out, say } = panel(root);
    const slowShare = slider(c, 'Yavaş sunucunun trafik payı (%)', 0, 50, 4, () => draw());
    const slowMs = slider(c, 'Yavaş sunucunun süresi (ms)', 200, 3000, 700, () => draw());
    const q = (values, p) => values.length ? values[Math.max(0, Math.ceil(p * values.length / 100) - 1)] : null;
    function draw() {
      const n = 1000, slowCount = n * slowShare() / 100, r = rand(42);
      const make = (count, base) => Array.from({ length: count }, () => Math.round(base * (0.85 + 0.3 * r()))).sort((a, b) => a - b);
      const a = make(n - slowCount, 100), b = make(slowCount, slowMs()), all = [...a, ...b].sort((x, y) => x - y);
      const ms = v => v === null ? 'istek yok' : `${num(v)} ms`;
      const mean = list => list.length ? Math.round(list.reduce((s, v) => s + v, 0) / list.length) : null;
      out.replaceChildren(table(['ölçü', 'sunucu A', 'sunucu B', 'hepsi'], [
        ['ortalama', ms(mean(a)), ms(mean(b)), ms(mean(all))],
        ['p50', ms(q(a, 50)), ms(q(b, 50)), ms(q(all, 50))],
        ['p95', ms(q(a, 95)), ms(q(b, 95)), ms(q(all, 95))],
        ['p99', ms(q(a, 99)), ms(q(b, 99)), ms(q(all, 99))]]));
      let text = `1000 istek, ${num(slowCount)} tanesi B’de. Gerçek p95: ${ms(q(all, 95))}. `;
      if (b.length) text += `İki p95’in ortalaması ${ms(Math.round((q(a, 95) + q(b, 95)) / 2))}: trafik payını hesaba katmaz. `;
      text += slowShare() > 5 ? 'Yavaş pay %5’i geçince p95 yavaş grubun içine düşer.' : 'Yavaş pay %5’in altında: p95 bu grubu göstermez, p99’a bak.';
      say.textContent = text;
    }
    draw();
  };

  ALGOS.sre_burn = root => {
    const { c, out, say } = panel(root);
    const rate = slider(c, 'Hata oranı (binde)', 1, 100, 50, () => draw());
    const length = slider(c, 'Arıza süresi (dk)', 1, 600, 60, () => draw());
    const rules = [['uyandır: 1 sa + 5 dk, burn 14,4', 60, 14.4], ['uyandır: 6 sa + 30 dk, burn 6', 360, 6], ['iş kaydı: 3 gün + 6 sa, burn 1', 4320, 1]];
    function draw() {
      const e = rate() / 1000, burn = e / 0.001, used = 100 * burn * length() / (30 * 24 * 60);
      // Constant traffic, no errors before the incident: the long window needs window * threshold / e minutes.
      const rows = rules.map(([name, window, factor]) => {
        const at = e > factor * 0.001 ? Math.floor(window * factor * 0.001 / e) + 1 : null;
        return [name, at !== null && at <= length() ? `${num(at)}. dakikada` : 'çalmaz'];
      });
      out.replaceChildren(table(['kural (SLO %99,9)', 'uyarı'], rows), bar('bütçe', used, 100, `%${num(used, 1)}`, used > 100));
      say.textContent = `Burn rate ${num(burn, 1)}. ${num(length())} dakikalık arıza 30 günlük bütçenin %${num(used, 1)} kadarını yer.`
        + (rows.every(r => r[1] === 'çalmaz') ? ' Hiçbir kural çalmaz: ya önemsiz ya da eşiklerin kaçırdığı bir arıza.' : '');
    }
    draw();
  };

  ALGOS.sre_trace = root => {
    const { c, out, say } = panel(root);
    // [name, depth, start, duration]
    const cases = {
      db: [[['web /buy', 0, 0, 940], ['order /order', 1, 10, 920], ['SELECT stock', 2, 30, 870], ['payment /pay', 2, 905, 20]],
        'Sürenin çoğu tek bir sorguda. Sorgu planına bak (indeks, kilit).'],
      loop: [[['web /cart', 0, 0, 640], ['order /cart', 1, 10, 620], ...Array.from({ length: 6 }, (_, i) => [`SELECT item ${i + 1}`, 2, 20 + i * 100, 95])],
        'Aynı sorgu art arda tekrarlanıyor (N+1). Her biri hızlı, toplamı yavaş: tek sorguda topla.'],
      timeout: [[['web /buy', 0, 0, 3050], ['order /order', 1, 10, 3030], ['payment /pay (deneme 1)', 2, 30, 1000], ['payment /pay (deneme 2)', 2, 1030, 1000], ['payment /pay (deneme 3)', 2, 2030, 1000]],
        'Ödeme çağrısı 1 sn sınırında üç kez kesiliyor. Bağımlılık yavaş ve denemeler süreyi üçe katlıyor.'],
    };
    const pick = select(c, 'senaryo', [['yavaş ödeme sayfası', 'db'], ['yavaş sepet', 'loop'], ['ara sıra 3 saniye', 'timeout']], () => draw());
    const propagate = check(c, 'traceparent iletiliyor', true, () => draw());
    function draw() {
      const [spans, verdict] = cases[pick.value], total = spans[0][3];
      const shown = propagate.checked ? spans : spans.filter(s => s[1] === 0);
      out.replaceChildren(...shown.map(([name, depth, start, duration]) => {
        const row = el('div'), label = el('div', 'line', `${'· '.repeat(depth)}${name}: ${num(duration)} ms`);
        const fill = el('div'); Object.assign(fill.style, { marginLeft: `${100 * start / total}%`, width: `${100 * duration / total}%`, height: '8px', background: 'var(--acc)', borderRadius: '4px' });
        row.append(label, fill); return row;
      }));
      say.textContent = propagate.checked ? verdict
        : `Yalnız ${spans[0][0]} görünüyor: ${num(total)} ms, ama nerede harcandığı belli değil. Alt servislerin span’leri başka kimlikler altında kayboldu.`;
    }
    draw();
  };

  ALGOS.sre_incident = root => {
    const { c, out, say } = panel(root);
    // Each option: [text, minutes it costs, whether it stops the errors, feedback]
    const steps = [
      ['14:05. Uyarı: ödeme isteklerinin %30’u hata veriyor. 14:00’te yayın yapıldı. İlk iş?', [
        ['Olay ilan et, rolleri belirle', 2, false, 'İyi: kimin ne yaptığı belli, iletişim başlar.'],
        ['Sessizce koda bakmaya başla', 25, false, 'Başkaları habersiz; biri aynı anda başka bir şeyi değiştirebilir.']]],
      ['Loglarda yeni sürümden gelen bir hata var; neden henüz belli değil.', [
        ['Son yayını geri al', 5, true, 'Etki durdu. Neden artık baskı altında olmadan araştırılabilir.'],
        ['Kök nedeni bulup üretimde düzelt', 40, true, 'Düzeldi, ama kullanıcılar bu süre boyunca hata aldı ve aceleyle yazılan kod yeni risk taşır.'],
        ['Bütün servisleri yeniden başlat', 8, false, 'Hata sürüyor; bellekteki kanıtın bir kısmı da gitti.']]],
      ['Hatalar kesildi. Kapanıştan önce?', [
        ['Metrikle doğrula, durum mesajı yaz', 5, true, 'Kapanış ölçüme dayanıyor.'],
        ['Hemen kapat', 0, true, 'Doğrulanmamış kapanış: olay geri dönebilir.']]]];
    let at, minute, lost, fixed, log;
    const reset = () => { at = 0; minute = 0; lost = 0; fixed = false; log = []; draw(); };
    function choose([text, cost, stops, feedback]) {
      // 100 checkout requests per minute, 30 % failing until the errors are stopped.
      minute += cost; if (!fixed) lost += cost * 30;
      log.push(`+${cost} dk  ${text}: ${feedback}`);
      if (at === 1 && !stops) { say.textContent = feedback + ' Başka bir adım dene.'; draw(true); return; }
      if (stops) fixed = true;
      at++; say.textContent = feedback; draw(true);
    }
    function draw(keep) {
      c.replaceChildren();
      if (at < steps.length) steps[at][1].forEach(option => button(c, option[0], () => choose(option), 'ghost'));
      button(c, 'Baştan', reset);
      out.replaceChildren(el('div', 'line', at < steps.length ? steps[at][0] : 'Olay kapandı. Şimdi sıra postmortemde.'),
        table(['geçen süre', 'başarısız ödeme (yaklaşık)'], [[`${minute} dk`, num(lost)]]),
        ...(log.length ? [el('pre', 'out', log.join('\n'))] : []));
      if (!keep) say.textContent = 'Bir karar seç.';
    }
    reset();
  };

  ALGOS.sre_retry = root => {
    const { c, out, say } = panel(root);
    const fail = slider(c, 'Bir denemenin hata olasılığı (%)', 0, 100, 100, () => draw());
    const retries = slider(c, 'Katman başına yeniden deneme', 0, 5, 3, () => draw());
    const layers = slider(c, 'Deneyen katman sayısı', 1, 4, 3, () => draw());
    const budget = check(c, 'deneme bütçesi %10', false, () => draw());
    function draw() {
      const p = fail() / 100;
      let perLayer = 0;
      for (let i = 0; i <= retries(); i++) perLayer += p ** i;   // attempt i happens if the i before it failed
      if (budget.checked) perLayer = Math.min(perLayer, 1.1);
      const worst = (budget.checked ? 1.1 : retries() + 1) ** 4;
      const rows = Array.from({ length: layers() }, (_, i) => bar(`katman ${i + 1}`, perLayer ** (i + 1), worst, `×${num(perLayer ** (i + 1), 1)}`, perLayer ** (i + 1) >= 3));
      out.replaceChildren(...rows);
      say.textContent = `Tek kullanıcı isteği en alttaki sisteme ortalama ${num(perLayer ** layers(), 2)} deneme gönderir. `
        + (p === 0 ? 'Hata yokken deneme de yok.' : budget.checked ? 'Bütçe her katmanı en fazla 1,1 katta tutar.' : 'Hata yaygınlaştıkça yük tam da sistemin en zayıf anında büyür.')
        + ' (Model: her deneme aynı olasılıkla ve bağımsız hata alır.)';
    }
    draw();
  };

  ALGOS.sre_overload = root => {
    const { c, out, say } = panel(root);
    const load = slider(c, 'Yük (kapasitenin yüzdesi)', 50, 300, 200, () => draw());
    const seconds = slider(c, 'Geçen süre (sn)', 5, 120, 60, () => draw());
    const limited = check(c, 'kuyruk sınırı 100 istek', false, () => draw());
    function draw() {
      const capacity = 100, deadline = 2, arrive = load();          // requests per second
      let queue = 0, good = 0, late = 0, rejected = 0;
      for (let t = 0; t < seconds(); t++) {
        let accepted = arrive;
        if (limited.checked) accepted = Math.min(arrive, 100 - queue);
        rejected += arrive - accepted; queue += accepted;
        const done = Math.min(capacity, queue);
        // Waiting time of the requests served now: how long the backlog took to drain.
        if ((queue - done) / capacity < deadline) good += done; else late += done;
        queue -= done;
      }
      const max = capacity * seconds();
      out.replaceChildren(bar('yararlı iş', good, max, num(good), false), bar('boşa iş', late, max, num(late), late > 0),
        bar('reddedilen', rejected, max, num(rejected), false), bar('kuyrukta', queue, max, num(queue), queue > 200));
      say.textContent = (arrive <= capacity ? 'Yük kapasitenin altında: kuyruk oluşmaz.'
        : limited.checked ? 'Fazlası en başta reddedilir; kabul edilenler zamanında biter.'
          : 'Kuyruk büyüyor: bir süre sonra cevapları bekleyen kimse kalmaz.') + ' (Basit model: saniyede 100 istek kapasite.)';
    }
    draw();
  };
  ALGOS.sre_capacity = root => {
    const { c, out, say } = panel(root);
    const rate = slider(c, 'Gelen istek (istek/sn)', 50, 2000, 600, () => draw());
    const svc = slider(c, 'İstek başına işlem süresi (ms)', 10, 200, 50, () => draw());
    const workers = slider(c, 'Sunucu başına eşzamanlı işçi', 1, 16, 4, () => draw());
    const target = slider(c, 'Hedef doluluk (%)', 40, 90, 60, () => draw());
    function draw() {
      const S = svc() / 1000;
      const busy = rate() * S;                                  // Little's law: workers busy on average = rate x time
      const perServer = workers();
      const need = Math.ceil(busy / (perServer * target() / 100));
      const rho = Math.min(busy / (need * perServer), 0.99);
      const wait = S / (1 - rho);                               // M/M/1 mean response time, a rough guide
      const max = Math.max(need * perServer, busy) * 1.2;
      out.replaceChildren(
        bar('ortalama meşgul işçi (λ×S)', busy, max, num(busy, 1), false),
        bar('kurulu işçi', need * perServer, max, `${need} sunucu × ${perServer} = ${need * perServer}`, false),
        bar('gerçek doluluk', rho, 1, `%${num(rho * 100, 0)}`, rho > 0.8),
        bar('yanıt süresi (M/M/1)', wait, S * 20, `${num(wait * 1000, 0)} ms`, wait > 3 * S));
      say.textContent = `Hedef %${target()} dolulukta ${need} sunucu gerekir. Biri düşerse doluluk %${num(Math.min(busy / ((need - 1) * perServer), 9.99) * 100, 0)} olur`
        + (need > 1 && busy / ((need - 1) * perServer) >= 1 ? ': kapasite yetmez.' : '.') + ' (Kaba model: rastgele varış, tek kuyruk.)';
    }
    draw();
  };
  ALGOS.sre_pipeline = root => {
    const { c, out, say } = panel(root);
    const rebuild = check(c, 'her ortamda yeniden derle', false, () => draw());
    const dep = slider(c, 'Hazırlık ile üretim arasında çıkan bağımlılık sürümü', 0, 5, 1, () => draw());
    function draw() {
      const stage = (n) => (n * 2654435761 >>> 0).toString(16).slice(0, 6);   // stands for a content hash
      const staging = stage(1);
      const production = rebuild.checked ? stage(1 + dep()) : staging;
      const same = staging === production;
      out.replaceChildren(
        bar('hazırlık ortamı', 1, 1, `paket ${staging}`, false),
        bar('üretim', 1, 1, `paket ${production}`, !same));
      say.textContent = same ? 'Test edilen paket ile üretime çıkan aynı: hazırlıkta geçen test üretim için de geçerli.'
        : 'Üretimde test edilmemiş bir paket çalışıyor: aynı kaynak kodu, farklı bağımlılık.';
    }
    draw();
  };
  ALGOS.sre_canary = root => {
    const { c, out, say } = panel(root);
    const bad = slider(c, 'Canary hata oranı (%)', 0, 20, 8, () => draw());
    const seen = slider(c, 'Canary’nin gördüğü istek', 10, 2000, 1000, () => draw());
    const extra = slider(c, 'İzin verilen fark (puan)', 0, 5, 1, () => draw());
    function draw() {
      const base = 0.5, minRequests = 200;                       // baseline error rate in percent
      let verdict, why;
      if (seen() < minRequests) { verdict = 'bekle'; why = 'karar için yeterli istek yok'; }
      else if (bad() > base + extra()) { verdict = 'geri al'; why = `canary %${num(bad(), 1)} hata, taban %${base}`; }
      else { verdict = 'ilerlet'; why = `canary %${num(bad(), 1)} hata, taban %${base}`; }
      const max = Math.max(20, bad());
      out.replaceChildren(bar('taban hata (%)', base, max, `%${base}`, false), bar('canary hata (%)', bad(), max, `%${num(bad(), 1)}`, bad() > base + extra()),
        bar('gözlenen istek', seen(), 2000, num(seen()), seen() < minRequests));
      say.textContent = `Karar: ${verdict} (${why}). Az istekle hata oranı güvenilmezdir: 50 istekte tek hata %2 eder.`;
    }
    draw();
  };
  ALGOS.sre_quorum = root => {
    const { c, out, say } = panel(root);
    const nodes = slider(c, 'Düğüm sayısı', 3, 9, 3, () => draw());
    const down = slider(c, 'Çöken ya da ayrı kalan düğüm', 0, 8, 1, () => draw());
    function draw() {
      const n = nodes(), alive = Math.max(n - down(), 0), need = Math.floor(n / 2) + 1, tolerate = n - need;
      const ok = alive >= need;
      out.replaceChildren(bar('ulaşılabilir düğüm', alive, n, `${alive} / ${n}`, !ok), bar('gereken çoğunluk', need, n, String(need), false),
        bar('dayanılan kayıp', tolerate, n, `${tolerate} düğüm`, false));
      say.textContent = ok ? `Çoğunluk (${need}) var: yazma ve lider seçimi çalışır. ${n} düğüm en çok ${tolerate} kaybı kaldırır.`
        : `Çoğunluk (${need}) yok: yazmalar kabul edilmez. Veri güvende kalır ama servis yazmaya kapanır. Çift sayı eklemek dayanıklılığı artırmaz: 4 düğüm de 1 kaybı kaldırır.`;
    }
    draw();
  };
})();
