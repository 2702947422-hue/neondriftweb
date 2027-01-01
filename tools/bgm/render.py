# -*- coding: utf-8 -*-
"""渲染背景歌曲 4～20 到 music/，并把 music/ 里全部歌曲的大小和 MD5 登记进 src/media-remote.json。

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


def catalog():
    import beats
    import songs
    return {**songs.SONGS, **beats.SONGS}


def encode(pcm, out, sr):
    """编码后解回来看峰值：ffmpeg 的 AAC 偶尔在某个瞬间冒出一个尖刺，超了就关掉对应工具重编。"""
    import numpy as np
    for extra in ([], ['-aac_tns', '0'], ['-aac_tns', '0', '-aac_pns', '0'], ['-aac_coder', 'fast', '-aac_tns', '0']):
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 's16le', '-ar', str(sr), '-ac', '2', '-i', '-', '-c:a', 'aac', '-b:a', '192k', *extra,
                        '-movflags', '+faststart', '-map_metadata', '-1', str(out)], input=pcm, check=True)
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(out), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
        peak = float(np.abs(np.frombuffer(raw, np.float32)).max())
        if peak < 0.97:
            return peak
    raise RuntimeError(f'{out.name} 编码后峰值 {peak:.2f}，会破音')


def render(name):
    import numpy as np
    import synth
    t0 = time.time()
    s, mix, opts = catalog()[name]()
    x = s.master(mix, **opts)
    pcm = (np.clip(x.T, -1, 1) * 32767).astype('<i2').tobytes()
    peak = encode(pcm, OUT / f'{name}.m4a', synth.SR)
    levels = getattr(s, 'level', None) or {k: round(20 * float(np.log10(np.sqrt(np.mean(v ** 2)) + 1e-9)), 1) for k, v in s.bus.items()}
    return f'{name}  {x.shape[1] / synth.SR:.0f}s  {synth.loudness(x):.1f} LUFS  峰值 {peak:.2f}  {time.time() - t0:.0f}s  {levels}'


def register():
    data = json.loads(LIST.read_text('utf-8'))
    data = {k: v for k, v in data.items() if not k.startswith('music/')}
    for f in sorted(OUT.glob('*.m4a'), key=lambda f: (len(f.stem), f.stem)):
        b = f.read_bytes()
        data[f'music/{f.name}'] = {'size': len(b), 'md5': hashlib.md5(b).hexdigest()}
    rows = [f'  {json.dumps(k)}: {{ "size": {v["size"]}, "md5": "{v["md5"]}" }}' for k, v in data.items()]
    LIST.write_text('{\n' + ',\n'.join(rows) + '\n}\n', 'utf-8', newline='\n')


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True)
    if '--list' not in sys.argv:
        todo = sys.argv[1:] or list(catalog())
        # 一首约占 1GB 内存，同时最多 3 首；每首用新进程，随机数才和单独渲染时一样
        with ProcessPoolExecutor(min(len(todo), 3), max_tasks_per_child=1) as pool:
            for line in pool.map(render, todo):
                print(line, flush=True)
    register()
