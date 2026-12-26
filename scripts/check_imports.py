#!/usr/bin/env python3
"""Derleyici olmadan temel tutarlılık denetimi: göreli import yolları, adlandırılmış/varsayılan export'lar, lazy import'lar."""
import os, re, sys
root = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/personal-os/src'
EXTS = ['.ts', '.tsx', '/index.ts', '/index.tsx']
files = []
for d, _, fs in os.walk(root):
    for f in fs:
        if f.endswith(('.ts', '.tsx')): files.append(os.path.join(d, f))

def resolve(base, spec):
    p = os.path.normpath(os.path.join(os.path.dirname(base), spec))
    for e in [''] + EXTS:
        if os.path.isfile(p + e) and (p + e).endswith(('.ts', '.tsx')): return p + e
    return None

export_cache = {}
def exports_of(path):
    if path in export_cache: return export_cache[path]
    s = open(path, encoding='utf-8').read()
    names, default = set(), False
    for m in re.finditer(r'^export\s+(?:declare\s+)?(?:async\s+)?(?:const|let|var|function\*?|class|interface|type|enum)\s+([A-Za-z0-9_$]+)', s, re.M): names.add(m.group(1))
    for m in re.finditer(r'^export\s*\{([^}]*)\}', s, re.M):
        for part in m.group(1).split(','):
            part = part.strip()
            if not part: continue
            names.add(part.split(' as ')[-1].strip())
    if re.search(r'^export\s+default\b', s, re.M): default = True
    export_cache[path] = (names, default)
    return export_cache[path]

errors = []
for f in sorted(files):
    s = open(f, encoding='utf-8').read()
    rel = os.path.relpath(f, root)
    # statik import
    for m in re.finditer(r'^import\s+(type\s+)?([^\'";]+?)\s+from\s+[\'"]([^\'"]+)[\'"]', s, re.M):
        clause, spec = m.group(2).strip(), m.group(3)
        if not spec.startswith('.'): continue
        target = resolve(f, spec)
        if not target: errors.append(f'{rel}: import yolu çözülemedi: {spec}'); continue
        names, has_default = exports_of(target)
        dm = re.match(r'^([A-Za-z0-9_$]+)\s*(?:,|$)', clause)
        if dm and not clause.startswith('{') and not clause.startswith('*'):
            if not has_default: errors.append(f'{rel}: {spec} varsayılan export içermiyor')
        nm = re.search(r'\{([^}]*)\}', clause)
        if nm:
            for part in nm.group(1).split(','):
                part = part.strip()
                if not part: continue
                orig = re.sub(r'^type\s+', '', part).split(' as ')[0].strip()
                if orig not in names: errors.append(f'{rel}: {spec} içinde "{orig}" export edilmiyor')
    # dinamik (lazy) import
    for m in re.finditer(r'import\(\s*[\'"](\.[^\'"]*)[\'"]\s*\)', s):
        target = resolve(f, m.group(1))
        if not target: errors.append(f'{rel}: lazy import çözülemedi: {m.group(1)}')
        elif not exports_of(target)[1]: errors.append(f'{rel}: lazy import edilen {m.group(1)} varsayılan export içermiyor')
    # kullanılmayan import (uyarı)
    for m in re.finditer(r'^import\s+(?:type\s+)?\{([^}]*)\}\s+from', s, re.M):
        for part in m.group(1).split(','):
            name = re.sub(r'^type\s+', '', part.strip()).split(' as ')[-1].strip()
            if name and len(re.findall(r'\b' + re.escape(name) + r'\b', s)) < 2:
                errors.append(f'{rel}: (uyarı) kullanılmayan import: {name}')
print(f'{len(files)} dosya tarandı, {len(errors)} bulgu')
for e in errors: print(' -', e)
sys.exit(1 if any('uyarı' not in e for e in errors) else 0)
