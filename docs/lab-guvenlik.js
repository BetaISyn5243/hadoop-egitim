// Security track labs. Simulations only: user input is shown with textContent and never executed.
(() => {
  const { ALGOS, el, slider, button, panel, box, table } = window.LAB;

  const check = (parent, label, checked, onChange) => {
    const wrap = el('label', 'check'), input = el('input');
    input.type = 'checkbox'; input.checked = checked; input.onchange = onChange;
    wrap.append(input, ' ' + label); parent.append(wrap);
    return input;
  };
  const choice = (parent, label, options, onChange) => {
    const s = el('select');
    s.setAttribute('aria-label', label); s.style.maxWidth = '100%';
    options.forEach(([value, text]) => s.append(new Option(text, value)));
    s.onchange = onChange; parent.append(s);
    return s;
  };
  const textField = (parent, label, value, onInput) => {
    const input = el('input');
    input.value = value; input.setAttribute('aria-label', label); input.oninput = onInput;
    input.style.maxWidth = '100%'; parent.append(input);
    return input;
  };
  const code = text => { const p = el('pre', 'out', text); p.style.overflowWrap = 'anywhere'; return p; };
  const wrapBox = (title, items, cls) => {
    const b = box(title, items, cls);
    b.style.maxWidth = '100%'; b.style.overflowWrap = 'anywhere';
    return b;
  };
  const group = parent => {
    const g = el('div', 'controls');
    g.style.margin = '0'; g.style.width = '100%'; parent.append(g);
    return g;
  };

  // A tiny evaluator for WHERE clauses made of =, AND, OR, strings, numbers and two columns.
  const parseWhere = sql => {
    const tokens = [], pattern = /\s+|(--[^\n]*)|('(?:[^']|'')*')|(=)|(\d+)|([\p{L}_][\p{L}\p{N}_]*)/uy;
    while (pattern.lastIndex < sql.length) {
      const m = pattern.exec(sql);
      if (!m) return null;
      if (m[2]) tokens.push({ type: 'str', value: m[2].slice(1, -1).replace(/''/g, "'"), raw: m[2] });
      else if (m[3]) tokens.push({ type: '=', raw: '=' });
      else if (m[4]) tokens.push({ type: 'num', value: m[4], raw: m[4] });
      else if (m[5]) tokens.push({ type: /^(and|or)$/i.test(m[5]) ? m[5].toUpperCase() : 'col', value: m[5], raw: m[5] });
    }
    let i = 0;
    const operand = () => {
      const t = tokens[i++];
      if (!t || !(t.type === 'str' || t.type === 'num' || (t.type === 'col' && /^(musteri|urun)$/.test(t.value)))) throw new Error('syntax');
      return t;
    };
    const comparison = () => {
      const left = operand();
      if (tokens[i++]?.type !== '=') throw new Error('syntax');
      return [left, operand()];
    };
    const andGroup = () => { const list = [comparison()]; while (tokens[i]?.type === 'AND') { i++; list.push(comparison()); } return list; };
    try {
      const groups = [andGroup()];
      while (tokens[i]?.type === 'OR') { i++; groups.push(andGroup()); }
      return i === tokens.length ? groups : null;
    } catch { return null; }
  };

  ALGOS.guvenlik_sqli = root => {
    const { c, out, say } = panel(root);
    const rows = [['kullanici1', 'kalem'], ['kullanici1', "O'Reilly"], ['kullanici2', 'kalem'], ['kullanici2', 'kulaklık'], ['kullanici3', 'maaş raporu']];
    const input = textField(c, 'aranan ürün', 'kalem', () => draw());
    const mode = choice(c, 'sorgu nasıl kuruluyor', [['concat', 'metin birleştirme'], ['param', 'parametreli sorgu']], () => draw());
    const validate = check(c, 'girdi doğrulaması (harf, rakam, boşluk, kesme; en çok 30)', false, () => draw());
    const examples = group(c);
    [['normal', 'kalem'], ['kesme işaretli ad', "O'Reilly"], ['koşul ekleyen girdi', "x' OR '1'='1"]].forEach(([label, value]) =>
      button(examples, label, () => { input.value = value; draw(); }, 'ghost'));
    const prefix = "SELECT musteri, urun FROM siparis\nWHERE musteri = 'kullanici1' AND urun = ";

    function draw() {
      const value = input.value, safe = mode.value === 'param';
      if (validate.checked && !/^[\p{L}\p{N} ']{0,30}$/u.test(value)) {
        out.replaceChildren(wrapBox('Doğrulama', ['reddedildi'], 'acc'));
        say.textContent = 'Girdi izin listesine uymuyor, sorgu hiç çalışmadı. Bu yararlı bir ikinci katman. Ama O’Reilly gibi gerçek değerler için kesme işaretine izin vermek zorundasın; asıl koruma bu değil, parametreli sorgu.';
        return;
      }
      const text = code('');
      const marked = el('b', '', safe ? '?' : `'${value}'`);
      marked.style.color = 'var(--warn)';
      text.append(prefix, marked);
      const structure = el('div', 'bins');
      let result = [], error = false, changed = false;
      if (safe) {
        structure.append(wrapBox('Sorgu yapısı (değerden önce sabit)', ['musteri = ?', 'urun = ?'], 'acc'), wrapBox('Ayrı gönderilen değerler', ["1: kullanici1", `2: ${value || '(boş)'}`]));
        result = rows.filter(r => r[0] === 'kullanici1' && r[1] === value);
      } else {
        const groups = parseWhere(`musteri = 'kullanici1' AND urun = '${value}'`);
        if (!groups) { error = true; structure.append(wrapBox('Sorgu yapısı', ['sözdizimi hatası'])); }
        else {
          groups.forEach((list, i) => {
            if (i) structure.append(el('div', 'arrow', 'VEYA'));
            structure.append(wrapBox(`Koşul grubu ${i + 1}`, list.map(([a, b]) => `${a.raw} = ${b.raw}`), i ? '' : 'acc'));
          });
          // The intended query is one AND group whose last operand is exactly the typed value.
          changed = groups.length !== 1 || groups[0].length !== 2 || groups[0][1][1].type !== 'str' || groups[0][1][1].value !== value;
          const read = (t, r) => t.type === 'col' ? ['str', r[t.value === 'musteri' ? 0 : 1]] : [t.type, t.value];
          result = rows.filter(r => groups.some(list => list.every(([a, b]) => { const x = read(a, r), y = read(b, r); return x[0] === y[0] && x[1] === y[1]; })));
        }
      }
      out.replaceChildren(text, structure, error ? el('div', 'line', 'Sonuç yok: veritabanı sorguyu reddetti.') : table(['musteri', 'urun'], result.length ? result : [['(satır yok)', '']]));
      const foreign = result.filter(r => r[0] !== 'kullanici1').length;
      say.textContent = safe ? `${result.length} satır döndü. Değerin içinde tırnak ya da OR olsa da yalnız urun ile karşılaştırılan bir metindir; sorgunun yapısı değişmez.`
        : error ? 'Girdideki tırnak (ya da başka bir işaret) sorgunun yapısını bozdu. Dürüst bir kullanıcı bile hata alabilir.'
        : foreign ? `kullanici1 arama yaptı ama başka müşterilerin ${foreign} satırı döndü: girdi artık veri değil, sorgunun parçası.`
        : changed ? `${result.length} satır döndü, ama veritabanının okuduğu sorgu senin kurmak istediğin sorgu değil: girdinin bir kısmı SQL olarak yorumlandı.`
        : `${result.length} satır döndü. Bu girdide sorun görünmüyor ama yapı hâlâ girdiye bağlı; diğer örnekleri dene.`;
    }
    draw();
  };

  const b64url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const encode = obj => b64url(new TextEncoder().encode(JSON.stringify(obj)));
  const unb64url = text => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), ch => ch.charCodeAt(0));

  ALGOS.guvenlik_token = root => {
    const { c, out, say } = panel(root);
    const life = slider(c, 'Token ömrü (dakika)', 5, 60, 15, () => draw());
    const passed = slider(c, 'Girişten beri geçen (dakika)', 0, 60, 5, () => draw());
    const tamper = check(c, 'içerikte rol admin yapıldı', false, () => draw());
    const verify = check(c, 'sunucu imzayı doğruluyor', true, () => draw());
    const denylist = check(c, 'sunucu iptal listesine bakıyor', false, () => draw());
    let loggedOut = false, run = 0, keyPromise;
    const logout = button(c, '', () => { loggedOut = !loggedOut; draw(); }, 'ghost');
    const base = 1800000000;

    async function draw() {
      const mine = ++run;
      logout.textContent = loggedOut ? 'Yeniden giriş yap' : 'Çıkış yap';
      if (!window.crypto?.subtle) { say.textContent = 'Bu deney https üzerinden çalışır.'; return; }
      keyPromise ??= crypto.subtle.generateKey({ name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
      const key = await keyPromise;
      const header = encode({ alg: 'HS256', typ: 'JWT' });
      const claims = { sub: 'kullanici1', rol: 'user', jti: 'token-1', exp: base + life() * 60 };
      const signature = b64url(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${header}.${encode(claims)}`)));
      const payload = encode(tamper.checked ? { ...claims, rol: 'admin' } : claims);
      const signatureOk = await crypto.subtle.verify('HMAC', key, unb64url(signature), new TextEncoder().encode(`${header}.${payload}`));
      if (mine !== run) return;
      const seen = JSON.parse(new TextDecoder().decode(unb64url(payload)));
      const expired = base + passed() * 60 >= seen.exp, revoked = denylist.checked && loggedOut;
      const signatureRejects = verify.checked && !signatureOk;
      const accepted = !signatureRejects && !expired && !revoked;
      const parts = el('div', 'bins');
      parts.append(wrapBox('başlık', [header]), wrapBox('içerik', [payload]), wrapBox('imza', [signature], 'acc'));
      out.replaceChildren(parts,
        el('div', 'arrow', '↓ anahtar olmadan herkes içeriği okuyabilir (base64url, şifre değil)'),
        code(JSON.stringify(seen, null, 1)),
        table(['Sunucu kontrolü', 'Sonuç'], [
          ['imza', verify.checked ? (signatureOk ? 'geçerli' : 'uymuyor → red') : 'bakılmıyor!'],
          ['süre (exp)', expired ? 'dolmuş → red' : `${(seen.exp - base) / 60 - passed()} dakika kaldı`],
          ['iptal listesi (jti)', denylist.checked ? (loggedOut ? 'listede → red' : 'listede değil') : 'bakılmıyor']]));
      let note;
      if (accepted && !signatureOk) note = 'KABUL: imza doğrulanmadığı için herkes kendine admin yetkisi yazabilir.';
      else if (accepted && loggedOut) note = `KABUL: çıkış yaptın ve tarayıcıdaki cookie silindi, ama token’ın bir kopyası süre dolana kadar (${life() - passed()} dakika) hâlâ çalışır.`;
      else if (accepted) note = `KABUL: istek ${seen.rol} yetkisiyle işlenir.`;
      else note = 'RED: ' + [signatureRejects && 'içerik değişmiş, imza uymuyor', expired && 'token süresi dolmuş', revoked && 'token iptal edilmiş'].filter(Boolean).join('; ') + '.';
      say.textContent = note;
    }
    draw();
  };

  ALGOS.guvenlik_web = root => {
    const { c, out, say } = panel(root);
    const topic = choice(c, 'konu', [['xss', 'XSS: çıktıyı kodlamak'], ['csrf', 'CSRF: başka siteden istek']], () => draw());
    const xss = group(c), csrf = group(c);

    const input = textField(xss, 'kullanıcının yazdığı metin', '<script>alert(1)</script>', () => draw());
    const place = choice(xss, 'metin sayfada nereye konuyor', [['text', 'paragraf içine'], ['href', 'bağlantı adresine (href)']], () => draw());
    const escaping = check(xss, 'HTML kodlaması', false, () => draw());
    const schemes = check(xss, 'href için yalnız http/https', false, () => draw());
    [['düz metin', 'merhaba'], ['etiketli metin', '<script>alert(1)</script>'], ['javascript: adresi', 'javascript:alert(1)']].forEach(([label, value]) =>
      button(xss, label, () => { input.value = value; draw(); }, 'ghost'));

    const request = choice(csrf, 'istek', [['cross-post', 'başka sitedeki gizli form (POST)'], ['cross-get', 'başka sitedeki bağlantıya tıklama (GET)'], ['own-post', 'kendi sitendeki form (POST)']], () => draw());
    const sameSite = choice(csrf, 'cookie SameSite', [['none', 'SameSite=None; Secure'], ['lax', 'SameSite=Lax'], ['strict', 'SameSite=Strict']], () => draw());
    const token = check(csrf, 'POST’ta CSRF token kontrolü', false, () => draw());
    const unsafeGet = check(csrf, 'uygulama GET ile de siliyor (hata)', false, () => draw());

    const escapeHtml = s => s.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;' })[ch]);

    function drawXss() {
      const value = input.value, link = place.value === 'href';
      const blocked = link && schemes.checked && !/^https?:\/\//i.test(value.trim());
      const used = blocked ? '#' : value;
      const written = escaping.checked ? escapeHtml(used) : used;
      const html = link ? `<a href="${written}">profil sitesi</a>` : `<p>${written}</p>`;
      // Simplified view of how a browser would read the produced page.
      const pieces = (link ? [] : written.split(/(<\/?[a-zA-Z][^>]*>?)/).filter(Boolean));
      const hasTag = !link && pieces.some(p => /^<\/?[a-zA-Z]/.test(p));
      const breaksOut = link && written.includes('"');
      const scriptUrl = link && /^[\s\u0000-\u001f]*j[\t\n\r]*a[\t\n\r]*v[\t\n\r]*a[\t\n\r]*s[\t\n\r]*c[\t\n\r]*r[\t\n\r]*i[\t\n\r]*p[\t\n\r]*t[\t\n\r]*:/i.test(used);
      const view = el('div', 'bins');
      if (link) view.append(wrapBox('tarayıcının gördüğü', [breaksOut ? 'tırnak href değerini erken kapattı' : scriptUrl ? 'tıklanınca KOD çalıştıran adres' : 'bağlantı adresi (veri)'], breaksOut || scriptUrl ? '' : 'acc'));
      else pieces.forEach(p => view.append(/^<\/?[a-zA-Z]/.test(p) ? wrapBox('HTML etiketi', [p]) : wrapBox('metin', [p], 'acc')));
      out.replaceChildren(el('b', '', 'Sunucunun ürettiği HTML (burada yalnız yazı olarak gösterilir, çalıştırılmaz)'), code(html), view);
      say.textContent = hasTag ? 'Kullanıcının metni sayfanın yapısı oldu: tarayıcı onu etiket olarak yorumlar ve içindeki kod ziyaretçinin oturumunda çalışabilir.'
        : breaksOut ? 'Tırnak özelliğin dışına çıktı; kullanıcı yeni özellik (örneğin olay işleyici) ekleyebilir. Kodlama ve tırnaklı özellik gerekir.'
        : scriptUrl ? 'HTML kodlaması bunu durdurmaz: adres geçerli bir özellik değeri ama javascript: ile başlıyor. İzin verilen şemaları sınırla.'
        : blocked ? 'Adres http/https ile başlamadığı için hiç kullanılmadı.'
        : escaping.checked ? 'Metin, yazıldığı gibi görünür ama veri olarak kalır.' + (link ? ' Bağlantılarda şema kontrolü de gerekir.' : '')
        : `Bu girdi burada veri olarak kalıyor, ama kodlama kapalı: ${link ? 'javascript:' : 'etiketli'} örneği dene.`;
    }

    function drawCsrf() {
      const kind = request.value, mode = sameSite.value, cross = kind !== 'own-post', post = kind !== 'cross-get';
      const sent = !cross || mode === 'none' || (mode === 'lax' && !post);
      const hasToken = !cross;
      const tokenFails = post && token.checked && !hasToken;
      const changes = post || unsafeGet.checked;
      const done = sent && !tokenFails && changes;
      const flow = el('div', 'bins');
      flow.append(wrapBox('istek nereden', [cross ? 'baska-site.example' : 'uygulama.example'], cross ? '' : 'acc'),
        wrapBox('oturum cookie’si', [sent ? 'eklendi' : 'eklenmedi']),
        wrapBox('CSRF token', [!post ? 'GET’te bakılmaz' : !token.checked ? 'kontrol yok' : hasToken ? 'doğru' : 'yok → red']),
        wrapBox('kayıt', [done ? 'SİLİNDİ' : 'duruyor'], done && cross ? '' : 'acc'));
      out.replaceChildren(el('div', 'line', `Oturumun açık. İstek: ${post ? 'POST /kayit/sil' : unsafeGet.checked ? 'GET /kayit/sil' : 'GET /kayit'}`), flow);
      say.textContent = !cross ? 'Kendi formun: cookie gider, sayfada token vardır, işlem yapılır. Koruma dürüst kullanımı bozmamalı.'
        : done ? 'Saldırı başarılı: başka bir site senin adına işlem yaptırdı, çünkü tarayıcı cookie’yi kendiliğinden ekledi.'
        : !sent ? `SameSite=${mode === 'lax' ? 'Lax' : 'Strict'} cookie’yi bu siteler arası istekte göndermedi: sunucu oturum görmez.` + (mode === 'strict' && !post ? ' Yan etkisi: dışarıdan bağlantıyla gelen kullanıcı da çıkış yapmış görünür.' : '')
        : tokenFails ? 'Cookie gitti ama başka site token’ı okuyamadığı için isteğe koyamadı: red.'
        : 'Cookie gitti ama bu GET yalnız sayfa gösteriyor, veri değişmedi. Durum değiştiren işler GET ile yapılmamalı.';
    }

    function draw() {
      const isXss = topic.value === 'xss';
      xss.style.display = isXss ? '' : 'none';
      csrf.style.display = isXss ? 'none' : '';
      if (isXss) drawXss(); else drawCsrf();
    }
    draw();
  };

  ALGOS.guvenlik_secrets = root => {
    const { c, out, say } = panel(root);
    const topic = choice(c, 'konu', [['git', 'Sızan anahtar ve git geçmişi'], ['image', 'Anahtar ve imaj katmanları']], () => draw());
    const git = group(c), image = group(c);

    let state;
    const fresh = () => ({ committed: false, deleted: false, rewritten: false, rotated: false, copied: false });
    state = fresh();
    const act = change => () => { change(); draw(); };
    const commit = button(git, 'Anahtarı koda yazıp push et', act(() => { state.committed = true; }));
    const copy = button(git, 'Biri depoyu kopyalar', act(() => { state.copied = true; }), 'ghost');
    const remove = button(git, 'Anahtarı silip yeni commit at', act(() => { state.deleted = true; }), 'ghost');
    const rewrite = button(git, 'Geçmişi yeniden yaz', act(() => { state.rewritten = true; state.deleted = true; }), 'ghost');
    const rotate = button(git, 'Anahtarı iptal et, yenisini üret', act(() => { state.rotated = true; }), 'ghost');
    button(git, 'Sıfırla', act(() => { state = fresh(); }), 'ghost');

    const way = choice(image, 'anahtar imaja nasıl veriliyor', [
      ['copy', 'COPY . . (.env de kopyalanır)'],
      ['rm', 'COPY . . sonra RUN rm .env'],
      ['arg', 'ARG ile build-arg'],
      ['mount', 'RUN --mount=type=secret'],
      ['run', 'imaja koyma, çalışırken ver']], () => draw());

    function drawGit() {
      const { committed, deleted, rewritten, rotated, copied } = state;
      commit.disabled = committed;
      copy.disabled = !committed || copied || rewritten;
      remove.disabled = !committed || deleted;
      rewrite.disabled = !committed || rewritten;
      rotate.disabled = !committed || rotated;
      const view = el('div', 'bins');
      const history = !committed ? ['(anahtar yok)'] : rewritten ? ['temiz commitler'] : deleted ? ['commit 1: anahtar VAR', 'commit 2: silindi'] : ['commit 1: anahtar VAR'];
      view.append(wrapBox('Son sürümdeki dosya', [committed && !deleted ? 'anahtar görünüyor' : 'anahtar yok'], committed && !deleted ? '' : 'acc'),
        wrapBox('Deponun geçmişi', history, committed && !rewritten ? '' : 'acc'),
        wrapBox('Başkasındaki kopya', [copied ? 'anahtar VAR' : 'yok'], copied ? '' : 'acc'));
      out.replaceChildren(view);
      say.textContent = !committed ? 'Sahte bir ödeme API anahtarın var. Düğmeleri sırayla dene.'
        : rotated ? 'Eski anahtar artık hiçbir işe yaramaz. Şimdi kayıtlardan kötüye kullanım var mı bak; geçmişi temizlemek bundan sonraki, ikincil iş.'
        : copied ? 'Eski anahtar hâlâ geçerli ve bir kopyada duruyor. Senin depoda ne yaparsan yap o kopyaya ulaşamaz: iptal et.'
        : rewritten ? 'Depodan temizlendi, ama kimin gördüğünü bilemezsin (kopyalar, önbellekler, kayıtlar). Anahtar iptal edilene kadar sızmış say.'
        : deleted ? 'Son sürümde yok, geçmişte duruyor: eski commit’i açan herkes okuyabilir.'
        : 'Anahtar depoyu görebilen herkese açık.';
    }

    function drawImage() {
      const mode = way.value;
      const layers = {
        copy: [['COPY . .', true]],
        rm: [['COPY . .', true], ['RUN rm .env (yalnız “silindi” işareti)', false]],
        arg: [['ARG API_KEY', false], ['RUN ... (değer geçmişte)', true]],
        mount: [['RUN --mount=type=secret (değer katmana yazılmaz)', false]],
        run: [['COPY app/ (.env .dockerignore içinde)', false]],
      }[mode];
      const view = el('div', 'bins');
      [['FROM temel imaj', false], ...layers].forEach(([name, leaks], i) => view.append(wrapBox(i ? `katman / adım ${i}` : 'temel', [name, ...(leaks ? ['anahtar burada'] : [])], leaks ? '' : 'acc')));
      out.replaceChildren(view);
      say.textContent = {
        copy: 'İmajı çeken herkes dosyayı açıp anahtarı okur.',
        rm: 'Çalışan container’da dosya görünmez ama önceki katmanda durur; imajı kaydedip katmanları açan okur.',
        arg: 'Build argümanı imaj geçmişinde (docker history) görünebilir. ARG ve ENV gizli bilgi için değildir.',
        mount: 'Anahtar yalnız o RUN sırasında dosya olarak bağlanır; imajda kalmaz. Komutun kendisi onu bir dosyaya ya da loga yazmamalı.',
        run: 'İmajda anahtar yok: ortam değişkeni, bağlanan dosya ya da secret yöneticisiyle çalışırken verilir. Uygulama çalışırken gerekenler için doğru yol.',
      }[mode];
    }

    function draw() {
      const isGit = topic.value === 'git';
      git.style.display = isGit ? '' : 'none';
      image.style.display = isGit ? 'none' : '';
      if (isGit) drawGit(); else drawImage();
    }
    draw();
  };

  ALGOS.guvenlik_hardening = root => {
    const { c, out, say } = panel(root);
    const userKey = check(c, 'normal kullanıcı + SSH anahtarı kurdun ve denedin', false, () => draw());
    const password = check(c, 'SSH parola girişi açık', true, () => draw());
    const rootLogin = check(c, 'SSH root girişi açık', true, () => draw());
    const firewall = check(c, 'ufw açık (gelen: varsayılan red)', false, () => draw());
    const allowSsh = check(c, 'ufw’de SSH izni var', false, () => draw());
    const updates = check(c, 'otomatik güvenlik güncellemesi', false, () => draw());
    const db = choice(c, 'veritabanı portu', [['open', 'docker -p 5432:5432'], ['local', 'docker -p 127.0.0.1:5432:5432'], ['none', 'port yayınlanmıyor']], () => draw());

    function draw() {
      const sshOpen = !firewall.checked || allowSsh.checked;
      const canLogin = sshOpen && (userKey.checked || (password.checked && rootLogin.checked));
      const exposed = db.value === 'open';
      const view = el('div', 'bins');
      view.append(wrapBox('22 SSH', [sshOpen ? 'internete açık' : 'kapalı'], sshOpen ? 'acc' : ''),
        wrapBox('80/443 web', ['internete açık (bilerek)'], 'acc'),
        wrapBox('5432 veritabanı', [exposed ? 'internete AÇIK' : db.value === 'local' ? 'yalnız sunucunun içinden' : 'yalnız container ağından'], exposed ? '' : 'acc'));
      const problems = [];
      if (!canLogin) problems.push(!sshOpen ? 'Güvenlik duvarı SSH’ı kapatıyor' : 'Girebileceğin bir hesap ve yöntem kalmadı');
      if (password.checked) problems.push('internetten parola denenebiliyor');
      if (rootLogin.checked) problems.push('root doğrudan hedef');
      if (!firewall.checked) problems.push('güvenlik duvarı kapalı: yanlışlıkla dinleyen her servis dışarıya açık');
      if (exposed) problems.push(firewall.checked ? 'Docker’ın yayınladığı port ufw kuralını aşıyor' : 'veritabanı herkese açık');
      if (!updates.checked) problems.push('bilinen açıklar yamasız kalabilir');
      out.replaceChildren(el('b', '', 'Dışarıdan görünen'), view,
        wrapBox('Yeni bir oturumla sunucuya girebilir misin?', [canLogin ? 'evet' : 'HAYIR, kilitlendin'], canLogin ? 'acc' : ''));
      say.textContent = (!canLogin ? 'Kilitlendin: açık oturumunu kapatma, ayarı geri al. ' : '') +
        (problems.length ? `Sorunlar: ${problems.join('; ')}.` : 'Bu modeldeki sorunlar kapandı. Gerçek sunucuda yedek, log takibi ve uygulama güvenliği de gerekir.');
    }
    draw();
  };
})();
