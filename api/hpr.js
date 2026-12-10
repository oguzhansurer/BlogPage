const {session,headers,rpc,cover,privateRows}=require('../lib/hpr');
const {url}=require('../supabase-config');
const {cardFields,published}=require('../lib/published');
module.exports=async(req,res)=>{
  res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Robots-Tag','noindex');
  try {
    if(req.method==='POST'){
      if(req.headers.origin && new URL(req.headers.origin).host!==req.headers.host) return res.status(403).end();
      const logout=req.body?.logout===true;
      if(logout) await rpc(req,'hpr_logout');
      const token=logout?'':await rpc(req,'hpr_login',{pin:String(req.body?.pin||'').slice(0,20)});
      if(!logout&&!token) return res.status(403).end();
      res.setHeader('Set-Cookie','__Host-hpr='+token+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+(logout?0:28800));
      return res.status(204).end();
    }
    if(req.method!=='GET')return res.status(405).end();
    if(typeof req.query.cover==='string'){
      const params={select:'image_url',slug:'eq.'+req.query.cover,limit:1};
      const post=(await published(params))[0] || (await privateRows(req,params))[0];
      if(!post?.image_url?.startsWith('hpr-cover/')) return res.status(404).end();
      const path=post.image_url.slice(10);
      if(!/^[a-f0-9-]+\.(jpg|png|webp|avif)$/i.test(path))return res.status(404).end();
      const image=await fetch(url+'/storage/v1/object/authenticated/note-covers/'+path,{headers:headers(req)});
      if(!image.ok)return res.status(404).end();
      res.setHeader('Content-Type',image.headers.get('content-type'));
      return res.send(Buffer.from(await image.arrayBuffer()));
    }
    if(!session(req)||!await rpc(req,'hpr_session_valid'))return res.status(401).end();
    const rows=await privateRows(req,{select:cardFields,order:'created_at.desc'});
    return res.json(rows.map(cover));
  }catch{return res.status(503).end()}
};
