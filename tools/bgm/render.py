# -*- coding: utf-8 -*-
"""渲染背景歌曲 4～8 到 music/，并把 music/ 里全部歌曲的大小和 MD5 登记进 src/media-remote.json。

用法：python tools/bgm/render.py            渲染全部（每首一个进程）
      python tools/bgm/render.py bgm5       只渲染一首
      python tools/bgm/render.py --list     不渲染，只重新登记（自己往 music/ 放了新歌时用）
需要 numpy、scipy 和 ffmpeg。渲染完把 music/ 里的文件传到 OSS 的 music/ 目录。
"""
import hashlib
import json
import subprocess
import sys
import time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'music'
LIST = ROOT / 'src' / 'media-remote.json'


def render(name):
    import numpy as np
    import songs
    import synth
    t0 = time.time()
    s, mix, opts = songs.SONGS[name]()
    x = s.master(mix, **opts)
    pcm = (np.clip(x.T, -1, 1) * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 's16le', '-ar', str(synth.SR), '-ac', '2', '-i', '-',
                    '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-map_metadata', '-1', str(OUT / f'{name}.m4a')],
                   input=pcm, check=True)
    levels = {k: round(20 * float(np.log10(np.sqrt(np.mean(v ** 2)) + 1e-9)), 1) for k, v in s.bus.items()}
    return f'{name}  {x.shape[1] / synth.SR:.0f}s  {synth.loudness(x):.1f} LUFS  {time.time() - t0:.0f}s  {levels}'


def register():
    data = json.loads(LIST.read_text('utf-8'))
    data = {k: v for k, v in data.items() if not k.startswith('music/')}
    for f in sorted(OUT.glob('*.m4a')):
        b = f.read_bytes()
        data[f'music/{f.name}'] = {'size': len(b), 'md5': hashlib.md5(b).hexdigest()}
    rows = [f'  {json.dumps(k)}: {{ "size": {v["size"]}, "md5": "{v["md5"]}" }}' for k, v in data.items()]
    LIST.write_text('{\n' + ',\n'.join(rows) + '\n}\n', 'utf-8', newline='\n')


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True)
    if '--list' not in sys.argv:
        import songs
        todo = sys.argv[1:] or list(songs.SONGS)
        with ProcessPoolExecutor(min(len(todo), 5)) as pool:
            for line in pool.map(render, todo):
                print(line, flush=True)
    register()
