// In bảng màu từng mẫu (JSON) cho do-mau.py: chủ đạo = kem + chữ tối, phụ = 3 sắc mặt trước, nhấn = vàng + màu rule
const fs=require('fs');const src=fs.readFileSync(__dirname+'/../build.js','utf8');
const g=src.slice(src.indexOf('const GHIBLI'),src.indexOf('const SET'));
const re=/(s\d): \{[^]*?slug: '([^']+)'[^]*?gb\('(#\w+)', '(#\w+)', '(#\w+)'\)[^]*?gold: '(#\w+)'[^]*?side: '(#\w+)', head: '(#\w+)', text: '(#\w+)', rule: '(#\w+)'/g;let m;
while((m=re.exec(g))){const[,k,slug,a,b,c,gold,side,head,text,rule]=m;console.log(`${k}-${slug}.png|`+JSON.stringify({'chu dao':[side,text],'phu':[a,b,c],'nhan':[gold,rule]}))}
