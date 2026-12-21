// Deploy only behind the Sites identity gateway. No client-supplied account IDs.
export default {
    async fetch(request,env) {
        const url=new URL(request.url);
        const id=request.headers.get('oai-authenticated-user-id');
        if(!id) return new Response('Sign in required',{status:401});
        if(url.pathname!=='/api/state') {
            const path=url.pathname==='/'?'index.html':url.pathname.slice(1);
            if(!Object.hasOwn(assets,path)) return new Response('Not found',{status:404});
            const [type,body]=assets[path];
            return new Response(body,{headers:{'Content-Type':type,'Cache-Control':'no-cache','Referrer-Policy':'no-referrer'}});
        }
        const key='ambience/'+encodeURIComponent(id)+'.json';
        const headers={'Cache-Control':'private, no-store'};
        if(request.method==='GET') {
            const item=await env.BUCKET.get(key);
            return Response.json({state:item?await item.json():{entries:{},reviews:{},presets:{}},version:item?.etag || null},{headers});
        }
        if(request.method!=='PUT' || request.headers.get('origin')!==url.origin ||
           request.headers.get('content-type')!=='application/json') return new Response(null,{status:403});
        const text=await request.text();
        if(text.length>4000000) return new Response(null,{status:413});
        let data;
        try {data=JSON.parse(text);} catch {return new Response(null,{status:400});}
        const {state,version}=data || {};
        if(!valid(state) || !(version===null || typeof version==='string')) return new Response(null,{status:400});
        const onlyIf=version===null?{etagDoesNotMatch:'*'}:{etagMatches:version};
        const item=await env.BUCKET.put(key,JSON.stringify(state),{onlyIf});
        return new Response(null,{status:item?204:409,headers});
    }
};
function valid(state) {
    const rows=x=>x && typeof x==='object' && !Array.isArray(x);
    const date=/^\d{4}-\d{2}-\d{2}$/;
    return rows(state?.entries) && rows(state.reviews) && rows(state.presets) &&
        Object.entries(state.entries).every(([k,e])=>date.test(k) && e?.date===k &&
            ['green','amber','red'].includes(e.status) && Number.isFinite(e.average) &&
            ['tone','load','energy','reactivity'].every(d=>Number.isInteger(e[d]) && e[d]>=1 && e[d]<=5)) &&
        Object.keys(state.reviews).every(k=>date.test(k)) &&
        Object.entries(state.presets).every(([k,p])=>/^user_\d+$/.test(k) && p && (p.value===null ||
            (p.value?.id===k && Array.isArray(p.value.sounds) && p.value.sounds.every(s=>/^[a-z0-9-]+$/.test(s?.id)))));
}
