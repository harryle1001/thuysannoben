const {chromium}=require('playwright');const {pathToFileURL}=require('url');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto(pathToFileURL(path.resolve(process.argv[2])).href);await p.evaluate(()=>document.fonts.ready);await p.evaluate(()=>window.__doFit());
console.log(await p.evaluate(()=>{const li=document.querySelector('ol li');const cs=getComputedStyle(li,'::before');return {w:cs.width,h:cs.height,fs:cs.fontSize,pt:cs.paddingTop,bs:cs.boxSizing,disp:cs.display,lifs:getComputedStyle(li).fontSize}}));await b.close()})();
