"""Export only the shared, generated Alpha runtime from a completed macOS bundle."""
import argparse
import plistlib
from pathlib import Path
import zipfile


def export(app: Path, destination: Path):
    info = plistlib.loads((app / 'Contents/Info.plist').read_bytes())
    if info.get('CFBundleIdentifier') != 'local.d3pb.projectbuilder.alpha100':
        raise ValueError('Expected the separate 1.0.0 Alpha application')
    resources = app / 'Contents/Resources'
    names = ['D3_Project_Builder.html', 'bridge.py', 'app_manifest.json']
    names.extend(file.name for file in sorted(resources.glob('d3pb_*.py')))
    with zipfile.ZipFile(destination, 'w', compression=zipfile.ZIP_DEFLATED) as archive:
        for name in names:
            archive.write(resources / name, 'Resources/' + name)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('app', type=Path)
    parser.add_argument('destination', type=Path)
    args = parser.parse_args()
    export(args.app, args.destination)
