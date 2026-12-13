// Labs of the "temel" track (Linux, networking, Docker). Simplified models, not real systems.
(() => {
  const { ALGOS, el, slider, button, panel, box, table } = window.LAB;

  const select = (parent, label, options, onChange) => {
    const s = el('select'); s.setAttribute('aria-label', label); s.style.maxWidth = '100%';
    options.forEach(([value, text]) => s.append(new Option(text, value)));
    s.onchange = onChange; parent.append(s); return s;
  };
  const check = (parent, label, on, onChange) => {
    const wrap = el('label', 'check'), input = el('input');
    input.type = 'checkbox'; input.checked = on; input.onchange = onChange;
    wrap.append(input, el('span', '', label)); parent.append(wrap);
    return input;
  };

  ALGOS.temel_process = root => {
    const { c, out, say } = panel(root);
    const app = select(c, 'programın SIGTERM davranışı', [['graceful', 'program: SIGTERM yakalar, işini bitirip 0 ile çıkar'], ['default', 'program: SIGTERM için kod yazılmamış'], ['ignore', 'program: SIGTERM’i yok sayar']], () => reset());
    const policy = select(c, 'systemd Restart ayarı', [['no', 'Restart=no'], ['on-failure', 'Restart=on-failure'], ['always', 'Restart=always']], () => reset());
    const open = slider(c, 'O an işlenen istek', 0, 8, 3, () => reset());
    let pid, running, restarts, lost, lines, message;
    const reset = () => { pid = 1200; running = true; restarts = 0; lost = 0; lines = [`systemd: servis başladı (PID ${pid})`]; message = 'Servis çalışıyor. Aşağıdan bir olay seç.'; draw(); };

    // how: {code} for a normal exit, {signal, number} for death by a signal.
    const end = (how, byStop) => {
      const dropped = how.graceful ? 0 : open();
      lost += dropped; running = false;
      const clean = how.signal ? how.signal === 'SIGTERM' : how.code === 0;
      lines.push(how.signal ? `süreç ${how.signal} ile öldü (kabukta $? = ${128 + how.number})` : `süreç çıkış koduyla bitti: ${how.code}`);
      let text = `${how.graceful ? `Açık ${open()} istek tamamlandı.` : `${dropped} istek yarıda kaldı.`} systemd bu sonu ${clean ? 'temiz' : 'hatalı'} sayar. `;
      const again = !byStop && (policy.value === 'always' || (policy.value === 'on-failure' && !clean));
      if (again) { restarts++; pid += 7; running = true; lines.push(`systemd: yeniden başlattı (PID ${pid})`); text += `${policy.options[policy.selectedIndex].text} olduğu için yeni bir süreç açıldı.`; }
      else text += byStop ? 'Durdurmayı sen istedin: systemctl stop sonrasında Restart ayarı devreye girmez.' : `${policy.options[policy.selectedIndex].text}: servis kapalı kalıyor.`;
      message = text;
    };
    const act = fn => () => { if (!running) { message = 'Süreç şu an çalışmıyor. Önce “systemctl start” ya da “Baştan”.'; draw(); return; } fn(); draw(); };

    button(c, 'kill (SIGTERM)', act(() => {
      lines.push(`$ kill ${pid}`);
      if (app.value === 'ignore') message = 'Program sinyali yok saydı: süreç hâlâ çalışıyor. Zorla kapatmak için SIGKILL gerekir.';
      else if (app.value === 'graceful') end({ code: 0, graceful: true });
      else end({ signal: 'SIGTERM', number: 15 });
    }));
    button(c, 'kill -9 (SIGKILL)', act(() => { lines.push(`$ kill -9 ${pid}`); end({ signal: 'SIGKILL', number: 9 }); }));
    button(c, 'Program çöktü (exit 1)', act(() => { lines.push('program: yakalanmayan hata'); end({ code: 1 }); }), 'ghost');
    button(c, 'systemctl stop', act(() => {
      lines.push('$ systemctl stop uygulama', 'systemd: SIGTERM gönderdi');
      if (app.value === 'ignore') { lines.push('systemd: 90 sn bekledi (varsayılan süre), SIGKILL gönderdi'); end({ signal: 'SIGKILL', number: 9 }, true); }
      else if (app.value === 'graceful') end({ code: 0, graceful: true }, true);
      else end({ signal: 'SIGTERM', number: 15 }, true);
    }), 'ghost');
    button(c, 'systemctl start', () => { if (running) message = 'Servis zaten çalışıyor.'; else { running = true; pid += 7; lines.push(`systemd: servis başladı (PID ${pid})`); message = 'Servis yeniden çalışıyor.'; } draw(); }, 'ghost');
    button(c, 'Baştan', () => reset(), 'ghost');

    function draw() {
      const node = el('div', 'node' + (running ? '' : ' dead'), running ? `uygulama · PID ${pid} · çalışıyor` : 'uygulama · kapalı');
      out.replaceChildren(node, el('div', 'line', `Yeniden başlatma: ${restarts} · yarıda kalan istek (toplam): ${lost}`), el('pre', 'out', lines.slice(-8).join('\n')));
      say.textContent = message;
    }
    reset();
  };

  ALGOS.temel_request = root => {
    const { c, out, say } = panel(root);
    const faults = [['none', 'arıza yok'], ['dns', 'ad yanlış yazılmış / DNS kaydı yok'], ['drop', 'güvenlik duvarı paketleri yutuyor'], ['refused', 'portu dinleyen program yok'],
      ['expired', 'sertifikanın süresi dolmuş'], ['name', 'sertifika başka bir ad için'], ['404', 'yol yanlış (404)'], ['500', 'uygulama hata fırlattı (500)'], ['502', 'vekil uygulamaya ulaşamıyor (502)'], ['504', 'uygulama çok yavaş (504)']];
    const scheme = select(c, 'şema', [['https', 'https://'], ['http', 'http://']], () => draw());
    const fault = select(c, 'arıza', faults, () => draw());
    const rtt = slider(c, 'Gidiş-dönüş süresi (ms)', 5, 300, 40, () => draw());
    const reuse = check(c, 'açık bağlantı yeniden kullanılıyor', false, () => draw());

    function draw() {
      const secure = scheme.value === 'https', f = fault.value, ms = rtt();
      // Teaching model: each phase costs one round trip; the app itself takes 20 ms.
      const steps = [['DNS', 'adın IP adresini bul', ms], ['TCP', `${secure ? 443 : 80} portuna bağlan`, ms]];
      if (secure) steps.push(['TLS', 'sertifikayı doğrula, şifrele', ms]);
      steps.push(['HTTP', 'isteği gönder, yanıtı al', ms + 20]);
      const failAt = { dns: 'DNS', drop: 'TCP', refused: 'TCP', expired: 'TLS', name: 'TLS', 404: 'HTTP', 500: 'HTTP', 502: 'HTTP', 504: 'HTTP' }[f];
      const info = {
        dns: ['curl: (6) Could not resolve host', 'Sunucuya hiç paket gitmedi. Adı ve DNS kaydını kontrol et.'],
        drop: ['curl: (28) Connection timed out', 'Yanıt yok, istemci bekleyip vazgeçti. Güvenlik duvarı, IP adresi ve ağ yolu kontrol edilir.'],
        refused: ['curl: (7) Failed to connect', 'Makine “bağlantı reddedildi” dedi: makineye ulaştın ama o portu dinleyen yok. Servis çalışıyor mu, hangi portta?'],
        expired: ['curl: (60) SSL certificate problem: certificate has expired', 'HTTP isteği hiç gönderilmedi. Sertifikayı yenile.'],
        name: ['curl: (60) SSL: no alternative certificate subject name matches target host name', 'Sertifikadaki adlar istediğin adla uyuşmuyor. Yanlış sunucu ya da yanlış sertifika.'],
        404: ['HTTP 404 Not Found', 'Ağ, TCP ve sunucu çalışıyor; istenen yol yok.'],
        500: ['HTTP 500 Internal Server Error', 'İstek uygulamaya ulaştı ve orada hata oluştu. Uygulama loguna bak.'],
        502: ['HTTP 502 Bad Gateway', 'Ters vekil ayakta ama arkasındaki uygulamadan geçerli yanıt alamadı. Uygulama süreci ve portu kontrol edilir.'],
        504: ['HTTP 504 Gateway Timeout', 'Vekil uygulamayı bekledi, süre doldu. Yavaş sorgu ya da takılan dış çağrı ara.'],
      };
      const invisible = !secure && (f === 'expired' || f === 'name');
      const failIndex = invisible || !failAt ? steps.length : steps.findIndex(s => s[0] === failAt);
      // A reused connection skips the setup phases, so faults in those phases are not met again.
      const skipped = reuse.checked ? steps.length - 1 : 0;
      const hidden = failIndex < skipped;
      const stop = hidden ? steps.length : failIndex;
      const row = el('div', 'bins');
      let total = 0;
      steps.forEach(([name, what, cost], i) => {
        let cls = '', state = 'tamam';
        if (i < skipped) { cls = 'idle'; state = 'atlandı'; }
        else if (i === stop) { state = 'HATA'; }
        else if (i > stop) { cls = 'idle'; state = 'sıra gelmedi'; }
        else { cls = 'acc'; total += cost; }
        const b = box(`${i + 1}. ${name}`, [], cls);
        if (state === 'HATA') b.style.borderColor = 'var(--bad)';
        b.append(el('div', 'line', what), el('div', 'line', state === 'tamam' ? `${cost} ms` : state));
        row.append(b);
      });
      out.replaceChildren(row);
      const failed = stop < steps.length;
      let text;
      if (failed) text = `${info[f][0]} → ${info[f][1]}`;
      else text = `200 OK, yaklaşık ${total} ms (her aşama bir gidiş-dönüş, uygulama 20 ms sayıldı).`;
      if (invisible) text += ' http’de TLS aşaması yok, bu yüzden sertifika arızası görünmez; ama trafik de şifresiz.';
      if (hidden) text += ' Açık bağlantıda DNS, TCP ve TLS tekrar yapılmaz: bu arızayı ancak yeni bir bağlantı açılınca görürsün.';
      say.textContent = text;
    }
    draw();
  };

  ALGOS.temel_image = root => {
    const { c, out, say } = panel(root);
    const view = select(c, 'bölüm', [['build', 'bölüm: build önbelleği'], ['run', 'bölüm: volume ve port']], () => show());
    const buildBox = el('div', 'controls'), runBox = el('div', 'controls');
    buildBox.style.width = runBox.style.width = '100%'; c.append(buildBox, runBox);

    const order = select(buildBox, 'Dockerfile sırası', [['all', 'Dockerfile: önce tüm kod, sonra kurulum'], ['deps', 'Dockerfile: önce requirements, sonra kod']], () => draw());
    const change = select(buildBox, 'son build’den beri değişen', [['none', 'değişen: hiçbir şey'], ['code', 'değişen: app.py'], ['req', 'değişen: requirements.txt'], ['readme', 'değişen: README.md']], () => draw());
    change.value = 'code';
    const install = slider(buildBox, 'pip install süresi (sn)', 5, 180, 40, () => draw());
    const ignore = check(buildBox, 'README.md .dockerignore içinde', false, () => draw());

    function build() {
      const what = change.value === 'readme' && ignore.checked ? 'none' : change.value;
      // [instruction, seconds, files it copies]
      const steps = [['FROM python:3.12-slim', 0], ['WORKDIR /app', 0]];
      if (order.value === 'all') steps.push(['COPY . .', 1, ['code', 'req', 'readme']], ['RUN pip install -r requirements.txt', install()]);
      else steps.push(['COPY requirements.txt .', 1, ['req']], ['RUN pip install -r requirements.txt', install()], ['COPY . .', 1, ['code', 'req', 'readme']]);
      steps.push(['CMD ["python", "app.py"]', 0]);
      let broken = false, total = 0, rebuilt = 0;
      const rows = steps.map(([text, secs, files]) => {
        if (files && files.includes(what)) broken = true;
        if (broken) { total += secs; rebuilt++; }
        return [text, broken ? `yeniden (${secs} sn)` : 'CACHED'];
      });
      out.replaceChildren(table(['Talimat (katman)', 'Sonuç'], rows));
      say.textContent = rebuilt
        ? `${rebuilt} adım yeniden çalıştı, yaklaşık ${total} sn. Bir adımın önbelleği bozulunca altındakilerin hepsi yeniden yapılır.`
        : `Her adım önbellekten geldi, 0 sn. ${change.value === 'readme' ? 'README.md build bağlamına hiç girmiyor.' : 'Girdi değişmedikçe adım tekrar çalışmaz.'}`;
    }

    let alive = true, files = [], volume = [], count = 0, note = 'Veri yaz, sonra container’ı silip yenisini aç.';
    const publish = check(runBox, '-p 8080:80 (port yayınla)', true, () => { alive = false; files = []; note = 'Port ayarı çalışan container’da değiştirilemez: container silindi, yeni ayarla yenisini aç.'; draw(); });
    const mount = check(runBox, '-v veri:/data (volume bağla)', false, () => { alive = false; files = []; note = 'Bağlama ayarı çalışan container’da değiştirilemez: container silindi, yeni ayarla yenisini aç.'; draw(); });
    button(runBox, '/data içine dosya yaz', () => {
      if (!alive) note = 'Çalışan container yok.';
      else { const name = `kayit-${++count}`; (mount.checked ? volume : files).push(name); note = `${name} yazıldı: ${mount.checked ? 'volume’a, yani container’ın dışına' : 'container’ın kendi yazılabilir katmanına'}.`; }
      draw();
    });
    button(runBox, 'docker rm -f', () => { note = alive ? `Container silindi. Yazılabilir katmandaki ${files.length} dosya gitti; volume’daki ${volume.length} dosya duruyor.` : 'Zaten container yok.'; alive = false; files = []; draw(); }, 'ghost');
    button(runBox, 'docker run', () => { note = alive ? 'Container zaten çalışıyor.' : `Aynı imajdan yeni container açıldı. ${mount.checked ? `Volume yeniden bağlandı: ${volume.length} dosya görünüyor.` : '/data boş başlıyor.'}`; alive = true; draw(); }, 'ghost');
    button(runBox, 'tarayıcıdan localhost:8080', () => {
      note = !alive ? 'Bağlanılamadı: çalışan container yok.' : publish.checked ? '200 OK. Ana makinenin 8080 portu container’ın 80 portuna yönlendiriliyor.' : 'Bağlanılamadı. Program container içinde 80’i dinliyor ama ana makinede 8080 açılmadı.';
      draw();
    }, 'ghost');

    function containers() {
      const row = el('div', 'bins');
      row.append(box('ana makine', publish.checked && alive ? [':8080 → 80'] : [], publish.checked && alive ? 'acc' : 'idle'),
        box(alive ? 'container /data' : 'container yok', alive ? (mount.checked ? volume : files) : [], alive ? 'acc' : 'idle'),
        box(`volume “veri”${mount.checked && alive ? ' (bağlı)' : ''}`, volume, volume.length || mount.checked ? '' : 'idle'));
      out.replaceChildren(row);
      say.textContent = note;
    }
    const draw = () => view.value === 'build' ? build() : containers();
    function show() {
      buildBox.style.display = view.value === 'build' ? '' : 'none';
      runBox.style.display = view.value === 'run' ? '' : 'none';
      draw();
    }
    show();
  };

  ALGOS.temel_compose = root => {
    const { c, out, say } = panel(root);
    const address = select(c, 'api’nin kullandığı adres', [['db', 'adres: db:5432'], ['localhost', 'adres: localhost:5432'], ['published', 'adres: db:15432'], ['ip', 'adres: elle yazılmış container IP’si']], () => draw());
    const depends = select(c, 'depends_on', [['none', 'depends_on yok'], ['started', 'depends_on: [db]'], ['healthy', 'condition: service_healthy']], () => draw());
    const nets = select(c, 'ağlar', [['one', 'ağ: tek varsayılan ağ'], ['split', 'ağ: web+api önde, api+db arkada'], ['apart', 'ağ: api ön ağda, db arka ağda']], () => draw());
    const health = check(c, 'db için healthcheck var', true, () => draw());
    const retry = check(c, 'api bağlanamazsa yeniden dener', false, () => draw());
    const ready = slider(c, 'db’nin hazır olma süresi (sn)', 0, 30, 8, () => draw());
    const limit = slider(c, 'api bellek sınırı (MB)', 64, 512, 256, () => draw());
    const need = 180; // MB the api uses once it serves requests

    function draw() {
      const lines = ['0 sn   db container’ı başladı (ports: "15432:5432")'];
      let api = 'ok', message, start = 0;
      if (depends.value === 'healthy' && !health.checked) {
        api = 'none';
        message = 'Compose hata verir: service_healthy istendi ama db’nin healthcheck’i yok. api başlatılmaz.';
      } else {
        if (depends.value === 'healthy') start = Math.max(2, Math.ceil(ready() / 2) * 2); // checked every 2 s
        lines.push(`${start} sn   api başladı`);
        if (nets.value === 'apart') { api = 'dead'; message = '“db” adı çözülemedi: servis adları yalnız ortak bir ağdaki container’lar için çalışır.'; }
        else if (address.value === 'localhost') { api = 'dead'; message = 'Bağlantı reddedildi. Container içinde localhost o container’ın kendisidir, db değil.'; }
        else if (address.value === 'published') { api = 'dead'; message = 'Bağlantı reddedildi. 15432 ana makinede açılan porttur; container’lar birbirine container portundan (5432) bağlanır.'; }
        else if (start < ready() && !retry.checked) { api = 'dead'; message = `api ${start}. saniyede bağlanmayı denedi, db ise ${ready()}. saniyede hazır olacak. ${depends.value === 'started' ? 'Kısa depends_on yalnız container’ın başlamasını bekler, hazır olmasını değil.' : 'Başlama sırası beklenmedi.'} healthcheck + service_healthy ya da yeniden deneme ekle.`; }
        else {
          const at = Math.max(start, ready());
          lines.push(`${at} sn   api db’ye bağlandı`);
          message = `Sistem ayakta.${start < ready() ? ' api beklerken yeniden denedi.' : ''}`;
          if (address.value === 'ip') message += ' Ama IP yazmak kırılgandır: container yeniden oluşturulunca adres değişebilir. Servis adını kullan.';
          if (limit() < need) { api = 'dead'; lines.push(`${at + 1} sn   api bellek sınırını aştı (${limit()} MB < ${need} MB), çekirdek süreci öldürdü (137)`); message = 'api bağlandı ama yük gelince bellek sınırına çarptı: OOM, çıkış kodu 137. Sınırı gerçek kullanımın üstüne koy.'; }
        }
        if (api === 'dead' && !lines[lines.length - 1].includes('137')) lines.push(`${start} sn   ${retry.checked ? 'api deniyor, deniyor… hiç bağlanamıyor' : 'api hata verip çıktı'}`);
      }
      const nodes = el('div');
      const node = (name, ok, text) => nodes.append(el('div', 'node' + (ok ? '' : ' dead'), `${name}: ${text}`));
      node('web', true, 'çalışıyor');
      node('api', api === 'ok', api === 'ok' ? 'çalışıyor' : api === 'none' ? 'başlatılmadı' : retry.checked && !lines.join().includes('137') ? 'bağlanamıyor' : 'çıktı');
      node('db', true, 'çalışıyor');
      if (nets.value === 'split') message += ' Bu düzende web, db’yi göremez: ağları ayırmak erişimi daraltır.';
      out.replaceChildren(nodes, el('pre', 'out', lines.join('\n')));
      say.textContent = message;
    }
    draw();
  };

  ALGOS.temel_debug = root => {
    const { c, out, say } = panel(root);
    const checks = [['status', 'durum'], ['logs', 'log'], ['port', 'port'], ['disk', 'disk'], ['memory', 'bellek']];
    const healthy = {
      status: '$ docker ps -a\napi   Up 3 hours   127.0.0.1:8000->8000/tcp',
      logs: '$ docker logs --tail 3 api\nGET /health 200\nGET /health 200\nGET /health 200',
      port: '$ curl -i http://127.0.0.1:8000/health\nHTTP/1.1 200 OK',
      disk: '$ df -h /\nSize  Used Avail Use%\n 50G   21G   27G  44%',
      memory: '$ free -h\n       total   used   available\nMem:   7.7Gi  2.9Gi       4.5Gi\n$ docker inspect -f "{{.State.OOMKilled}}" api\nfalse',
    };
    const causes = [['config', 'eksik ayar: uygulama açılışta çıkıyor'], ['conflict', 'port başka bir programda'], ['bind', 'uygulama yalnız 127.0.0.1 dinliyor'], ['disk', 'disk dolu'], ['oom', 'bellek sınırı aşıldı']];
    const cases = [
      { cause: 'bind', see: {
        port: '$ curl -i http://127.0.0.1:8000/health\ncurl: (56) Recv failure: Connection reset by peer',
        logs: '$ docker logs --tail 3 api\nUvicorn running on http://127.0.0.1:8000', }, why: 'Süreç ayakta, ama container içinde yalnız 127.0.0.1 dinliyor; yayınlanan porttan gelen istek ona ulaşmaz. 0.0.0.0 dinlemeli.' },
      { cause: 'disk', see: {
        logs: '$ docker logs --tail 3 api\nPOST /kayit 500\nOSError: [Errno 28] No space left on device\nPOST /kayit 500',
        disk: '$ df -h /\nSize  Used Avail Use%\n 50G   50G     0 100%' }, why: 'Okuyan istekler çalışır, yazanlar hata alır. Neyin yer kapladığını du ile bul; veriyi körlemesine silme.' },
      { cause: 'oom', see: {
        status: '$ docker ps -a\napi   Exited (137) 2 minutes ago',
        logs: '$ docker logs --tail 3 api\nGET /rapor başladı\n(log burada kesiliyor, hata mesajı yok)',
        port: '$ curl -i http://127.0.0.1:8000/health\ncurl: (7) Failed to connect',
        memory: '$ free -h\n       total   used   available\nMem:   7.7Gi  2.9Gi       4.5Gi\n$ docker inspect -f "{{.State.OOMKilled}}" api\ntrue' }, why: 'Makinede bellek var, ama container kendi sınırını aştı. SIGKILL geldiği için uygulama log yazamadı.' },
      { cause: 'config', see: {
        status: '$ docker ps -a\napi   Exited (1) 40 seconds ago',
        logs: '$ docker logs --tail 3 api\nKeyError: \'DATABASE_URL\'',
        port: '$ curl -i http://127.0.0.1:8000/health\ncurl: (7) Failed to connect' }, why: 'Log doğrudan eksik ortam değişkenini söylüyor. Port ve kaynak kontrolüne gerek kalmadan biter.' },
      { cause: 'conflict', see: {
        status: '$ docker ps -a\napi   Created\n$ docker start api\nError: Bind for 127.0.0.1:8000 failed: port is already allocated',
        logs: '$ docker logs --tail 3 api\n(boş: program hiç başlamadı)',
        port: '$ ss -ltnp | grep 8000\nLISTEN 127.0.0.1:8000  users:(("python3",pid=4211))' }, why: 'Portu başka bir süreç tutuyor. O süreci tanı; sonra ya onu durdur ya da başka port yayınla.' },
    ];
    let index = 0, seen = [];
    const pick = select(c, 'olay', cases.map((_, i) => [i, `olay ${i + 1}: “site çalışmıyor”`]), () => { index = Number(pick.value); reset(); });
    checks.forEach(([key, label]) => button(c, label, () => {
      if (!seen.includes(key)) seen.push(key);
      render(key);
      const skipped = checks.slice(0, checks.findIndex(x => x[0] === key)).filter(x => !seen.includes(x[0])).map(x => x[1]);
      say.textContent = `${seen.length} kontrol yaptın.` + (skipped.length ? ` Atladığın daha ucuz kontrol: ${skipped.join(', ')}.` : ' Sıra düzgün.') + ' Emin olunca teşhis seç.';
    }, 'ghost'));
    const guess = select(c, 'teşhis', [['', 'teşhisin?'], ...causes], () => {
      if (!guess.value) return;
      const current = cases[index];
      if (!seen.length) say.textContent = 'Hiçbir şeye bakmadan teşhis tahmindir. Önce en az bir kontrol yap.';
      else say.textContent = guess.value === current.cause ? `Doğru (${seen.length} kontrol). ${current.why}` : 'Bu kanıtlarla uyuşmuyor. Gördüğün çıktıları yeniden oku ya da başka bir kontrol yap.';
    });
    const render = key => {
      const text = cases[index].see[key] || healthy[key];
      out.replaceChildren(el('div', 'line', `Bakılanlar: ${seen.map(k => checks.find(x => x[0] === k)[1]).join(' → ') || 'henüz yok'}`), el('pre', 'out', key ? text : 'Bir kontrol seç.'));
    };
    const reset = () => { seen = []; guess.value = ''; render(); say.textContent = 'Kullanıcılar sitenin çalışmadığını söylüyor. İlk neye bakarsın?'; };
    reset();
  };
})();
