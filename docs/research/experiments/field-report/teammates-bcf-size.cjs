/* V363 research, teammates.md: the size of a BCF 2.1 zip of 20 field-report topics (data, never a suite).
   Each topic: markup.bcf (header, topic, two comments, viewpoint list), viewpoint.bcfv (perspective camera, one selected
   component), and snapshot(s) from teammates-browser.cjs. Variants:
     A  one model-view PNG per topic
     B  one model-view JPEG per topic
     C  a model-view PNG and a site photo (JPEG, 1024x768, noisy) per topic, as two viewpoints
   The zip is written with Node's zlib (deflate, or stored for images), a CRC-32 of our own; no dependency.
   Run: node teammates-bcf-size.cjs <shots_dir> [out_dir] */
'use strict';
var fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
var SHOTS = process.argv[2], OUT = process.argv[3] || SHOTS;
if (!SHOTS) { console.error('usage: node teammates-bcf-size.cjs <shots_dir> [out_dir]'); process.exit(2); }

var CRC = (function () { var t = [], c, n, k; for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { var c = 0xffffffff, i; for (i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function zip(files) {
  var parts = [], central = [], off = 0;
  files.forEach(function (f) {
    var name = Buffer.from(f.name), data = f.data, crc = crc32(data);
    var isImg = /\.(png|jpe?g)$/i.test(f.name), body = isImg ? data : zlib.deflateRawSync(data, { level: 9 }), method = isImg ? 0 : 8;
    var h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(method, 8);
    h.writeUInt32LE(crc, 14); h.writeUInt32LE(body.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(name.length, 26);
    var c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(method, 10);
    c.writeUInt32LE(crc, 16); c.writeUInt32LE(body.length, 20); c.writeUInt32LE(data.length, 24); c.writeUInt16LE(name.length, 28); c.writeUInt32LE(off, 42);
    parts.push(h, name, body); central.push(c, name); off += 30 + name.length + body.length;
  });
  var cd = Buffer.concat(central), e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 8); e.writeUInt16LE(files.length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16);
  return Buffer.concat(parts.concat([cd, e]));
}
function guid() { return crypto.randomUUID(); }
function markup(g, i, vps) {
  var vp = vps.map(function (v) { return '  <Viewpoints Guid="' + v.g + '"><Viewpoint>' + v.f + '</Viewpoint><Snapshot>' + v.s + '</Snapshot></Viewpoints>'; }).join('\n');
  return '<?xml version="1.0" encoding="UTF-8"?>\n<Markup>\n <Header><File IfcProject="0YvctVUKr0kugbFTf53O9L" isExternal="true"><Filename>bridge.ifc</Filename><Date>2026-12-14T09:00:00Z</Date></File></Header>\n' +
    ' <Topic Guid="' + g + '" TopicType="Issue" TopicStatus="Open"><Title>Field item ' + (i + 1) + ': spalling at pier cap, north face</Title><Priority>Normal</Priority><Index>' + (i + 1) + '</Index>' +
    '<CreationDate>2026-12-14T09:' + (10 + i) + ':00Z</CreationDate><CreationAuthor>inspector@example.org</CreationAuthor><AssignedTo>engineer@example.org</AssignedTo>' +
    '<Description>Spalled area about 300 x 200 mm, exposed reinforcement, rust staining below. Measured with tape. Weather dry, 6 C.</Description></Topic>\n' +
    ' <Comment Guid="' + guid() + '"><Date>2026-12-14T09:20:00Z</Date><Author>inspector@example.org</Author><Comment>Photo taken from the access platform. Pin placed on the pier cap element.</Comment><Viewpoint Guid="' + vps[0].g + '"/></Comment>\n' +
    ' <Comment Guid="' + guid() + '"><Date>2026-12-14T11:05:00Z</Date><Author>engineer@example.org</Author><Comment>Noted. Please measure cover depth at two points next visit.</Comment></Comment>\n' + vp + '\n</Markup>\n';
}
function viewpoint(g) {
  return '<?xml version="1.0" encoding="UTF-8"?>\n<VisualizationInfo Guid="' + g + '">\n <Components><Selection><Component IfcGuid="2O2Fr$t4X7Zf8NOew3FLOH"/></Selection><Visibility DefaultVisibility="true"/></Components>\n' +
    ' <PerspectiveCamera><CameraViewPoint><X>12.5</X><Y>-30.25</Y><Z>8.75</Z></CameraViewPoint><CameraDirection><X>-0.3</X><Y>0.9</Y><Z>-0.3</Z></CameraDirection>' +
    '<CameraUpVector><X>0</X><Y>0</Y><Z>1</Z></CameraUpVector><FieldOfView>60</FieldOfView></PerspectiveCamera>\n</VisualizationInfo>\n';
}
function build(variant) {
  var files = [{ name: 'bcf.version', data: Buffer.from('<?xml version="1.0" encoding="UTF-8"?>\n<Version VersionId="2.1"><DetailedVersion>2.1</DetailedVersion></Version>\n') }];
  var png = fs.readFileSync(path.join(SHOTS, 'model.png')), jpg = fs.readFileSync(path.join(SHOTS, 'model.jpg')), photo = fs.readFileSync(path.join(SHOTS, 'photo.jpg'));
  for (var i = 0; i < 20; i++) {
    var g = guid(), vps = [{ g: guid(), f: 'viewpoint.bcfv', s: variant === 'B' ? 'snapshot.jpg' : 'snapshot.png' }];
    if (variant === 'C') vps.push({ g: guid(), f: 'photo.bcfv', s: 'photo.jpg' });
    files.push({ name: g + '/markup.bcf', data: Buffer.from(markup(g, i, vps)) });
    files.push({ name: g + '/viewpoint.bcfv', data: Buffer.from(viewpoint(vps[0].g)) });
    files.push({ name: g + '/' + vps[0].s, data: variant === 'B' ? jpg : png });
    if (variant === 'C') { files.push({ name: g + '/photo.bcfv', data: Buffer.from(viewpoint(vps[1].g)) }); files.push({ name: g + '/photo.jpg', data: photo }); }
  }
  return zip(files);
}
['A', 'B', 'C'].forEach(function (v) {
  var z = build(v), f = path.join(OUT, 'field-20-topics-' + v + '.bcfzip');
  fs.writeFileSync(f, z);
  console.log('variant', v, 'bytes', z.length, '(' + (z.length / 1048576).toFixed(2) + ' MiB)');
});
var x = Buffer.from(markup('g', 0, [{ g: 'v', f: 'viewpoint.bcfv', s: 'snapshot.png' }]));
console.log('one markup.bcf', x.length, 'bytes; deflated', zlib.deflateRawSync(x, { level: 9 }).length, '; one viewpoint.bcfv', Buffer.byteLength(viewpoint('v')));
