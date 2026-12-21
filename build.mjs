import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const assets={};
for(const name of ['index.html','noisli.html','scorecard.html','analytics.html','icon-192.svg','manifest.json','sw.js','sync.js','calendar.js','playback.js']) {
    const type={html:'text/html',svg:'image/svg+xml',json:'application/json',js:'application/javascript'}[name.split('.').pop()];
    const body=readFileSync(name,'utf8').replace('</head>','<meta name="ambience-sync" content="private"></head>')
        .replace("'white-noise-60min.m4a'","'https://raw.githubusercontent.com/deankennymusic25/ambience/f1b11ff18161cfe1d1ac26982b3b385e4df9c16e/white-noise-60min.m4a'");
    assets[name]=[type+'; charset=utf-8',body];
}
mkdirSync('worker',{recursive:true});
writeFileSync('worker/index.js','const assets='+JSON.stringify(assets)+';\n'+readFileSync('worker.mjs','utf8'));
