"""Builds dist/tebyan-usb.zip for the USB stick (RUNBOOK sections 0 and 1).

A real zip, so Windows' Extract All opens it, with one top folder, tebyan/. It holds the app, the tests, the docs
and the four films in dist/video. It leaves out what only the dev PC needs: node_modules, backups, .build, the
runtime data folder, and the film's raw takes and build media (re-rendering needs the dev PC anyway).
    python tools/usb_zip.py
"""
import os
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'dist', 'tebyan-usb.zip')
SKIP_ANY = {'node_modules', '.git', '.wrangler', '__pycache__'}
SKIP_TOP = {'backups', '.build', 'data'}
SKIP_UNDER = ('film/public/', 'film/assets/', 'film/out/', 'film/takes/')
STORED = {'.mp4', '.mp3', '.wav', '.png', '.jpg', '.jpeg', '.woff2', '.zip'}


def wanted(rel):
    parts = rel.split('/')
    if any(p in SKIP_ANY for p in parts) or parts[0] in SKIP_TOP:
        return False
    if rel.startswith(SKIP_UNDER):
        return False
    if parts[0] == 'dist':
        return rel.startswith('dist/video/')  # the films and their checks, never an older zip
    return not rel.endswith('.log')


def main():
    files = []
    for base, dirs, names in os.walk(ROOT):
        dirs[:] = sorted(d for d in dirs if d not in SKIP_ANY)
        for n in sorted(names):
            rel = os.path.relpath(os.path.join(base, n), ROOT).replace(os.sep, '/')
            if wanted(rel):
                files.append(rel)
    tmp = OUT + '.part'
    with zipfile.ZipFile(tmp, 'w') as z:
        for rel in files:
            kind = zipfile.ZIP_STORED if os.path.splitext(rel)[1].lower() in STORED else zipfile.ZIP_DEFLATED
            z.write(os.path.join(ROOT, rel), 'tebyan/' + rel, compress_type=kind)
    with zipfile.ZipFile(tmp) as z:
        bad = z.testzip()
        if bad:
            sys.exit('zip check failed at ' + bad)
        names = z.namelist()
    os.replace(tmp, OUT)
    films = [n for n in names if n.startswith('tebyan/dist/video/') and n.endswith('.mp4')]
    print('dist/tebyan-usb.zip: %d files, %.1f MB, films: %s' % (len(names), os.path.getsize(OUT) / 1e6, ', '.join(os.path.basename(f) for f in films) or 'none'))


if __name__ == '__main__':
    main()
