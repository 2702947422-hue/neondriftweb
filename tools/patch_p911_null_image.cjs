const fs = require('fs');
const file = 'E:/game/neondriftweb/p911.glb';
const buf = fs.readFileSync(file);
if (buf.toString('ascii', 0, 4) !== 'glTF') throw new Error('not glb');
const version = buf.readUInt32LE(4);
let offset = 12;
let jsonChunk = null;
const binChunks = [];
while (offset < buf.length) {
  const len = buf.readUInt32LE(offset);
  const type = buf.toString('ascii', offset + 4, offset + 8);
  const data = buf.subarray(offset + 8, offset + 8 + len);
  if (type === 'JSON') jsonChunk = JSON.parse(data.toString('utf8'));
  else binChunks.push({ type, data: Buffer.from(data) });
  offset += 8 + len;
}
if (!jsonChunk) throw new Error('no JSON chunk');
const png1x1Black = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
let patched = 0;
for (const img of jsonChunk.images || []) {
  if (typeof img.uri === 'string' && /(?:YELLOW|ORANGE|NULL)_NULL|ORANGE_NULL|YELLOW_NULL|(?:^|\/)NULL_\d+/i.test(img.uri)) {
    delete img.bufferView;
    delete img.mimeType;
    img.uri = png1x1Black;
    img.mimeType = 'image/png';
    patched++;
  }
}
if (!patched) throw new Error('no null placeholder image patched');
const jsonBuf = Buffer.from(JSON.stringify(jsonChunk), 'utf8');
const jsonPad = (4 - (jsonBuf.length % 4)) % 4;
const paddedJson = Buffer.concat([jsonBuf, Buffer.alloc(jsonPad, 0x20)]);
const chunks = [{ type: 'JSON', data: paddedJson }];
for (const c of binChunks) {
  const pad = (4 - (c.data.length % 4)) % 4;
  chunks.push({ type: c.type, data: Buffer.concat([c.data, Buffer.alloc(pad, 0)]) });
}
const total = 12 + chunks.reduce((n, c) => n + 8 + c.data.length, 0);
const out = Buffer.alloc(total);
out.write('glTF', 0, 'ascii');
out.writeUInt32LE(version, 4);
out.writeUInt32LE(total, 8);
let p = 12;
for (const c of chunks) {
  out.writeUInt32LE(c.data.length, p);
  out.write(c.type, p + 4, 'ascii');
  c.data.copy(out, p + 8);
  p += 8 + c.data.length;
}
fs.writeFileSync(file, out);
console.log('patched images', patched, 'bytes', out.length);
