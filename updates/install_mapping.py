#!/usr/bin/env python3
"""D3PB additive GitHub editor updater. First run with app CLOSED."""
import datetime
import hashlib
import pathlib
import re
import os
import shutil
import subprocess
import sys
import tempfile
import threading

HOME = pathlib.Path.home()
EDITOR = HOME / "Library" / "Application Support" / "D3 Project Builder" / "D3_Project_Builder.html"
REPO = "https://raw.githubusercontent.com/13paranoik37VD/Vladimir_Davydov/"
FIRST = "3fcf92afb3753cca70e6db83c79807e8f7e2a00e"
FILE = "/updates/editor_extension.js"
BEGIN = "// D3PB_GITHUB_EXTENSION_BEGIN\n"
END = "// D3PB_GITHUB_EXTENSION_END\n"
HEADER = re.compile(r"// D3PB_EDITOR_EXTENSION (\d+\.\d+\.\d+)\n")
LOCK = threading.Lock()

def version(s):
    if not HEADER.match(s):
        raise ValueError("Invalid editor extension header")
    return HEADER.match(s).group(1)

def ver(s):
    return tuple(map(int, s.split(".")))

def download(ref):
    if ref != "main" and not re.fullmatch(r"[a-f0-9]{40}", ref):
        raise ValueError("Invalid GitHub ref")
    data = subprocess.check_output(["/usr/bin/curl", "-q", "--fail", "--silent",
        "--show-error", "--location", "--proto", "=https", "--proto-redir", "=https",
        "--max-redirs", "5", "--max-time", "25", "--max-filesize", "524288",
        "--header", "Cache-Control: no-cache", REPO+ref+FILE])
    if len(data) > 524288:
        raise ValueError("Extension too large")
    s = data.decode("utf-8")
    version(s)
    if "</script" in s.lower() or BEGIN in s or END in s or "\x00" in s:
        raise ValueError("Invalid embedded script")
    return s.rstrip()+"\n"

def assert_base(s):
    if "D3PB_SHOW_037" not in s or not re.search(r"const VERSION\s*=\s*['\"]0\.3\.[78]['\"]",s):
        raise ValueError("Expected installed 0.3.7 or 0.3.8 editor; no files changed")
    if s.count(BEGIN) != s.count(END) or s.count(BEGIN) > 1:
        raise ValueError("Unexpected extension block")

def current(s):
    assert_base(s)
    if BEGIN not in s:
        return "0.0.0"
    start=s.index(BEGIN)+len(BEGIN)
    end=s.index(END)
    if end<start:
        raise ValueError("Invalid extension block")
    return version(s[start:end])

def patch_editor(s,ext):
    old=current(s)
    if ver(version(ext)) < ver(old):
        raise ValueError("Downgrade blocked")
    block=BEGIN+ext.rstrip()+"\n"+END
    if BEGIN in s:
        return s[:s.index(BEGIN)]+block+s[s.index(END)+len(END):]
    anchor="initialize().catch(e=>{"
    if s.count(anchor)!=1:
        raise ValueError("Unexpected initialization layout")
    return s.replace(anchor,block+"\n"+anchor,1)

def patch_bridge(s):
    if "/bridge/editor/extension" in s:
        if "from d3pb_mapping_update import update" not in s:
            raise ValueError("Unexpected existing route")
        return s
    found=list(re.finditer(r"(?m)^([ \t]*)elif\s+path\s*==\s*(['\"])/bridge/show/037\2\s*:",s))
    if len(found)!=1:
        raise ValueError("Expected installed 0.3.7/0.3.8 Bridge")
    m=found[0]; i=m.group(1)
    code=i+"elif path=='/bridge/editor/extension':\n"+i+"    from d3pb_mapping_update import update\n"+i+"    out=update(d)\n"
    return s[:m.start()]+code+s[m.start():]

def atomic_write(p,data,mode=None):
    if mode is None:
        mode=p.stat().st_mode & 0o777 if p.exists() else 0o644
    with tempfile.NamedTemporaryFile(dir=p.parent,delete=False) as f:
        tmp=pathlib.Path(f.name)
        f.write(data); f.flush(); os.fsync(f.fileno())
    try:
        os.chmod(tmp,mode); os.replace(tmp,p)
    finally:
        if tmp.exists():
            tmp.unlink()

def write_changes(changes):
    stamp=datetime.datetime.now().strftime("%Y%m%d_%H%M%S_%f")
    backups={}; written=[]
    for p,s in changes:
        if p.exists():
            b=p.with_name(p.name+".before_github_"+stamp)
            shutil.copy2(p,b);backups[p]=b
    try:
        for p,s in changes:
            atomic_write(p,s.encode("utf-8"));written.append(p)
    except BaseException:
        for p in reversed(written):
            if p in backups:
                atomic_write(p,backups[p].read_bytes(),backups[p].stat().st_mode&0o777)
            elif p.exists():
                p.unlink()
        raise
    return [str(p) for p in backups.values()]

def update(d):
    # Called only by the authenticated local bridge. No user-provided URL or code.
    action=d.get("action")
    if action not in ("check","install"):
        raise ValueError("Expected check or install")
    with LOCK:
        old=EDITOR.read_text(encoding="utf-8")
        installed=current(old)
        ext=download("main")
        latest=version(ext)
        digest=hashlib.sha256(ext.encode("utf-8")).hexdigest()
        available=ver(latest)>ver(installed)
        if action=="install" and available:
            expected=d.get("expected")
            if expected != digest:
                raise ValueError("GitHub update changed. Check again.")
            new=patch_editor(old,ext)
            if EDITOR.read_text(encoding="utf-8")!=old:
                raise ValueError("Editor changed while updating. No files written.")
            backups=write_changes([(EDITOR,new)])
            return {"current":latest,"latest":latest,"available":False,"backups":backups}
        return {"current":installed,"latest":latest,"available":available,"sha256":digest}

def install():
    app="D3 Project Builder.app"
    candidates=[pathlib.Path("/Applications")/app,HOME/"Applications"/app,HOME/"Downloads"/app,HOME/"Desktop"/app]
    candidates+=list((HOME/"Downloads").glob("d3_builder_*/"+app))+list((HOME/"Desktop").glob("d3_builder_*/"+app))
    files=list(dict.fromkeys((a/"Contents"/"Resources"/"bridge.py").resolve() for a in candidates if (a/"Contents"/"Resources"/"bridge.py").is_file() and (a/"Contents"/"Resources"/"d3pb_show037.py").is_file()))
    if not files:
        raise ValueError("Working 0.3.7 or 0.3.8 app not found. Move app to Applications and rerun.")
    if len(files)>1:
        for i,p in enumerate(files,1):
            print("%s. %s"%(i,p))
        n=int(input("Select the app used for tests: "))
        if not 1<=n<=len(files):
            raise ValueError("Cancelled")
        bridge=files[n-1]
    else:
        bridge=files[0]
    old=EDITOR.read_text(encoding="utf-8")
    installed=current(old)
    ext=download(FIRST)
    if ver(installed)>ver(version(ext)):
        raise ValueError("Newer editor extension already installed")
    new=patch_editor(old,ext)
    newbridge=patch_bridge(bridge.read_text(encoding="utf-8"))
    module=bridge.with_name("d3pb_mapping_update.py")
    source=pathlib.Path(__file__).read_text(encoding="utf-8")
    compile(source,str(module),"exec")
    compile(newbridge,str(bridge),"exec")
    if EDITOR.read_text(encoding="utf-8")!=old:
        raise ValueError("Editor changed while installing")
    backups=write_changes([(module,source),(bridge,newbridge),(EDITOR,new)])
    print("Installed Mapping "+version(ext)+" and GitHub Updates. Core 0.3.7/0.3.8 retained.")
    print("Reopen:",bridge.parents[2])
    print("Backups:",*backups,sep="\n")

if __name__=="__main__":
    try:
        install()
    except Exception as e:
        sys.exit("INSTALL STOPPED: "+str(e))
