#!/usr/bin/env python3
"""Run one lesson in a headless browser: load it, push every control, report errors.

Usage: python3 tools/check_lesson.py temel-2 [--shot out.png]
Needs Edge or Chrome; set BROWSER to its path if it is not found. Does not touch docs/.
"""
import html
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

DOCS = Path(__file__).resolve().parent.parent / "docs"
EDGE = "/mnt/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
BROWSER = os.environ.get("BROWSER_BIN") or (EDGE if Path(EDGE).exists() else shutil.which("chromium") or shutil.which("google-chrome"))
DRIVER = """<script>
window.__errs=[];onerror=m=>{__errs.push(String(m))};addEventListener('unhandledrejection',e=>__errs.push(String(e.reason)));
addEventListener('load',()=>setTimeout(()=>{
  const report={errs:__errs};
  try{
    const lab=document.querySelector('.algo');
    report.initial=lab.querySelector('.say')?.textContent;
    const ranges=()=>[...lab.querySelectorAll('input[type=range]')], start=ranges().map(i=>i.value);
    for(const v of ['min','max']){ranges().forEach(i=>{i.value=i[v];i.dispatchEvent(new Event('input'))});report['at_'+v]=lab.querySelector('.say')?.textContent}
    ranges().forEach((i,n)=>{i.value=start[n];i.dispatchEvent(new Event('input'))});
    lab.querySelectorAll('select').forEach(s=>{for(let i=0;i<s.options.length;i++){s.selectedIndex=i;s.dispatchEvent(new Event('change'))}s.selectedIndex=0;s.dispatchEvent(new Event('change'))});
    lab.querySelectorAll('input[type=checkbox]').forEach(c=>{c.click();c.click()});
    for(let round=0;round<3;round++)[...lab.querySelectorAll('button')].forEach(b=>{if(b.isConnected&&!b.disabled)b.click()});
  }catch(e){__errs.push(e.stack||e.message)}
  setTimeout(()=>{
    report.after=document.querySelector('.algo .say')?.textContent;
    report.suspicious=(document.querySelector('main').innerText.match(/NaN|undefined|\\[object|Infinity/g)||[]).slice(0,5);
    report.wide=document.querySelector('main').scrollWidth>document.querySelector('main').clientWidth+2;
    const r=document.createElement('pre');r.id='result';r.textContent=JSON.stringify(report);document.body.prepend(r);
  },800);
},300));
</script>"""


def main():
    name = sys.argv[1]
    track = name.rsplit("-", 1)[0]
    body = (DOCS / "src" / "tracks" / f"{name}.html").read_text()
    ids = re.findall(r'<section id="(\w+)"', body)
    assert ids == ["ozet", "kavram", "lab", "dene", "soru"], f"wrong sections: {ids}"
    scripts = ["app.js", "algo.js"] + ([f"lab-{track}.js"] if (DOCS / f"lab-{track}.js").exists() else [])
    root = "/mnt/c/Users/Public" if BROWSER == EDGE else None
    with tempfile.TemporaryDirectory(dir=root) as tmp:
        for f in scripts + ["style.css"]:
            shutil.copy(DOCS / f, tmp)

        def page(driver):
            tags = "".join(f'<script src="{s}"></script>' for s in scripts)
            path = Path(tmp) / ("t.html" if driver else "s.html")
            path.write_text(f'<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><link rel="stylesheet" href="style.css"></head>'
                            f'<body>{driver}<nav><a class="brand">x</a></nav><main>{body}</main>{tags}</body></html>')
            if BROWSER == EDGE:
                return "file:///" + subprocess.check_output(["wslpath", "-m", str(path)], text=True).strip()
            return path.as_uri()

        base = [BROWSER, "--headless", "--disable-gpu", "--virtual-time-budget=20000"]
        out = subprocess.run(base + ["--dump-dom", page(DRIVER)], capture_output=True, text=True, errors="replace", timeout=90).stdout
        match = re.search(r'<pre id="result"[^>]*>(\{.*?\})(?:<button[^<]*</button>)?</pre>', out, re.S)
        print(json.dumps(json.loads(html.unescape(match.group(1))), ensure_ascii=False, indent=1) if match else "NO RESULT (script error before load?)")
        if "--shot" in sys.argv:
            target = Path(sys.argv[sys.argv.index("--shot") + 1]).resolve()
            shot = Path(tmp) / "shot.png"
            win = subprocess.check_output(["wslpath", "-w", str(shot)], text=True).strip() if BROWSER == EDGE else str(shot)
            subprocess.run(base + ["--hide-scrollbars", "--window-size=1360,2000", f"--screenshot={win}", page("")], capture_output=True, timeout=90)
            shutil.copy(shot, target)


if __name__ == "__main__":
    main()
