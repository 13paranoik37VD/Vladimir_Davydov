"""Build D3 Project Builder 0.9.0 from a signed 0.8.0 or existing 0.9.0 bundle."""
import argparse
import hashlib
from pathlib import Path
import plistlib
import re
import subprocess
import tempfile

VERSION = '0.9.0'
TITLE = 'D3 Project Builder 0.9.0'
IDENTIFIER = 'local.d3pb.projectbuilder.preview090'
PORT = '8767'
REPO = Path(__file__).resolve().parents[2]


def check(*args):
    subprocess.run(args, check=True)


def build(base, output):
    if output.name != TITLE + '.app' or output.exists() or output == base:
        raise ValueError(f'Provide a new destination named {TITLE}.app')
    check('/usr/bin/codesign', '--verify', '--deep', '--strict', base)
    original = plistlib.loads((base / 'Contents/Info.plist').read_bytes())
    base_version = original['CFBundleShortVersionString']
    if base_version not in ('0.8.0', VERSION):
        raise ValueError('The seed application must be 0.8.0 or 0.9.0')
    if base_version == VERSION and original['CFBundleIdentifier'] != IDENTIFIER:
        raise ValueError('Unexpected 0.9.0 bundle identifier')
    with tempfile.TemporaryDirectory(prefix='d3pb-preview-', dir=output.parent) as temp:
        stage = Path(temp)
        app = stage / output.name
        check('/usr/bin/ditto', base, app)
        contents = app / 'Contents'
        res = contents / 'Resources'
        plist = {**original, 'CFBundleName': TITLE, 'CFBundleDisplayName': TITLE,
                 'CFBundleIdentifier': IDENTIFIER, 'CFBundleVersion': VERSION, 'CFBundleShortVersionString': VERSION}
        (contents / 'Info.plist').write_bytes(plistlib.dumps(plist))
        bundle = (REPO / 'updates/show0310.js').read_bytes()
        python = (REPO / 'updates/show0310.py').read_bytes()
        if len(bundle) > 524288 or len(python) > 524288 or b'</script' in bundle.lower():
            raise ValueError('Candidate exceeds integration limits')
        if b"SHOW_VERSION='0.9.0'" not in python:
            raise ValueError('Candidate bridge version mismatch')
        compile(python, 'd3pb_show0310.py', 'exec')
        (res / 'd3pb_show0310.py').write_bytes(python)
        seed = res / 'D3_Project_Builder.html'
        data = seed.read_bytes()
        begin, end = b'// D3PB_SHOW_0310_BEGIN\n', b'// D3PB_SHOW_0310_END\n'
        if data.count(begin) != 1 or data.count(end) != 1:
            raise ValueError('Invalid integration markers on seed')
        prefix, suffix = data.split(begin, 1)
        _, suffix = suffix.split(end, 1)
        data = prefix + begin + bundle.rstrip() + b'\n' + end + suffix
        data = re.sub(rb"const VERSION='0\.8\.0'",b"const VERSION='0.9.0'",data,count=1)
        if b"const VERSION='0.9.0'" not in data:
            raise ValueError('Cannot identify editor version')
        seed.write_bytes(data)
        bridge = res / 'bridge.py'
        text = bridge.read_text()
        text, changes = re.subn(r"(?m)^VERSION\s*=\s*['\"]"+re.escape(base_version)+r"['\"]", "VERSION = '0.9.0'", text, count=1)
        if changes != 1:
            raise ValueError('Cannot identify native bridge version')
        needle = "                        from d3pb_mapping_update import update"
        if text.count(needle) != 1:
            raise ValueError('Cannot identify legacy update route')
        refusal = "                        raise ValueError('Legacy updates are disabled in this preview')\n"
        if refusal not in text:
            text = text.replace(needle, refusal + needle, 1)
        compile(text, str(bridge), 'exec')
        bridge.write_text(text)
        swift = (REPO / 'native/macos/D3PBDesktop.swift').read_text()
        swift = swift.replace('8766', PORT).replace('D3 Project Builder', TITLE)
        needle = '        env["PYTHONUNBUFFERED"] = "1"'
        if swift.count(needle) != 1:
            raise ValueError('Cannot identify native environment')
        swift = swift.replace(needle, needle+'\n        env["D3PB_PREVIEW"] = "090"\n        env["D3PB_HOME"] = support.path',1)
        needle = '        try fm.createDirectory(at: support, withIntermediateDirectories: true)'
        if swift.count(needle) != 1:
            raise ValueError('Cannot identify preview editor directory')
        swift = swift.replace(needle, needle + '''
        let previewPage = support.appendingPathComponent(seed.lastPathComponent)
        let candidatePage = try Data(contentsOf: seed)
        if (try? Data(contentsOf: previewPage)) != candidatePage {
            try candidatePage.write(to: previewPage, options: .atomic)
        }''', 1)
        host = res / 'D3PBDesktop.swift'
        host.write_text(swift)
        launcher = contents / 'MacOS' / original['CFBundleExecutable']
        check('/usr/bin/xcrun', 'swiftc', '-O', '-module-cache-path', str(stage / 'module-cache'),
              '-o', launcher, host)
        check('/usr/bin/codesign', '--force', '--sign', '-', app)
        check('/usr/bin/codesign', '--verify', '--deep', '--strict', app)
        for part in (bundle, python):
            print(hashlib.sha256(part).hexdigest())
        app.rename(output)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base', type=Path)
    parser.add_argument('destination', type=Path)
    args = parser.parse_args()
    build(args.base.resolve(),args.destination.absolute())
