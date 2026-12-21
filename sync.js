function escapeText(value) {
    const span = document.createElement('span');
    span.textContent = value;
    return span.innerHTML;
}
function mergeState(a,b) {
    const result = {};
    for (const [group,stamp] of Object.entries({entries:'createdAt',reviews:'savedAt',presets:'updatedAt'})) {
        const records = result[group] = {...a[group]};
        for (const [id,row] of Object.entries(b[group] || {})) {
            if (!Object.hasOwn(records,id) || row[stamp] > records[id][stamp]) records[id] = row;
        }
    }
    return result;
}
const readLocal = (key, fallback) => JSON.parse(localStorage.getItem(key) || fallback);
function snapshot() {
    const data = readLocal('ambienceScorecard','{}');
    const presets = readLocal('ambiencePresetVersions','{}');
    for (const p of readLocal('calmUserPresets','[]')) {
        if (!p.sounds.some(s=>s.id.startsWith('custom-')) && !presets[p.id]) {
            presets[p.id] = {value:p,updatedAt:new Date(Number(p.id.slice(5)) || 0).toISOString()};
        }
    }
    return {entries:data.entries || {},reviews:data.reviews || {},presets};
}
function syncPresets(previous,next) {
    const versions = snapshot().presets;
    for (const p of previous) {
        if (versions[p.id] && !next.some(n=>n.id===p.id)) {
            versions[p.id] = {value:null,updatedAt:new Date().toISOString()};
        }
    }
    localStorage.setItem('ambiencePresetVersions',JSON.stringify(versions));
    queueMicrotask(requestSync);
}
let editing=false;
document.addEventListener('input',()=>{ if(typeof updateUI==='function') editing=true; });
function applyState(state) {
    const {entries,reviews,presets}=state;
    const custom=readLocal('calmUserPresets','[]').filter(p=>p.sounds.some(s=>s.id.startsWith('custom-')));
    localStorage.setItem('ambienceScorecard',JSON.stringify({entries,reviews}));
    localStorage.setItem('ambiencePresetVersions',JSON.stringify(presets));
    localStorage.setItem('calmUserPresets',JSON.stringify(custom.concat(Object.values(presets).map(p=>p.value).filter(Boolean))));
    if (typeof updateUI==='function' && !editing) updateUI();
    if (typeof updateAll==='function') updateAll();
    if (typeof renderPresets==='function') renderPresets();
}
const statusLine=document.getElementById('syncState');
const hosted=document.querySelector('meta[name="ambience-sync"]');
let running=false, again=false;
async function requestSync() {
    if (!hosted) {statusLine.textContent='Saved on this device';return;}
    if (running) {again=true;return;}
    running=true;
    statusLine.textContent='Syncing…';
    try {
        for(let retry=0;retry<4;retry++) {
            const response=await fetch('./api/state',{cache:'no-store',redirect:'error'});
            if(!response.ok) throw Error();
            const {state,version}=await response.json();
            const local=snapshot();
            const merged=mergeState(state,local);
            if(JSON.stringify(local)!==JSON.stringify(merged)) applyState(merged);
            if(JSON.stringify(state)!==JSON.stringify(merged)) {
                const saved=await fetch('./api/state',{method:'PUT',redirect:'error',
                    headers:{'Content-Type':'application/json'},body:JSON.stringify({version,state:merged})});
                if(saved.status===409) continue;
                if(!saved.ok) throw Error();
            }
            statusLine.textContent='Synced across devices';
            return;
        }
        throw Error();
    } catch { statusLine.textContent='Sync pending · Tap to retry'; }
    finally { running=false; if(again){again=false;requestSync();} }
}
statusLine.onclick=requestSync;
window.addEventListener('online',requestSync);
window.addEventListener('pageshow',requestSync);
document.addEventListener('visibilitychange',()=>{if(!document.hidden) requestSync();});
if(hosted) setInterval(()=>{if(!document.hidden) requestSync();},30000);
