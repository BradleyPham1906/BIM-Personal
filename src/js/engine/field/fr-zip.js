import { bimCrc32 } from '../io/export-set.js';

  /* ================= __acad3dV363: a zip read (a BCF file from a teammate) =================
     The host writes zips (export-set.js bimZipStore) but read none. This reads the central directory (APPNOTE 6.3.10,
     4.3.12 and 4.3.16), takes stored entries as they are and inflates deflated ones with the browser's own
     DecompressionStream('deflate-raw') (Safari 16.4, Chromium 103, Node 18), checks each entry's CRC-32, and refuses
     what a report never holds: ZIP64, encryption, more than 5000 entries, an entry over 64 MB or 256 MB in all. An
     entry that inflates past its stated size is stopped there. Names with a drive, a leading slash or a step above the
     root are skipped. */
  var FR_ZIP_MAX={entries:5000,entry:64*1024*1024,total:256*1024*1024};
  function frZipU16(u,o){return u[o]|(u[o+1]<<8);}
  function frZipU32(u,o){return (u[o]|(u[o+1]<<8)|(u[o+2]<<16))+u[o+3]*16777216;}
  /* the entries a zip lists: [{name, method, csize, usize, crc, data offset}], or an Error */
  function frZipList(u){
    var e=-1,i,n,cd,off,out=[],nl,xl,cl,flags,name,lo,total=0,dec=typeof TextDecoder!=='undefined'?new TextDecoder('utf-8'):null;
    if(!(u instanceof Uint8Array)||u.length<22)return new Error('it is not a zip file');
    for(i=u.length-22;i>=Math.max(0,u.length-22-65535);i--)if(u[i]===0x50&&u[i+1]===0x4b&&u[i+2]===5&&u[i+3]===6){e=i;break;}
    if(e<0)return new Error('it is not a zip file (no end of central directory)');
    n=frZipU16(u,e+10);cd=frZipU32(u,e+16);
    if(n===0xFFFF||cd===0xFFFFFFFF)return new Error('it is a ZIP64 file, larger than a report');
    if(n>FR_ZIP_MAX.entries)return new Error('it lists '+n+' files; a report holds at most '+FR_ZIP_MAX.entries);
    off=cd;
    for(i=0;i<n;i++){
      if(off+46>u.length||frZipU32(u,off)!==0x02014b50)return new Error('its file list is damaged');
      flags=frZipU16(u,off+8);nl=frZipU16(u,off+28);xl=frZipU16(u,off+30);cl=frZipU16(u,off+32);
      name=dec?dec.decode(u.subarray(off+46,off+46+nl)):String.fromCharCode.apply(null,[].slice.call(u.subarray(off+46,off+46+nl)));
      lo=frZipU32(u,off+42);
      out.push({name:name.replace(/\\/g,'/'),method:frZipU16(u,off+10),crc:frZipU32(u,off+16),csize:frZipU32(u,off+20),usize:frZipU32(u,off+24),
        enc:(flags&1)===1,lo:lo});
      off+=46+nl+xl+cl;
    }
    for(i=0;i<out.length;i++){
      lo=out[i].lo;
      if(lo+30>u.length||frZipU32(u,lo)!==0x04034b50){out[i].bad='its header is missing';continue;}
      out[i].at=lo+30+frZipU16(u,lo+26)+frZipU16(u,lo+28);
      if(out[i].at+out[i].csize>u.length)out[i].bad='it runs past the end of the file';
      total+=out[i].usize;
    }
    if(total>FR_ZIP_MAX.total)return new Error('it unpacks to more than 256 MB');
    return out;
  }
  function frZipSafe(name){return name.length>0&&name.length<=512&&!/^(\/|[A-Za-z]:)/.test(name)&&name.split('/').indexOf('..')<0&&!/\/$/.test(name);}
  function frInflate(data,limit){
    if(typeof DecompressionStream==='undefined')return Promise.reject(new Error('this browser cannot unpack compressed zips (Safari 16.4 or later is needed)'));
    var rd=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(),parts=[],n=0;
    function pump(){
      return rd.read().then(function(r){
        if(r.done)return;
        n+=r.value.length;
        if(n>limit){try{rd.cancel();}catch(eC){}throw new Error('a file unpacks past its stated size');}
        parts.push(r.value);
        return pump();
      });
    }
    return pump().then(function(){var o=new Uint8Array(n),k=0;parts.forEach(function(p){o.set(p,k);k+=p.length;});return o;});
  }
  /* the entries wanted (want(name) true), read: Promise of {entries: {name: Uint8Array}, skipped: [why]} */
  function frUnzip(u,want){
    var L=frZipList(u),out={},skipped=[],chain=Promise.resolve();
    if(L instanceof Error)return Promise.reject(L);
    L.forEach(function(z){
      if(!frZipSafe(z.name)){if(!/\/$/.test(z.name))skipped.push(z.name+': its name is not a plain path');return;}
      if(want&&!want(z.name))return;
      if(z.bad){skipped.push(z.name+': '+z.bad);return;}
      if(z.enc){skipped.push(z.name+': it is encrypted');return;}
      if(z.usize>FR_ZIP_MAX.entry){skipped.push(z.name+': it is over 64 MB');return;}
      if(z.method!==0&&z.method!==8){skipped.push(z.name+': its compression is not read (method '+z.method+')');return;}
      chain=chain.then(function(){
        var raw=u.subarray(z.at,z.at+z.csize);
        return (z.method===0?Promise.resolve(raw.slice()):frInflate(raw,z.usize)).then(function(b){
          if(b.length!==z.usize||bimCrc32(b)!==z.crc){skipped.push(z.name+': it is damaged (its check sum differs)');return;}
          out[z.name]=b;
        },function(e){skipped.push(z.name+': '+(e&&e.message?e.message:e));});
      });
    });
    return chain.then(function(){return {entries:out,skipped:skipped};});
  }
export { FR_ZIP_MAX, frUnzip };
