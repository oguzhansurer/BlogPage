const {url,publishableKey}=require('../supabase-config');
function session(req) {
  return (req.headers.cookie || '').match(/(?:^|;\s*)__Host-hpr=([a-f0-9]{64})(?:;|$)/)?.[1] || '';
}
function headers(req) {
  return {apikey:publishableKey,'x-hpr-session':session(req)};
}
async function rpc(req,name,body={}) {
  const response=await fetch(url+'/rest/v1/rpc/'+name,{method:'POST',headers:{...headers(req),'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(8000)});
  if(!response.ok) throw new Error('Özel alana ulaşılamadı');
  return response.status===204?null:response.json();
}
function cover(post) {
  if(post?.image_url?.startsWith('hpr-cover/')) post.image_url='/api/hpr?cover='+encodeURIComponent(post.slug);
  return post;
}
async function privateRows(req,params) {
  if(!session(req)) return [];
  const query=new URLSearchParams({published:'eq.true',visibility:'eq.private',...params});
  const response=await fetch(url+'/rest/v1/articles?'+query,{headers:headers(req),signal:AbortSignal.timeout(8000)});
  if(!response.ok) throw new Error('Özel notlara ulaşılamadı');
  return response.json();
}
module.exports={session,headers,rpc,cover,privateRows};
