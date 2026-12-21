// Render a finite stereo loop once. Native media playback does not need
// JS scheduling or a running AudioContext while the screen is locked.
function renderLoop(type) {
    const rate = 22050, frames = rate * 12.8, size = frames * 4;
    const buffer = new ArrayBuffer(44 + size), view = new DataView(buffer);
    const label = (n, s) => [...s].forEach((c,i) => view.setUint8(n+i,c.charCodeAt(0)));
    const u32 = (n,v) => view.setUint32(n,v,true);
    const u16 = (n,v) => view.setUint16(n,v,true);
    label(0,'RIFF'); u32(4,size+36); label(8,'WAVEfmt '); u32(16,16);
    u16(20,1); u16(22,2); u32(24,rate); u32(28,rate*4);
    u16(32,4); u16(34,16); label(36,'data'); u32(40,size);
    const sin = phase => Math.sin(2*Math.PI*phase);
    for(let i=0;i<frames;i++) {
        const t=i/rate, beat=t%0.4;
        let l,r;
        if(type.startsWith('binaural')) {
            l=sin(200*t)*0.22;
            r=sin((type==='binaural-alpha'?210:204)*t)*0.22;
        } else if(type==='lofi') {
            const step=Math.floor(t/0.4)%4, noise=Math.random()-0.5;
            l=r=noise*0.2*Math.exp(-90*beat) + (step===0 ?
                0.6*sin(55*beat+1-Math.exp(-60*beat))*Math.exp(-14*beat) :
                step===2 ? noise*Math.exp(-22*beat) : 0);
        } else {
            const base=type==='ambient-pad'?220:110;
            l=r=0.11*(sin(base*t)+sin(base*1.5*t)+sin(base*2.002*t))*(0.75+0.25*sin(t/6.4));
        }
        const fade=30000*Math.min(1,i/120,(frames-i-1)/120);
        view.setInt16(44+i*4,l*fade,true);
        view.setInt16(46+i*4,r*fade,true);
    }
    return URL.createObjectURL(new Blob([buffer],{type:'audio/wav'}));
}

let pausedMix=[], pausedGuide=null, restoring=false;
function clearPausedMix() { pausedMix=[]; pausedGuide=null; }
function playbackError(name) {
    document.getElementById('playerMessage').textContent = name+' could not play. Tap to retry.';
}
function updateSession() {
    const active=getCurrentSoundConfig();
    const guide=activeMeditation && !meditationAudio[activeMeditation].audio.paused;
    const playing=Boolean(active.length || guide);
    const button=document.getElementById('mixControl');
    button.hidden=!playing && !pausedMix.length && !pausedGuide;
    button.textContent=playing?'Pause audio':'Resume audio';
    if (!navigator.mediaSession) return;
    navigator.mediaSession.playbackState=playing?'playing':button.hidden?'none':'paused';
    if(playing && window.MediaMetadata) navigator.mediaSession.metadata=new MediaMetadata({
        title:active.map(({id})=>audioElements[id].sound.name).join(' + ') || 'Guided meditation',
        artist:'Ambience'
    });
}
function pauseMix() {
    const active=getCurrentSoundConfig();
    const guide=activeMeditation && !meditationAudio[activeMeditation].audio.paused ? activeMeditation : null;
    if(!active.length && !guide) return;
    stopAllSounds();
    if(guide) pauseMeditation(guide);
    pausedMix=active; pausedGuide=guide;
    updateSession();
}
function resumeMix() {
    tickSleep();
    restoring=true;
    for(const {id} of pausedMix) {
        const card=document.querySelector('[data-sound="'+id+'"]');
        if(card && !card.classList.contains('active')) toggleSound(id,card);
    }
    if(pausedGuide) { activeMeditation=null; toggleMeditation(pausedGuide); }
    restoring=false;
    clearPausedMix();
    updateSession();
}
try { if(navigator.audioSession) navigator.audioSession.type='playback'; } catch {}
if(navigator.mediaSession) {
    for(const [action,handler] of Object.entries({play:resumeMix,pause:pauseMix,stop:()=>{
        stopAllAudio();clearPausedMix();cancelSleepTimer();updateSession();
    }})) {
        try { navigator.mediaSession.setActionHandler(action,handler); } catch {}
    }
}
document.getElementById('mixControl').onclick=()=>pausedMix.length || pausedGuide ? resumeMix():pauseMix();
document.addEventListener('visibilitychange',tickSleep);
window.addEventListener('pageshow',tickSleep);
