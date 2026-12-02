# Merges a block of {key: [ar, en]} into console/i18n/{ar,en}.json (keeps existing keys, adds or replaces these).
# Usage: python -I tools/i18n/merge.py <block.json>
import json, sys, io
block = json.load(io.open(sys.argv[1], encoding='utf-8'))
for i, lang in enumerate(['ar', 'en']):
    path = 'console/i18n/%s.json' % lang
    d = json.load(io.open(path, encoding='utf-8'))
    for k, v in block.items():
        d[k] = v[i]
    io.open(path, 'w', encoding='utf-8', newline='\n').write(json.dumps(d, ensure_ascii=False, indent=2) + '\n')
print('merged', len(block), 'keys')
