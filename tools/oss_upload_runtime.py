#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
把《霓虹漂移》当前运行时模型、角色外观贴图和车身字样图上传到阿里云 OSS。

只扫描 public/ 根目录的 .glb/.GLB 以及 boy_*.jpg、girl_*.jpg、p911_mark_*.jpg，
不会上传 models/ 下几 GB 的 FBX、高模和中间处理文件。

内容没变的文件自动跳过。传完后逐个核对玩家实际访问的 CDN 网址：
网址版本号取自文件内容（与 tools/build.mjs 一致），所以换文件不需要改代码，也不需要刷新 CDN。
请先上传、再部署页面。

用法：
  OSS_AK=xxx OSS_SK=xxx python3 tools/oss_upload_runtime.py
  OSS_AK=xxx OSS_SK=xxx OSS_CORS=1 python3 tools/oss_upload_runtime.py

可选环境变量：
  OSS_ENDPOINT   默认 oss-cn-shenzhen.aliyuncs.com
  OSS_BUCKET     默认 dirtrally
  OSS_PREFIX     默认 neon/
  OSS_DIR        默认工程 public 目录
  OSS_CDN        默认 https://dirtrally.wuxianhuanjing.com/（与前端 MEDIA_BASE 同一域名）
  OSS_DRY_RUN=1  只列出哪些文件需要上传，不实际上传（不需要密钥）
"""
import base64
import hashlib
import hmac
import http.client
import json
import mimetypes
import os
import sys
import time
import urllib.error
import urllib.request
from email.utils import formatdate
from pathlib import Path

ENDPOINT = os.environ.get('OSS_ENDPOINT', 'oss-cn-shenzhen.aliyuncs.com')
BUCKET = os.environ.get('OSS_BUCKET', 'dirtrally')
PREFIX = os.environ.get('OSS_PREFIX', 'neon/').strip('/') + '/'
DEFAULT_DIR = Path(__file__).resolve().parents[1] / 'public'
SRC_DIR = Path(os.environ.get('OSS_DIR', str(DEFAULT_DIR)))
AK = os.environ.get('OSS_AK', '').strip()
SK = os.environ.get('OSS_SK', '').strip()
DRY_RUN = os.environ.get('OSS_DRY_RUN') == '1'
SET_CORS = os.environ.get('OSS_CORS') == '1'
HOST = f'{BUCKET}.{ENDPOINT}'

CDN = os.environ.get('OSS_CDN', 'https://dirtrally.wuxianhuanjing.com').rstrip('/')
# 只放在 OSS、不进仓库的文件及其内容登记，构建时也读这一份
REMOTE_LIST = Path(__file__).resolve().parents[1] / 'src' / 'media-remote.json'


def content_type(path: Path) -> str:
    if path.suffix.lower() == '.glb':
        return 'model/gltf-binary'
    if path.suffix.lower() in ('.jpg', '.jpeg'):
        return 'image/jpeg'
    if path.suffix.lower() == '.png':
        return 'image/png'
    guessed, _ = mimetypes.guess_type(path.name)
    return guessed or 'application/octet-stream'


def sign(method: str, ctype: str, date: str, resource: str) -> str:
    # OSS V1 签名：VERB\nContent-MD5\nContent-Type\nDate\nCanonicalizedOSSHeadersCanonicalizedResource
    string_to_sign = '\n'.join([method, '', ctype, date, resource])
    digest = hmac.new(SK.encode('utf-8'), string_to_sign.encode('utf-8'), hashlib.sha1).digest()
    return 'OSS ' + AK + ':' + base64.b64encode(digest).decode('utf-8')


def oss_request(method: str, key: str, body_path: Path | None = None,
                xml_body: bytes | None = None, ctype: str = 'application/octet-stream',
                subresource: str = ''):
    resource = f'/{BUCKET}/{key}'
    path = '/' + key + subresource
    date = formatdate(timeval=None, localtime=False, usegmt=True)
    headers = {
        'Date': date,
        'Host': HOST,
        'Content-Type': ctype,
        'Authorization': sign(method, ctype, date, resource + subresource),
        'Cache-Control': 'public, max-age=604800',
    }

    conn = http.client.HTTPSConnection(HOST, timeout=300)
    try:
        if xml_body is not None:
            headers['Content-Length'] = str(len(xml_body))
            conn.request(method, path, body=xml_body, headers=headers)
        elif body_path is not None:
            size = body_path.stat().st_size
            headers['Content-Length'] = str(size)
            conn.putrequest(method, path)
            for k, v in headers.items():
                conn.putheader(k, v)
            conn.endheaders()
            sent = 0
            t0 = time.time()
            with body_path.open('rb') as f:
                while True:
                    chunk = f.read(1024 * 1024)
                    if not chunk:
                        break
                    conn.send(chunk)
                    sent += len(chunk)
                    if size >= 20 * 1024 * 1024 and sent % (10 * 1024 * 1024) < 1024 * 1024:
                        print(f'\r    {sent / 1048576:.1f}/{size / 1048576:.1f} MB', end='', flush=True)
            if size >= 20 * 1024 * 1024:
                print('\r' + ' ' * 40 + '\r', end='')
            elapsed = max(time.time() - t0, 0.001)
            print(f'    传输 {size / 1048576:.1f} MB，{elapsed:.1f}s，{size / 1048576 / elapsed:.1f} MB/s')
        else:
            conn.request(method, path, headers=headers)

        resp = conn.getresponse()
        data = resp.read()
        return resp.status, dict(resp.getheaders()), data
    finally:
        conn.close()


def md5_file(path: Path) -> str:
    h = hashlib.md5()
    with path.open('rb') as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b''):
            h.update(chunk)
    return h.hexdigest().upper()


def upload_asset(path: Path) -> bool:
    key = PREFIX + path.name
    ctype = content_type(path)
    local_md5 = md5_file(path)
    print(f'上传 {path.name}  ({path.stat().st_size / 1048576:.2f} MB, {ctype})')
    status, headers, body = oss_request('PUT', key, body_path=path, ctype=ctype)
    etag = (headers.get('ETag') or headers.get('Etag') or '').strip('"').upper()
    if status not in (200, 201):
        print(f'  失败 HTTP {status}: {body[:500].decode("utf-8", "replace")}')
        return False
    if etag and etag != local_md5:
        print(f'  警告：ETag {etag} 与本地 MD5 {local_md5} 不一致（分片上传时可能正常）')
    print(f'  完成 https://{HOST}/{key}')
    return True


def head_md5(url: str) -> str:
    """线上文件的 MD5（对象存储的 ETag）；文件不存在返回空串，网络不通则抛异常。"""
    try:
        with urllib.request.urlopen(urllib.request.Request(url, method='HEAD'), timeout=20) as r:
            return (r.headers.get('ETag') or '').strip('"').upper()
    except urllib.error.HTTPError as e:
        if e.code in (403, 404):
            return ''
        raise


def origin_md5(name: str) -> str:
    return head_md5(f'https://{HOST}/{PREFIX}{name}')


def needs_upload(path: Path) -> bool:
    try:
        return origin_md5(path.name) != md5_file(path)
    except Exception as e:
        print(f'  查不到 {path.name} 的线上状态（{e}），按需要上传处理')
        return True


def verify_online(expected: dict) -> bool:
    """核对源站和 CDN。必须源站已是新文件才访问 CDN 的新网址，否则这次访问会让 CDN 把旧文件缓存进去。"""
    ok = True
    for name, md5 in expected.items():
        try:
            if origin_md5(name) != md5:
                state = '源站内容不对，请重新上传'
            elif head_md5(f'{CDN}/{PREFIX}{name}?v={md5[:10].lower()}') != md5:
                state = 'CDN 在这个网址下缓存了旧文件，请在控制台刷新它（刷新前页面会自动绕开）'
            else:
                print(f'  正常 {name}')
                continue
        except Exception as e:
            state = f'没能核对: {e}'
        print(f'  异常 {name}: {state}')
        ok = False
    return ok


def set_cors() -> bool:
    cors = (
        '<CORSConfiguration><CORSRule>'
        '<AllowedOrigin>*</AllowedOrigin>'
        '<AllowedMethod>GET</AllowedMethod><AllowedMethod>HEAD</AllowedMethod>'
        '<AllowedHeader>*</AllowedHeader>'
        '<ExposeHeader>Content-Length</ExposeHeader>'
        '<ExposeHeader>ETag</ExposeHeader>'
        '<MaxAgeSeconds>604800</MaxAgeSeconds>'
        '</CORSRule></CORSConfiguration>'
    ).encode('utf-8')
    status, _, body = oss_request('PUT', PREFIX, xml_body=cors,
                                  ctype='application/xml', subresource='?cors')
    print(f'CORS 配置 HTTP {status}' + ('' if status == 200 else f': {body[:300].decode("utf-8", "replace")}'))
    return status == 200


def collect_assets():
    if not SRC_DIR.is_dir():
        raise SystemExit(f'发布目录不存在: {SRC_DIR}')
    files = set()
    for pattern in ('*.glb', '*.GLB'):
        files.update(SRC_DIR.glob(pattern))
    for pattern in ('boy_*.jpg', 'girl_*.jpg', 'p911_mark_*.jpg'):
        files.update(SRC_DIR.glob(pattern))
    return sorted(files, key=lambda p: p.name.lower())


def main() -> int:
    assets = collect_assets()
    print(f'OSS: {BUCKET}.{ENDPOINT}/{PREFIX}')
    print(f'源目录: {SRC_DIR}')
    todo = [p for p in assets if needs_upload(p)]
    total = sum(p.stat().st_size for p in todo)
    print(f'共 {len(assets)} 个文件，需要上传 {len(todo)} 个（{total / 1048576:.1f} MB）')
    for p in todo:
        print(f'  - {p.name}')

    if DRY_RUN:
        print('DRY_RUN=1，未上传。')
        return 0
    if (todo or SET_CORS) and (not AK or not SK):
        print('缺少 OSS_AK / OSS_SK 环境变量。')
        return 2

    ok = True
    for path in todo:
        try:
            ok = upload_asset(path) and ok
        except Exception as e:
            print(f'  异常: {type(e).__name__}: {e}')
            ok = False

    if SET_CORS:
        ok = set_cors() and ok

    print('核对线上文件：')
    expected = {k: v['md5'].upper() for k, v in json.loads(REMOTE_LIST.read_text('utf-8')).items()}
    expected.update({p.name: md5_file(p) for p in assets})
    ok = verify_online(expected) and ok

    print('全部成功，可以部署页面了。' if ok else '存在异常文件，请检查上方日志。')
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())
