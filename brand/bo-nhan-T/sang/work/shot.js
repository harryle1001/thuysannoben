// node work/shot.js in.(svg|html) out.png W H
const {chromium}=require('playwright');const path=require('path');const {pathToFileURL}=require('url');
(async()=>{const [i,o,w,h]=process.argv.slice(2);const b=await chromium.launch();const p=await b.newPage({viewport:{width:+w,height:+h}});await p.goto(pathToFileURL(path.resolve(i)).href);await p.screenshot({path:o});await b.close()})();
