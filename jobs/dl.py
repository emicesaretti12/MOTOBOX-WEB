import json, os, re, urllib.request, concurrent.futures as cf
S = "https://szgencxcwhhjwonubika.supabase.co"
K = "sb_publishable_C4tFvXzQJi_o8TWPpdVg3A_f0X0aGss"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36"
EXT = {"image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/avif": "avif", "image/gif": "gif", "image/svg+xml": "svg"}

def get(url, accept="image/avif,image/webp,image/png,image/*,*/*"):
    m = re.match(r"https?://[^/]+", url)
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": accept, "Referer": (m.group(0) + "/") if m else ""})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read(), r.headers.get("content-type", "").split(";")[0].strip()

cfg = json.load(open("jobs/jobs.json"))
tasks = []  # (dest_base, url)
if cfg.get("todas"):
    req = urllib.request.Request(S + "/rest/v1/inventario_motos?select=id,imagen_url&visible_web=eq.true", headers={"apikey": K, "Authorization": "Bearer " + K})
    for r in json.load(urllib.request.urlopen(req, timeout=60)):
        if r.get("imagen_url"):
            tasks.append((f"raw/{r['id']}/main", r["imagen_url"]))
if cfg.get("galeria"):
    req = urllib.request.Request(S + "/rest/v1/inventario_motos?select=id,imagenes&visible_web=eq.true", headers={"apikey": K, "Authorization": "Bearer " + K})
    for r in json.load(urllib.request.urlopen(req, timeout=60)):
        for i, u in enumerate((r.get("imagenes") or [])[1:]):
            tasks.append((f"raw/g-{r['id']}/{i}", u))
for key, urls in cfg.get("extra", {}).items():
    for i, u in enumerate(urls):
        tasks.append((f"raw/{key}/alt{i}", u))
log = {}
def run(t):
    base, url = t
    try:
        data, ct = get(url)
        ext = EXT.get(ct) or url.rsplit(".", 1)[-1].split("?")[0][:4].lower()
        os.makedirs(os.path.dirname(base), exist_ok=True)
        open(f"{base}.{ext}", "wb").write(data)
        return base, {"url": url, "file": f"{base}.{ext}", "bytes": len(data), "ct": ct}
    except Exception as e:
        return base, {"url": url, "err": str(e)[:200]}
with cf.ThreadPoolExecutor(12) as ex:
    for b, info in ex.map(run, tasks):
        log[b] = info
os.makedirs("rest", exist_ok=True)
for name, path in cfg.get("rest", {}).items():
    req = urllib.request.Request(S + "/rest/v1/" + path, headers={"apikey": K, "Authorization": "Bearer " + K})
    try:
        open(f"rest/{name}.json", "wb").write(urllib.request.urlopen(req, timeout=60).read())
    except Exception as e:
        open(f"rest/{name}.err", "w").write(str(e))
os.makedirs("pages", exist_ok=True)
for name, url in cfg.get("pages", {}).items():
    try:
        data, _ = get(url, "text/html")
        open(f"pages/{name}.html", "wb").write(data)
    except Exception as e:
        open(f"pages/{name}.err", "w").write(str(e))
os.makedirs("raw", exist_ok=True)
json.dump(log, open("raw/index.json", "w"), indent=1)
print(sum(1 for v in log.values() if "err" in v), "errores de", len(log))
