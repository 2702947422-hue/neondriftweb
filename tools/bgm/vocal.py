"""带人声的 DJ 歌（bgm41～46）：歌词、风格和生成脚本。

本机没有显卡，要放到 Google Colab（T4）上跑，用的是开源模型 ACE-Step 1.5（MIT 授权）：
    git clone --depth 1 https://github.com/ACE-Step/ACE-Step-1.5.git /content/ace
    cd /content/ace && uv sync --python 3.12
    MPLBACKEND=agg .venv/bin/python vocal.py make     # 每首出两版，存到 /content/songs
    MPLBACKEND=agg .venv/bin/python vocal.py check    # 语音识别核对唱词，给每版打分
    MPLBACKEND=agg .venv/bin/python vocal.py pack     # 两版都统一响度、编码到 /content/music
Colab 断开后文件就没了，做完马上下载。挑好的版本改名成 bgmN.m4a 放进 music/，再执行 render.py --list 登记。
目前歌单里用的版本：41A、42A、43B、44B、45B、46B（A、B 依次对应 seeds 里的两个数）。
"""
import json, os, re, subprocess, sys, time
from pathlib import Path

OUT = Path('/content/songs')
SECONDS = 150
STRUCT = ('DJ intro with beat only before the vocal enters, build-ups, explosive instrumental drops, '
          'clear upfront lead vocal, polished club mix')

SONGS = {
    'bgm41': dict(title='踩到底', lang='zh', bpm=138, key='A minor', seeds=(2027, 138),
        style='Chinese big room festival EDM, energetic female vocal, clear Mandarin singing, punchy four-on-the-floor kick, '
              'pumping sidechain bass, bright supersaw lead', lyrics='''[Intro - Instrumental]

[Verse 1 - rhythmic]
霓虹落在挡风玻璃
心跳比转速先到红区
后视镜里那些回忆
全都甩进尾灯里

[Build - building energy]
三 二 一 绿灯亮起
谁还在原地犹豫

[Chorus - high energy]
踩到底 踩到底 别给风留余地
每一个弯道 都写着我的名字
踩到底 踩到底 今夜没有距离
整座城市 陪我们冲过天际

[Drop - Instrumental]

[Verse 2 - rhythmic]
隧道灯光连成一线
轮胎在唱滚烫的诗篇
输赢留给明天去算
此刻只想更靠前

[Build - building energy]
三 二 一 引擎轰鸣
把黑夜一起叫醒

[Chorus - high energy]
踩到底 踩到底 别给风留余地
每一个弯道 都写着我的名字
踩到底 踩到底 今夜没有距离
整座城市 陪我们冲过天际

[Drop - Instrumental]

[Outro - Instrumental]
'''),
    'bgm42': dict(title='霓虹不眠', lang='zh', bpm=126, key='F minor', seeds=(42, 860),
        style='Chinese deep house and slap house, smooth charismatic male vocal, clear Mandarin singing, deep bouncing bassline, '
              'crisp claps, moody night-drive synths, catchy hook', lyrics='''[Intro - Instrumental]

[Verse 1 - smooth]
凌晨两点的高架桥
路灯排队向后奔跑
你说这城市太吵闹
我把音乐再调高

[Build - building energy]
不用说话 不用解答
跟着节拍出发

[Chorus - catchy]
霓虹不眠 我也不眠
油门踩过一整个夏天
霓虹不眠 你在身边
让这条路没有终点

[Drop - Instrumental]

[Verse 2 - smooth]
海风吹进半开的窗
月亮停在你的肩膀
导航早就忘了方向
我们越开越明亮

[Build - building energy]
不用说话 不用解答
跟着节拍出发

[Chorus - catchy]
霓虹不眠 我也不眠
油门踩过一整个夏天
霓虹不眠 你在身边
让这条路没有终点

[Drop - Instrumental]

[Outro - Instrumental]
'''),
    'bgm43': dict(title='Redline Heart', lang='en', bpm=128, key='G minor', seeds=(43, 1284),
        style='future house and electro pop, powerful female vocal, clear English singing, festival energy, '
              'plucky synth hook, heavy bouncing bass, tight drums', lyrics='''[Intro - Instrumental]

[Verse 1 - rhythmic]
City lights are melting on the glass
I can feel the thunder shifting fast
Every corner calling out my name
I was born to dance inside the flame

[Build - building energy]
Hands up high, hold it tight
We are taking off tonight

[Chorus - high energy]
I got a redline heart, and it won't slow down
Burning through the dark in a neon town
I got a redline heart, can you hear that sound
We don't touch the brakes till the sun comes round

[Drop - Instrumental]

[Verse 2 - rhythmic]
Rubber on the road like a drum machine
Chasing down the brightest star I've seen
Leave the noise behind us in the rain
Nothing but the engine in my veins

[Build - building energy]
Hands up high, hold it tight
We are taking off tonight

[Chorus - high energy]
I got a redline heart, and it won't slow down
Burning through the dark in a neon town
I got a redline heart, can you hear that sound
We don't touch the brakes till the sun comes round

[Drop - Instrumental]

[Outro - Instrumental]
'''),
    'bgm44': dict(title='밤을 달려', lang='ko', bpm=132, key='E minor', seeds=(44, 1324),
        style='K-pop EDM dance track, bright confident female vocal, clear Korean singing, hard-hitting electro house drums, '
              'glossy synth stabs, addictive chorus', lyrics='''[Intro - Instrumental]

[Verse 1 - rhythmic]
네온 불빛 아래 시동을 걸어
심장 소리가 점점 커져 가
망설였던 어제는 잊어버려
지금 이 순간만 바라봐

[Build - building energy]
하나 둘 셋 준비됐어
멈출 생각은 없어

[Chorus - high energy]
달려 달려 밤을 달려
바람보다 더 빠르게
달려 달려 끝까지 달려
별빛마저 따라오게

[Drop - Instrumental]

[Verse 2 - rhythmic]
창문 너머 도시가 춤을 추고
뜨거운 리듬이 나를 감싸
내일 걱정은 저 멀리 던지고
음악을 더 크게 높여 봐

[Build - building energy]
하나 둘 셋 준비됐어
멈출 생각은 없어

[Chorus - high energy]
달려 달려 밤을 달려
바람보다 더 빠르게
달려 달려 끝까지 달려
별빛마저 따라오게

[Drop - Instrumental]

[Outro - Instrumental]
'''),
    'bgm45': dict(title='真夜中の峠', lang='ja', bpm=154, key='B minor', seeds=(45, 1545),
        style='Japanese eurobeat, fast and passionate female vocal, clear Japanese singing, racing mountain-pass energy, '
              'galloping bassline, brilliant synth brass riffs', lyrics='''[Intro - Instrumental]

[Verse 1 - rhythmic]
ヘッドライトが闇を切り裂く
高鳴る鼓動 もう止まらない
迷いはすべて置いてきたから
風の向こうへ走り出す

[Build - building energy]
さあ 目を開けて
限界を超えてゆけ

[Chorus - high energy]
駆け抜けろ 真夜中の峠
誰にも負けない 炎になれ
駆け抜けろ 星空の下で
夜明けの先まで 君と行こう

[Drop - Instrumental]

[Verse 2 - rhythmic]
カーブの先に光が見える
タイヤの歌が夜に響く
涙も夢もアクセルに乗せ
今この時を生きている

[Build - building energy]
さあ 目を開けて
限界を超えてゆけ

[Chorus - high energy]
駆け抜けろ 真夜中の峠
誰にも負けない 炎になれ
駆け抜けろ 星空の下で
夜明けの先まで 君と行こう

[Drop - Instrumental]

[Outro - Instrumental]
'''),
    'bgm46': dict(title='Fuego en la Pista', lang='es', bpm=104, key='D minor', seeds=(46, 1046),
        style='Latin moombahton and reggaeton club banger, charismatic male vocal, clear Spanish singing, heavy dembow drums, '
              'brass stabs, hot summer night party', lyrics='''[Intro - Instrumental]

[Verse 1 - rhythmic]
La noche enciende la ciudad
Mi corazón quiere volar
Las luces bailan al pasar
Y nadie nos puede parar

[Build - building energy]
Sube, sube el motor
Siente, siente el calor

[Chorus - high energy]
Hay fuego, fuego en la pista
No me pierdas de vista
Fuego, fuego en la pista
Que la noche es infinita

[Drop - Instrumental]

[Verse 2 - rhythmic]
El viento canta junto a mí
No hay otro sitio, estoy aquí
La luna quiere competir
Y yo no pienso ya dormir

[Build - building energy]
Sube, sube el motor
Siente, siente el calor

[Chorus - high energy]
Hay fuego, fuego en la pista
No me pierdas de vista
Fuego, fuego en la pista
Que la noche es infinita

[Drop - Instrumental]

[Outro - Instrumental]
'''),
}


def make(only):
    import gc, shutil, torch
    from acestep import gpu_config
    gpu_config.cuda_supports_bfloat16 = lambda *a, **k: True   # T4 用 float16 会溢出出 NaN，改用 bfloat16
    from acestep.handler import AceStepHandler
    from acestep.llm_inference import LLMHandler
    from acestep.inference import GenerationParams, GenerationConfig, generate_music
    from acestep.model_downloader import ensure_main_model

    root = Path('/content/ace')
    print(ensure_main_model(root / 'checkpoints'), flush=True)
    llm, dit = LLMHandler(), AceStepHandler()
    # 先载入歌词模型并直接放进显存，否则 12GB 内存会被撑爆
    print(llm.initialize(checkpoint_dir=str(root / 'checkpoints'), lm_model_path='acestep-5Hz-lm-1.7B',
                         backend='pt', device='cuda', offload_to_cpu=False)[1], flush=True)
    gc.collect()
    print(dit.initialize_service(project_root=str(root), config_path='acestep-v15-turbo',
                                 device='cuda', offload_to_cpu=False)[1], flush=True)
    OUT.mkdir(exist_ok=True)
    for name, s in SONGS.items():
        if only and name not in only:
            continue
        for v, seed in zip('AB', s['seeds']):
            dst = OUT / f'{name}{v}.flac'
            if dst.exists():
                continue
            t = time.time()
            p = GenerationParams(caption=f"{s['style']}, {STRUCT}", lyrics=s['lyrics'], vocal_language=s['lang'], bpm=s['bpm'],
                                 keyscale=s['key'], timesignature='4', duration=SECONDS, inference_steps=8, shift=3.0, thinking=True)
            r = generate_music(dit, llm, p, GenerationConfig(batch_size=1, use_random_seed=False, seeds=[seed], audio_format='flac'),
                               save_dir='/content/tmp')
            if r.success:
                shutil.move(r.audios[0]['path'], dst)
            print(dst.stem, 'OK' if r.success else 'FAIL ' + str(r.error)[:300], f'{time.time() - t:.0f}s', flush=True)
            del r
            gc.collect(); torch.cuda.empty_cache()


def norm(text):
    return re.sub(r'[^\w]', '', re.sub(r'\[.*?\]', '', text)).lower()


def check(only):
    """唱词识别结果和歌词的吻合度（0～1）、人声起止、每 10 秒响度、结尾。"""
    import difflib, numpy as np, soundfile as sf, torch
    from scipy.signal import resample_poly
    from transformers import pipeline
    asr = pipeline('automatic-speech-recognition', 'openai/whisper-large-v3-turbo', torch_dtype=torch.float16, device=0)
    for name, s in SONGS.items():
        if only and name not in only:
            continue
        want = norm(s['lyrics'])
        for v in 'AB':
            f = OUT / f'{name}{v}.flac'
            if not f.exists():
                continue
            x, sr = sf.read(f)
            m = x.mean(1)
            o = asr({'raw': resample_poly(m, 1, 3).astype(np.float32), 'sampling_rate': 16000}, return_timestamps=True,
                    generate_kwargs={'language': s['lang'], 'task': 'transcribe', 'condition_on_prev_tokens': False,
                                     # 前奏和哼唱会让识别卡在同一个字上，重复太多就换温度重来
                                     'temperature': (0.0, 0.2, 0.4, 0.6, 0.8, 1.0), 'compression_ratio_threshold': 1.8,
                                     'logprob_threshold': -1.0, 'no_speech_threshold': 0.6})
            got = norm(o['text'])
            hit = sum(b.size for b in difflib.SequenceMatcher(None, want, got, autojunk=False).get_matching_blocks())
            lev = [round(float(10 * np.log10((m[k:k + sr * 10] ** 2).mean() + 1e-9)), 1) for k in range(0, len(m) - sr * 5, sr * 10)]
            print(f"\n{name}{v} {s['title']} 吻合 {hit / len(want):.2f} 多余 {max(0, len(got) - hit) / len(want):.2f} "
                  f"{len(m) / sr:.0f}s 末1秒 {10 * np.log10((m[-sr:] ** 2).mean() + 1e-9):.0f}dB")
            print('  响度', lev)
            print('  ' + ' / '.join(f"{c['timestamp'][0]:.0f} {c['text'].strip()}" for c in o['chunks']), flush=True)


def pack(only):
    """两版都处理：-16 LUFS、编码后峰值 < 0.97、192k AAC，和其余背景歌一致。"""
    import numpy as np, soundfile as sf
    dst = Path('/content/music'); dst.mkdir(exist_ok=True)

    def lufs(path):
        e = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(path), '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
        return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', e)[-1])

    for src in sorted(OUT.glob('*.flac')):
        if only and src.stem[:-1] not in only:
            continue
        out = dst / f'{src.stem}.m4a'
        x, sr = sf.read(src)
        loud = np.flatnonzero(np.abs(x).max(1) > 1e-3)          # 去掉首尾静音
        x = x[loud[0]:loud[-1] + 1]
        n = int(sr * .01); x[:n] *= np.linspace(0, 1, n)[:, None]
        n = int(sr * 3); x[-n:] *= np.linspace(1, 0, n)[:, None] ** 1.5
        sf.write('/content/t.wav', x, sr, subtype='FLOAT')
        gain = 10 ** ((-16 - lufs('/content/t.wav')) / 20)
        ceil = .94
        while True:
            y = x * gain
            y = np.where(np.abs(y) > ceil * .8, np.sign(y) * (ceil * .8 + ceil * .2 * np.tanh((np.abs(y) - ceil * .8) / (ceil * .2))), y)
            sf.write('/content/t.wav', y, sr, subtype='FLOAT')
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/content/t.wav', '-map_metadata', '-1', '-c:a', 'aac', '-b:a', '192k',
                            '-movflags', '+faststart', str(out)], check=True)
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(out), '-c:a', 'pcm_f32le', '/content/b.wav'], check=True)
            peak = float(np.abs(sf.read('/content/b.wav')[0]).max())
            if peak < .97 or ceil < .6:
                break
            ceil -= .05
        print(json.dumps(dict(name=src.stem, sec=round(len(x) / sr, 1), lufs=lufs(out), peak=round(peak, 3), size=os.path.getsize(out))), flush=True)


if __name__ == '__main__':
    {'make': make, 'check': check, 'pack': pack}[sys.argv[1]](sys.argv[2:])
