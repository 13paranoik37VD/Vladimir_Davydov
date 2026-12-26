"""Exercise the two signed bundles against synthetic projects in a temporary home."""
import argparse
import json
import os
from pathlib import Path
import plistlib
import socket
import subprocess
import sys
import tempfile
import time
import urllib.request


def free_port():
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        return sock.getsockname()[1]


def request(port, route, payload=None, token=None):
    headers = {'Content-Type': 'application/json'}
    if token:
        headers['X-D3PB-Token'] = token
    data = json.dumps(payload).encode() if payload is not None else None
    req = urllib.request.Request(f'http://127.0.0.1:{port}{route}', data=data, headers=headers)
    with urllib.request.urlopen(req, timeout=5) as response:
        return json.load(response)


def start(app, home, support, port):
    resources = app / 'Contents/Resources'
    env = {**os.environ, 'HOME': str(home), 'D3PB_HOME': str(home / 'Library/Application Support' / support)}
    return subprocess.Popen([sys.executable, '-B', str(resources / 'bridge.py'), '--seed',
                             str(resources / 'D3_Project_Builder.html'), '--port', str(port), '--no-browser'],
                            cwd=resources, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)


def wait_info(process, port):
    for _ in range(50):
        if process.poll() is not None:
            raise RuntimeError(process.stderr.read().decode())
        try:
            return request(port, '/bridge/info')
        except OSError:
            time.sleep(.1)
    raise RuntimeError('Bridge did not respond')


def exercise(stable, alpha):
    for app in (stable, alpha):
        subprocess.run(['/usr/bin/codesign', '--verify', '--deep', '--strict', app], check=True)
    stable_info, alpha_info = [plistlib.loads((app / 'Contents/Info.plist').read_bytes()) for app in (stable, alpha)]
    assert stable_info['CFBundleIdentifier'] != alpha_info['CFBundleIdentifier']
    assert alpha_info['CFBundleShortVersionString'] == alpha_info['CFBundleVersion'] == '1.0.1'
    assert alpha_info['CFBundleDisplayName'] == alpha_info['CFBundleName'] == 'D3 Project Builder 1.0.1'
    assert '8769' in (alpha / 'Contents/Resources/D3PBDesktop.swift').read_text()
    assert '8767' in (stable / 'Contents/Resources/D3PBDesktop.swift').read_text()
    with tempfile.TemporaryDirectory() as temp:
        home = Path(temp)
        ports = [free_port(), free_port()]
        assert ports[0] != ports[1]
        processes = []
        try:
            for app, support, port in zip((stable, alpha), ('D3 Project Builder 0.9.0', 'D3 Project Builder 1.0.1'), ports):
                processes.append(start(app, home, support, port))
            info = [wait_info(proc, port) for proc, port in zip(processes, ports)]
            assert [i['version'] for i in info] == ['0.9.0', '1.0.1']
            assert info[0]['token'] != info[1]['token']
            def call(index, op, **kwargs):
                return request(ports[index], '/bridge/show/0310', {'op': op, **kwargs}, info[index]['token'])
            assert [call(i, 'version')['bridgeVersion'] for i in (0, 1)] == ['0.9.0', '1.0.1']
            roots = [Path(call(i, 'workspaceInfo')['root']) for i in (0, 1)]
            assert roots[1].name == 'D3 Project Builder 1.0.1'
            assert roots[0] != roots[1] and all(root.is_relative_to(home) for root in roots)
            project = {'format': 1, 'projectId300': 'isolation-test', 'name': 'Stable test', 'objects': []}
            stable_path = Path(call(0, 'projectSave', project=project, verify=True)['path'])
            original = stable_path.read_bytes()
            assert call(1, 'projectList')['projects'] == []
            copy = {**json.loads(original), 'name': 'Alpha test'}
            alpha_path = Path(call(1, 'projectSave', project=copy, verify=True)['path'])
            assert alpha_path.is_relative_to(roots[1]) and stable_path.read_bytes() == original
            assert call(1, 'projectRead', id='isolation-test')['project'] == copy
            # Autosaved revisions preserve the original Alpha file, explicit saves
            # create another checkpoint, and all writes stay outside the stable root.
            alpha_before = alpha_path.read_bytes()
            copy['objects'] = [{'id': 'qa-object', 'type': 'screen'}]
            changed_path = Path(call(1, 'projectSave', project=copy, verify=True)['path'])
            backups = changed_path.parent / 'Backups'
            initial_backups = list(backups.glob('*.d3pb'))
            assert len(initial_backups) == 1 and initial_backups[0].read_bytes() == alpha_before
            copy['name'] = 'Alpha test renamed'
            renamed_path = Path(call(1, 'projectSave', project=copy, verify=True)['path'])
            assert len(list((renamed_path.parent / 'Backups').glob('*.d3pb'))) == 1
            before_explicit = renamed_path.read_bytes()
            copy['objects'] = []
            call(1, 'projectSave', project=copy, backup=True, verify=True)
            assert any(item.read_bytes() == before_explicit for item in (renamed_path.parent / 'Backups').glob('*.d3pb'))
            assert stable_path.read_bytes() == original
            for i, value in enumerate((project, copy)):
                request(ports[i], '/bridge/recovery', {'project': value}, info[i]['token'])
            paths = [home / 'Library/Application Support' / name / 'recovery.d3pb' for name in ('D3 Project Builder 0.9.0', 'D3 Project Builder 1.0.1')]
            assert [json.loads(p.read_bytes()) for p in paths] == [project, copy]
            assert request(ports[1], '/bridge/recovery', token=info[1]['token'])['project'] == copy
            assert call(1, 'updateCheck')['available'] is False
            assert call(1, 'updateInstall')['status'] == 'PREVIEW'
            print('Bundle signatures, separate IDs and ports, simultaneous Bridges, project copy, recovery and Alpha update lock: OK')
        finally:
            for process in processes:
                process.terminate()
                process.wait(timeout=10)
                process.stderr.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('stable', type=Path)
    parser.add_argument('alpha', type=Path)
    args = parser.parse_args()
    exercise(args.stable.resolve(), args.alpha.resolve())
