const HASHES={
  "pdfmake.min.js": "c2fd3a5e24db096c9139bb7d266765de433b0b866d03ba356c2ef4d9ae1a53b7",
  "vfs_fonts.js": "f91db5690400fc851536c3a9322f822619f8e9f681abe42013e572d88d3c1f38"
};
const fs=require('node:fs/promises');
const crypto=require('node:crypto');
async function build(){
  for(const [name,hash] of Object.entries(HASHES)){
    const response=await fetch('https://cdn.jsdelivr.net/npm/pdfmake@0.2.20/build/'+name,{signal:AbortSignal.timeout(60000)});
    if(!response.ok)throw new Error('PDF bağımlılığı indirilemedi');
    const data=Buffer.from(await response.arrayBuffer());
    if(crypto.createHash('sha256').update(data).digest('hex')!==hash)throw new Error('PDF bağımlılığı doğrulanamadı');
    await fs.writeFile('assets/pdf/'+name,data);
  }
}
async function publishStatic(){
  await build();
  await fs.mkdir('public',{recursive:true});
  for(const entry of await fs.readdir('.')){
    if(entry==='assets'||/\.(html|css|svg|png|txt|webmanifest)$/.test(entry)||['site.js','supabase-config.js'].includes(entry))
      await fs.cp(entry,'public/'+entry,{recursive:true});
  }
}

publishStatic().catch(error=>{console.error(error.message);process.exitCode=1});
