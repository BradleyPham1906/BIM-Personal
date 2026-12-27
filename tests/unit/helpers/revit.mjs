/* A small file laid out as Revit lays its own out (an OLE compound file, [MS-CFB]), with the streams that say what the file is and no building. For V400's
   checks: no real Revit file is kept in this repository. */
const u16 = (s) => Buffer.from(s, 'utf16le');
function zip(text) {   // one stored entry, as ProjectInformation has
  const d = Buffer.from(text), n = Buffer.from('project.xml'), h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt32LE(d.length, 18); h.writeUInt32LE(d.length, 22); h.writeUInt16LE(n.length, 26);
  return Buffer.concat([h, n, d]);
}
export function revit({ release = 2024, project = null, links = 0, png = null } = {}) {
  const x = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'), S = [['BasicFileInfo', u16('Worksharing: Not enabled\r\nUsername: \r\nFormat: ' + release + '\r\nBuild: 20230101_0000(x64)\r\n')]];
  if (project) S.push(['ProjectInformation', zip('<entry><title>P</title><A:group><A:title>Other</A:title>' + Object.entries(project).map(([k, v]) => `<${k.replace(/ /g, '_')} displayName="${k}">${x(v)}</${k.replace(/ /g, '_')}>`).join('') + '</A:group></entry>')]);
  if (links) S.push(['TransmissionData', u16('<?xml version="1.0"?>' + '<ExternalFileReference><ExternalFileReferenceType>Revit Link</ExternalFileReferenceType><LastSavedPath>B.rvt</LastSavedPath></ExternalFileReference>'.repeat(links))]);
  if (png) S.push(['RevitPreview4.0', Buffer.concat([Buffer.alloc(40), png])]);
  const SS = 512, END = 0xfffffffe, sect = [], fat = [0xfffffffd], put = (b) => { const n = Math.ceil(b.length / SS), at = 1 + sect.length; for (let i = 0; i < n; i++) { const s = Buffer.alloc(SS); b.copy(s, 0, i * SS, Math.min(b.length, (i + 1) * SS)); sect.push(s); fat.push(i === n - 1 ? END : at + i + 1); } return at; };
  const ent = (name, type, start, size, right, child) => { const e = Buffer.alloc(128), n = u16(name); n.copy(e); e.writeUInt16LE(n.length + 2, 64); e[66] = type; e[67] = 1; e.writeUInt32LE(0xffffffff, 68); e.writeUInt32LE(right, 72); e.writeUInt32LE(child, 76); e.writeUInt32LE(start, 116); e.writeUInt32LE(size, 120); return e; };
  // every stream is made longer than 4,096 bytes, so that none is a small one
  const at = S.map(([n, b]) => { const p = Buffer.concat([b, Buffer.alloc(Math.max(0, 4096 - b.length))]); return [n, put(p), p.length]; });
  const dir = put(Buffer.concat([ent('Root Entry', 5, END, 0, 0xffffffff, 1), ...at.map(([n, s, z], i) => ent(n, 2, s, z, i + 2 <= at.length ? i + 2 : 0xffffffff, 0xffffffff))]));
  const h = Buffer.alloc(SS, 0xff), F = Buffer.alloc(SS, 0xff); fat.forEach((v, i) => F.writeUInt32LE(v, i * 4));
  h.fill(0, 0, 76); Buffer.from('d0cf11e0a1b11ae1', 'hex').copy(h); h.writeUInt16LE(0x3e, 24); h.writeUInt16LE(3, 26); h.writeUInt16LE(0xfffe, 28); h.writeUInt16LE(9, 30); h.writeUInt16LE(6, 32);
  h.writeUInt32LE(1, 44); h.writeUInt32LE(dir, 48); h.writeUInt32LE(4096, 56); h.writeUInt32LE(END, 60); h.writeUInt32LE(0, 64); h.writeUInt32LE(END, 68); h.writeUInt32LE(0, 72); h.writeUInt32LE(0, 76);
  if (fat.length > 128) throw new Error('too long for one table');
  return new Uint8Array(Buffer.concat([h, F, ...sect]));
}
