#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
把《霓虹漂移》当前运行时模型和角色外观贴图上传到阿里云 OSS。

只扫描 public/ 根目录的 .glb/.GLB 以及 boy_*.jpg、girl_*.jpg，
不会上传 models/ 下几 GB 的 FBX、高模和中间处理文件。

用法：
  OSS_AK=xxx OSS_SK=xxx python3 tools/oss_upload_runtime.py
  OSS_AK=xxx OSS_SK=xxx OSS_CORS=1 python3 tools/oss_upload_runtime.py

可选环境变量：
  OSS_ENDPOINT   默认 oss-cn-shenzhen.aliyuncs.com
  OSS_BUCKET     默认 dirtrally
  OSS_PREFIX     默认 neon/
  OSS_DIR        默认工程 public 目录
  OSS_DRY_RUN=1  只列出待传文件，不实际上传
"""
import base64
import hashlib
import hmac
import http.client
import mimetypes
import os
import sys
import time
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

# 这些文件曾由旧流程上传；本地 public 可能为了控制托管包体积而删除，但线上仍从 OSS 读取。
KNOWN_REMOTE = ['evo_hd.glb']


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


def check_known_remote() -> None:
    import urllib.request
    for name in KNOWN_REMOTE:
        url = f'https://{HOST}/{PREFIX}{name}'
        req = urllib.request.Request(url, method='HEAD')
        try:
            with urllib.request.urlopen(req, timeout=20) as r:
                print(f'远端已存在 {name}: HTTP {r.status}, {r.headers.get("Content-Length")} bytes')
        except Exception as e:
            print(f'远端检查失败 {name}: {e}')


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
    for pattern in ('boy_*.jpg', 'girl_*.jpg'):
        files.update(SRC_DIR.glob(pattern))
    return sorted(files, key=lambda p: p.name.lower())


def main() -> int:
    assets = collect_assets()
    total = sum(p.stat().st_size for p in assets)
    print(f'OSS: {BUCKET}.{ENDPOINT}/{PREFIX}')
    print(f'源目录: {SRC_DIR}')
    print(f'待处理 {len(assets)} 个文件，共 {total / 1048576:.1f} MB')
    for p in assets:
        print(f'  - {p.name}')

    check_known_remote()

    if DRY_RUN:
        print('DRY_RUN=1，未上传。')
        return 0
    if not AK or not SK:
        print('缺少 OSS_AK / OSS_SK 环境变量。')
        return 2

    ok = True
    for path in assets:
        try:
            ok = upload_asset(path) and ok
        except Exception as e:
            print(f'  异常: {type(e).__name__}: {e}')
            ok = False

    if SET_CORS:
        ok = set_cors() and ok

    print('全部成功。' if ok else '存在失败文件，请检查上方日志。')
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())
