document.querySelectorAll('pre:not(.out)').forEach(p => {
  const t = p.querySelector('code').textContent, b = document.createElement('button');
  b.textContent = 'kopyala';
  b.onclick = () => { navigator.clipboard.writeText(t); b.textContent = 'kopyalandı'; };
  p.appendChild(b);
});

// Failure simulators: <div data-sim="name"></div>. Click a box to stop or start it.
const SIMS = {
  hdfs: { nodes: ['DataNode 1', 'DataNode 2'], inside: ['A', 'B'],
    say: u => [ 'Hiç kopya erişilemiyor: okuma başarısız. Diskler sağlamsa düğümler açılınca veri döner.',
      'Eksik kopya: veri okunuyor ama bir arıza daha olursa erişilemez.', 'Sağlıklı: her bloğun 2 kopyası var.' ][u.filter(Boolean).length] },
  hive: { nodes: ['Metastore', 'HiveServer2', 'Trino', 'HDFS'],
    say: ([meta, hs2, trino, hdfs]) => !meta ? 'Metastore kapalı: motorlar tablo tanımını bulamaz. Dosyalar HDFS\'te durur.'
      : !hdfs ? 'HDFS kapalı: tablo tanımları görünür ama veri okunamaz.'
      : !hs2 && !trino ? 'İki sorgu motoru da kapalı: veri duruyor, sorgulayan yok.'
      : !hs2 ? 'Hive yok, Trino çalışır.' : !trino ? 'Trino yok, Hive çalışır.' : 'Sağlıklı: iki motor da aynı veriyi okur.' },
  spark: { nodes: ['Worker 1', 'Worker 2'], inside: ['görev', 'görev'],
    say: u => [ 'İşçi yok: iş kaynak bekler.', 'Tek işçi: kaybolan görevler burada yeniden çalışır, iş uzar ama biter.',
      'Sağlıklı: görevler iki işçiye dağılır.' ][u.filter(Boolean).length] },
  kafka: { nodes: ['Broker 1', 'Broker 2', 'Broker 3'], inside: ['kopya'],
    say: u => { const n = u.filter(Boolean).length; return n === 3 ? 'Sağlıklı: her partition 3 kopyalı.'
      : n === 2 ? 'ISR 2: yazma sürer (min.insync.replicas=2).' : 'Yazma durur: acks=all için yeterli kopya ve controller çoğunluğu yok.'; } },
  stream: { nodes: ['Kafka', 'Spark işi', 'HDFS'],
    say: ([k, s, h]) => !k ? 'Kafka kapalı: yeni olay alınamaz; iş bekler.' : !s ? 'İş kapalı: olaylar Kafka\'da birikir, açılınca checkpoint\'ten devam eder.'
      : !h ? 'HDFS kapalı: yazılamaz, iş hata verir. Offset ilerlemediği için veri Kafka\'da durur.' : 'Sağlıklı: olaylar dosyaya akıyor.' },
  airflow: { nodes: ['Scheduler', 'Task: topla', 'Task: parcala'],
    say: ([s, a, b]) => !s ? 'Scheduler kapalı: yeni görev başlamaz.' : !a ? 'topla başarısız: sonraki görevler upstream_failed olur.'
      : !b ? 'parcala başarısız: retry hakkı varsa bekleyip yeniden dener.' : 'Sağlıklı: görevler sırayla çalışır.' },
  vector: { nodes: ['Milvus', 'Postgres + pgvector'],
    say: ([m, p]) => !m && !p ? 'İki veritabanı da kapalı: arama yok, RAG cevap veremez.' : !m ? 'Milvus kapalı: onun koleksiyonlarında arama hata verir; veri diskte durur.'
      : !p ? 'Postgres kapalı: pgvector araması hata verir, Milvus çalışır.' : 'Sağlıklı: aynı vektörler iki yerde aranabilir.' },
  gateway: { nodes: ['model-a (stable)', 'model-b (yedek)'],
    say: ([a, b]) => a && b ? 'Sağlıklı: stable cevaplar.' : !a && b ? 'Yedek cevaplar; kullanıcı fark etmez ama uyarı tetiklenir.'
      : a ? 'Stable cevaplar ama yedek yok: bir arıza daha kesinti demek.' : 'İki model de kapalı: 503.' },
  release: { nodes: ['Kalite kapısı', 'Canary sağlıklı', 'Yedek model'],
    say: ([g, c, f]) => g && !c ? 'Kapı bozuk sürümü durdurur: kullanıcıya ulaşmaz.' : !g && !c && f ? 'Kapı yok: kullanıcılar canary\'ye düşer, yedek kurtarır. Rollback gerekir.'
      : !c && !f ? 'Kapı ve yedek yok: canary\'ye düşen istekler başarısız.' : !g ? 'Sürüm denetimsiz yayınlanıyor.' : 'Sağlıklı yayın: kapı, küçük yüzde, sonra terfi.' },
  serving: { nodes: ['GPU', 'Model belleği', 'KV cache yeri'],
    say: ([g, m, k]) => !g ? 'GPU yok: sunucu başlamaz.' : !m ? 'Model belleğe sığmıyor: CUDA out of memory.'
      : !k ? 'KV cache için yer yok: "No available memory for the cache blocks". gpu-memory-utilization artır ya da max-model-len düşür.' : 'Sağlıklı: istekler gruplanarak işlenir.' },
  k8s: { nodes: ['Pod 1', 'Pod 2', 'Nexus'],
    say: ([a, b, n]) => !a && !b ? 'Hiç pod yok: servis kesik. Deployment yenilerini açmaya çalışır.' + (n ? '' : ' Nexus da kapalı: imaj yeni node\'a çekilemez.')
      : !n ? 'Nexus kapalı: çalışan pod\'lar sürer, yeni imaj çekilemez.' : !a || !b ? 'Bir pod yeter; Deployment eksik olanı yeniden açar.' : 'Sağlıklı: iki pod trafik alır.' },
};
document.querySelectorAll('[data-sim]').forEach(root => {
  const sim = SIMS[root.dataset.sim], up = sim.nodes.map(() => true);
  const row = document.createElement('div'), note = document.createElement('div');
  row.style.textAlign = 'center'; note.className = 'card'; root.append(row, note);
  const draw = () => {
    row.innerHTML = '';
    sim.nodes.forEach((name, i) => {
      const e = document.createElement('button');
      e.className = 'node' + (up[i] ? '' : ' dead'); e.style.background = 'transparent'; e.style.color = 'inherit';
      const inside = (sim.inside || []).map(x => '<span class="blk">' + x + '</span>').join('');
      e.innerHTML = name + '<br>' + (up[i] ? inside || 'açık' : 'kapalı');
      e.onclick = () => { up[i] = !up[i]; draw(); };
      row.appendChild(e);
    });
    note.textContent = sim.say(up);
  };
  draw();
});
