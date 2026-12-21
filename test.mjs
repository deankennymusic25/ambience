import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(p,'utf8');
for(const file of ['index.html','scorecard.html','analytics.html']) {
    const html=read(file);
    assert.ok(!html.includes('href="noisli.html"'));
    for(const [,js] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(js);
}
for (const tz of ['Europe/Madrid','America/Los_Angeles','Asia/Tokyo','Pacific/Auckland']) {
    process.env.TZ=tz;
    const c=vm.createContext({});
    vm.runInContext(read('calendar.js'),c);
    const now=new Date(2026,2,30,0,1);
    assert.equal(c.dayKey(now),'2026-03-30');
    const data={};
    for(let i=0;i<8;i++) {
        const date=c.dayKey(now,-i);
        data[date]={date,status:i===2?'amber':'green'};
    }
    assert.equal(c.recent(data,7,now).length,7);
    assert.equal(c.streaks(data,now).greenStreak,2);
    assert.equal(c.streaks(data,now).checkinStreak,8);
    delete data['2026-03-30'];
    assert.equal(c.streaks(data,now).checkinStreak,7);
    delete data['2026-03-28'];
    assert.equal(c.streaks(data,now).checkinStreak,1);
}
const html=read('index.html');
const master={value:32},node={classList:{add(){},remove(){}}};
let now=1000, stopped=0;
const clock=vm.createContext({
    document:{getElementById:id=>id==='masterVolume'?master:node,querySelectorAll:()=>[]},
    Date:{now:()=>now},setInterval:()=>1,clearInterval(){},updateMasterVolume(){},
    stopAllAudio(){stopped++},clearPausedMix(){},updateSession(){},meditationAudio:{}
});
vm.runInContext(html.slice(html.indexOf('let sleepTimerInterval'),html.indexOf('function stopAllAudio')),clock);
clock.startSleepTimer(5);
now+=270000;
clock.tickSleep();
assert.equal(master.value,16);
now+=60000;
clock.tickSleep();
assert.equal(master.value,32);
assert.equal(stopped,1);
console.log('PASS page scripts, navigation, four time zones, streaks and sleep timer after suspension');
