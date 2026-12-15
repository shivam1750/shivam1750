import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=resolve(fileURLToPath(new URL('.',import.meta.url)));
const types={'.html':'text/html; charset=utf-8','.svg':'image/svg+xml','.png':'image/png'};
createServer((req,res)=>{const file=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!file.startsWith(root+sep)){res.writeHead(403).end();return}const stream=createReadStream(file);stream.on('error',()=>res.writeHead(404).end('Not found'));res.setHeader('content-type',types[extname(file)]||'application/octet-stream');stream.pipe(res)}).listen(4174,'127.0.0.1',()=>console.log('Preview: http://localhost:4174/preview.html'));
