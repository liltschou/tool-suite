"""Check static page IDs, internal links, locale metadata and JS syntax."""
from html.parser import HTMLParser
from pathlib import Path
import re
import subprocess
from urllib.parse import urlparse

root = Path(__file__).resolve().parents[1]
pages = list(root.glob("*.html")) + list(root.glob("tools/*/index.html")) + [p for lang in ("de","en","fr","es") for p in (root/lang).rglob("*.html")]
class Page(HTMLParser):
    def __init__(self):
        super().__init__(); self.ids=[]; self.refs=[]; self.lang=None; self.h1=0; self.footer=False; self.hub=False
    def handle_starttag(self,tag,attrs):
        a = dict(attrs)
        if tag=="footer": self.footer=True
        if self.footer and tag=="a" and a.get("data-network-link")=="hub" and "data-hub-return" in a: self.hub=True
        if tag=="html": self.lang=a.get("lang")
        if tag=="h1": self.h1+=1
        if "id" in a: self.ids.append(a["id"])
        for key in ("href","src"):
            if a.get(key,"").startswith("/") and not a[key].startswith("//"):
                self.refs.append(a[key])

for path in pages:
    page=Page(); page.feed(path.read_text(encoding="utf-8"))
    assert len(page.ids)==len(set(page.ids)), path
    assert page.h1==1, path
    assert page.hub, (path,"missing footer hub link")
    assert page.lang==(path.relative_to(root).parts[0] if path.relative_to(root).parts[0] in ("de","en","fr","es") else "de"), path
    for ref in page.refs:
        target=root / urlparse(ref).path.lstrip("/")
        if target.is_dir(): target=target/"index.html"
        assert target.is_file(), (path,ref)
    if path.name=="index.html":
        source=(root/"assets/app.js").read_text(encoding="utf-8")
        assert set(re.findall(r'\$\("([A-Za-z0-9]+)"\)', source))<=set(page.ids), path
    print("PASS",path.relative_to(root))
for path in [*(root/"assets").glob("*.js"),root/"sw.js"]:
    subprocess.run(["node","--check",str(path)],check=True)
print("PASS JavaScript syntax")
