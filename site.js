(()=>{'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function safeExternalUrl(value){try{const u=new URL(String(value||''));return ['https:','http:'].includes(u.protocol)?u.href:''}catch{return ''}}
function sourceBlock(a){const url=safeExternalUrl(a.source_url),details=[a.source_title,a.source_author,a.source_publisher,a.source_date].filter(Boolean).map(esc);if(!url&&!details.length)return '';return '<aside class="source-citation">'+(url?'<a class="source-link" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">Kaynak sayfasına gidin ↗</a>':'')+(details.length?'<p>'+details.join(' · ')+'</p>':'')+'</aside>'}
const demoProfile={about:'Psikoloji, insanın kendisiyle ve çevresiyle kurduğu bağı anlamanın bitmeyen bir yolu. Bu sayfada psikoloji üzerine düşündüklerimi ve gündelik yaşama dokunan notları paylaşıyorum. Hakkımda yazısını içerik panelinden kendi bilgilerinle güncelleyebilirsin.',education:[{year:'Eğitim bilgisi',institution:'Üniversite ve bölüm bilgisini yönetim panelinden ekle.'}],expertise:['Duyguları tanımak ve anlamlandırmak','Öz şefkat ve kişisel farkındalık','İlişkiler ve iletişim'],contact_email:'',instagram_url:'',portrait_url:''};
const config=window.SUPABASE_CONFIG||{};
const configured=!!(window.supabase?.createClient&&config.url&&config.publishableKey&&!config.url.includes('PASTE_')&&!config.publishableKey.includes('PASTE_'));
const db=configured?window.supabase.createClient(config.url,config.publishableKey):null;
let articles=[],profile=demoProfile;const storyItems=new Map();

async function readFeed(kind) {
  const response = await fetch('/api/feed?kind=' + kind);
  if (!response.ok) throw new Error('İçerik yüklenemedi.');
  return response.json();
}
const readProfile = () => readFeed('profile');
const readArticles = limit => readFeed(limit === 3 ? 'latest' : 'articles');
const readShortPosts = () => readFeed('notes');

function imageCandidates(url) {
  const prefix = 'https://vcpktnjgvmhxucwwhame.supabase.co/storage/v1/object/public/blog-covers/';
  if (typeof url !== 'string' || !url.startsWith(prefix) || /\.(?:svg|gif)(?:[?#]|$)/i.test(url)) return '';
  return [384, 640, 960].map(width => '/_vercel/image?url=' + encodeURIComponent(url) + '&w=' + width + '&q=75 ' + width + 'w').join(', ');
}
function responsiveImage(url, sizes) {
  const candidates = imageCandidates(url);
  return candidates ? ' srcset="' + esc(candidates) + '" sizes="' + sizes + '"' : '';
}
// Fall back to the full upload if a derived image cannot be served.
document.addEventListener('error', event => {
  const image = event.target;
  if (image instanceof HTMLImageElement && image.hasAttribute('srcset')) image.removeAttribute('srcset');
}, true);

async function refreshPublicContent(kind, slug) {
  try {
    const { data } = await db.auth.getSession();
    const response = await fetch('/api/refresh', { method:'POST',
      headers:{'Content-Type':'application/json', Authorization:'Bearer ' + data.session.access_token},
      body:JSON.stringify({kind,slug}) });
    if (response.ok) return;
  } catch { /* The edit was already committed. */ }
  $('#profileMsg').textContent += ' Yayındaki kopya en geç bir dakika içinde yenilenecek.';
}
function storyCardTools(article){
 storyItems.set(String(article.slug),article);const id=esc(article.slug),title=esc(article.title);
 return '<div class="story-card-actions"><button type="button" class="story-icon-button" data-story-download="'+id+'" aria-label="'+title+' hikâye görselini indir" title="Görseli indir"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v11m0 0 4-4m-4 4-4-4"/><path d="M5 16v4h14v-4"/></svg></button><button type="button" class="story-icon-button" data-story-open="'+id+'" aria-label="'+title+' için hikâye modunu aç" title="Hikâye modu"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h6M9 11h6M9 15h3"/><path d="m17 3 4 4"/></svg></button></div>'
}
function storyInlineTools(article){
 storyItems.set(String(article.slug),article);const id=esc(article.slug),title=esc(article.title);
 return '<div class="story-inline-actions"><div class="story-card-actions"><button type="button" class="story-icon-button" data-story-open="'+id+'" aria-label="'+title+' için hikâye modunu aç" title="Hikâye modu"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h6M9 11h6M9 15h3"/><path d="m17 3 4 4"/></svg></button></div></div>'
}
function renderShortPosts(posts){
 const target=$('#shortPostCards');if(!target)return;
 posts.forEach(a=>storyItems.set(String(a.slug),a));
 target.innerHTML=posts.length?posts.map(a=>'<div class="story-card-shell"><article class="card story-card short-card"><a class="card-link" href="makale/'+encodeURIComponent(a.slug)+'">'+(a.image_url?'<span class="image-fit-frame card-image-frame"><img class="image-fit-blur" src="'+esc(a.image_url)+'"'+responsiveImage(a.image_url,'(max-width: 760px) 85vw, 360px')+' alt="" aria-hidden="true" loading="lazy"><img class="card-cover" src="'+esc(a.image_url)+'"'+responsiveImage(a.image_url,'(max-width: 760px) 85vw, 360px')+' alt="Kapak görseli: '+esc(a.title)+'" loading="lazy"></span>':'<div class="card-cover-placeholder">✳</div>')+'<div class="card-content"><div class="card-tag">'+esc(a.category)+' · '+esc(a.created_at?new Date(a.created_at).toLocaleDateString("tr-TR"):"Kısa not")+'</div><h2>'+esc(a.title)+'</h2><p>'+esc(a.description||a.body)+'</p><span class="readmore">NOTU OKU ↗</span></div></a></article>'+storyCardTools(a)+'</div>').join(''):'<div class="short-empty"><span class="eyebrow">Kısa notlar</span><p>Henüz kısa not yayınlanmadı. Yeni bir kısa not eklendiğinde burada görünecek.</p></div>'
}
async function initShortPage(){const target=$('#shortPostCards');if(!target)return;renderShortPosts(await readShortPosts());const year=$('#year');if(year)year.textContent=new Date().getFullYear()}
function renderCards(targetId='articleCards'){
 const target=$('#'+targetId);if(!target)return;
 target.innerHTML=articles.length?articles.map(a=>'<div class="story-card-shell"><article class="card story-card"><a class="card-link" href="makale/'+encodeURIComponent(a.slug)+'">'+(a.image_url?'<span class="image-fit-frame card-image-frame"><img class="image-fit-blur" src="'+esc(a.image_url)+'"'+responsiveImage(a.image_url,'(max-width: 760px) 85vw, 360px')+' alt="" aria-hidden="true" loading="lazy"><img class="card-cover" src="'+esc(a.image_url)+'"'+responsiveImage(a.image_url,'(max-width: 760px) 85vw, 360px')+' alt="Kapak görseli: '+esc(a.title)+'" loading="lazy"></span>':'<div class="card-cover-placeholder">✳</div>')+'<div class="card-content"><div class="card-tag">'+esc(a.category)+' · '+esc(a.date||'Yeni yazı')+'</div><h3>'+esc(a.title)+'</h3><p>'+esc(a.description)+'</p><span class="readmore">YAZININ TAMAMINI OKU ↗</span></div></a></article>'+storyCardTools(a)+'</div>').join(''):'<div class="article-empty">Henüz makale yayınlanmadı.</div>'
}
function renderProfile(){const about=$('#aboutText');if(about)about.innerHTML=String(profile.about||'').split('\n').filter(Boolean).map(p=>'<p>'+esc(p)+'</p>').join('');const education=$('#education');if(education)education.innerHTML=(profile.education||[]).map(x=>'<div class="cv-item"><b>'+esc(x.year||x[0]||'')+'</b><small>'+esc(x.institution||x[1]||'')+'</small></div>').join('');const expertise=$('#expertise');if(expertise)expertise.innerHTML=(profile.expertise||[]).map(x=>'<div class="cv-item"><b>'+esc(x)+'</b></div>').join('');renderContact();renderPortrait()}
function renderPortrait(){const portrait=$('.portrait'),image=$('#portraitPhoto');if(!portrait||!image)return;const url=String(profile.portrait_url||'').trim();if(!url){portrait.classList.remove('has-photo');image.hidden=true;image.removeAttribute('src');return}image.fetchPriority='high';image.loading='eager';image.decoding='async';image.onload=()=>{image.hidden=false;portrait.classList.add('has-photo')};image.onerror=()=>{image.hidden=true;portrait.classList.remove('has-photo')};if(image.src!==url){const candidates=imageCandidates(url);if(candidates)image.srcset=candidates;else image.removeAttribute('srcset');image.sizes='(max-width: 760px) 85vw, 420px';image.src=url;}if(image.complete&&image.naturalWidth){image.hidden=false;portrait.classList.add('has-photo')}}
function validLinkedInUrl(value){try{const u=new URL(String(value||''));return ['https:','http:'].includes(u.protocol)&&['linkedin.com','www.linkedin.com'].includes(u.hostname.toLowerCase())&&/^\/(in|company|school)\/[^/]+\/?$/i.test(u.pathname)?u.href:''}catch{return ''}}
function renderContact(){const target=$('#contactLinks');if(!target)return;const links=[];const email=String(profile.contact_email||'').trim();if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))links.push('<a class="contact-link" href="mailto:'+esc(email)+'">E-posta: '+esc(email)+'</a>');let raw=String(profile.instagram_url||'').trim(),handle=raw;if(/^https?:\/\//i.test(raw)){try{const url=new URL(raw);if(!['instagram.com','www.instagram.com'].includes(url.hostname))raw='';else handle=url.pathname.split('/').filter(Boolean)[0]||''}catch{raw=''}}handle=handle.replace(/^@/,'');if(raw&&/^[a-zA-Z0-9._]{1,30}$/.test(handle))links.push('<a class="contact-link" href="https://www.instagram.com/'+encodeURIComponent(handle)+'/" target="_blank" rel="noopener noreferrer">Instagram: @'+esc(handle)+'</a>');const linkedIn=validLinkedInUrl(profile.linkedin_url);if(linkedIn)links.push('<a class="contact-link" href="'+esc(linkedIn)+'" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>');target.innerHTML=links.join('')||'<p class="contact-empty">İletişim bilgileri henüz görüntülenemiyor.</p>'}
async function initHome(){if(!$('#articleCards'))return;await Promise.all([readArticles(3).then(rows=>{articles=rows;renderCards()}),readProfile().then(data=>{profile=data;renderProfile()})]);const year=$('#year');if(year)year.textContent=new Date().getFullYear()}
async function initArticlesPage(){const target=$('#allArticleCards');if(!target)return;articles=await readArticles();renderCards('allArticleCards');const year=$('#year');if(year)year.textContent=new Date().getFullYear()}
async function initCvPage(){const target=$('#cvPage');if(!target)return;profile=await readProfile();const url=profile.cv_pdf_url;target.innerHTML='<a class="article-back" href="/">← Ana sayfaya dön</a><div class="eyebrow">Eğitim ve mesleki yolculuk</div><h1>Özgeçmiş</h1><section class="cv-grid"><div class="cv-column"><h2>Eğitim</h2>'+renderCvItems(profile.education||[],'education')+'</div><div class="cv-column"><h2>Çalışma alanları</h2>'+renderCvItems(profile.expertise||[],'expertise')+'</div></section>'+(url?'<section class="cv-pdf"><div class="section-head"><h2>PDF özgeçmiş</h2><a class="btn" href="'+esc(url)+'" target="_blank" rel="noopener">PDF dosyasını aç ↗</a></div><iframe title="PDF özgeçmiş" src="'+esc(url)+'#view=FitH" loading="lazy"></iframe></section>':'<p class="muted">PDF özgeçmiş henüz eklenmedi.</p>')}
function renderCvItems(items,type){return items.length?'<ul class="cv-items">'+items.map(x=>'<li>'+esc(type==='education'?((x.year||'')+' · '+(x.institution||'')):x)+'</li>').join('')+'</ul>':'<p class="muted">Henüz bilgi eklenmedi.</p>'}
function setSeoMeta(selector,value){const element=$(selector);if(element&&value)element.setAttribute('content',value)}
function updateArticleSeo(article){
 const title=article.title+' | Psikolog Beyza Nur Ömültay';
 const description=String(article.description||article.body||'').replace(/\s+/g,' ').trim().slice(0,160);
 const pageUrl='https://pskbeyzaomultay.com/makale/'+encodeURIComponent(article.slug);
 const canonical=safeExternalUrl(article.source_url)||pageUrl;
 const image=article.image_url?.startsWith('/api/hpr?cover=')?location.origin+article.image_url:safeExternalUrl(article.image_url);
 document.title=title;
 setSeoMeta('meta[name="description"]',description);
 setSeoMeta('meta[property="og:title"]',title);
 setSeoMeta('meta[property="og:description"]',description);
 setSeoMeta('meta[property="og:url"]',pageUrl);
 setSeoMeta('meta[property="og:type"]','article');
 setSeoMeta('meta[property="og:image"]',image);
 setSeoMeta('meta[name="twitter:title"]',title);
 setSeoMeta('meta[name="twitter:description"]',description);
 setSeoMeta('meta[name="twitter:image"]',image);
 const canonicalLink=$('link[rel="canonical"]');if(canonicalLink)canonicalLink.href=canonical;
 const articleAuthor=article.source_author||(!article.is_short?'Psikolog Beyza Nur Ömültay':'');
 const schema={'@context':'https://schema.org','@type':article.is_short?'Article':'BlogPosting',headline:article.title,description,url:canonical,mainEntityOfPage:canonical,articleSection:article.category||undefined,inLanguage:'tr-TR',author:articleAuthor?{'@type':'Person',name:articleAuthor,url:'https://pskbeyzaomultay.com/ozgecmis'}:undefined};
 if(image)schema.image=image;
 if(article.created_at&&!Number.isNaN(Date.parse(article.created_at)))schema.datePublished=new Date(article.created_at).toISOString();
 if(article.updated_at&&!Number.isNaN(Date.parse(article.updated_at)))schema.dateModified=new Date(article.updated_at).toISOString();
 let jsonLd=$('#articleStructuredData');if(!jsonLd){jsonLd=document.createElement('script');jsonLd.id='articleStructuredData';jsonLd.type='application/ld+json';document.head.appendChild(jsonLd)}
 jsonLd.textContent=JSON.stringify(schema).replace(/</g,'\\u003c');
}
function articleBackLink(article) {
 if(article?.visibility==='private')return '<a class="article-back" href="/hpr">← Özel notlara dön</a>';
 const list = article?.is_short ? '/kisa-notlar' : '/makaleler';
 const label = article?.is_short ? 'Kısa notlara dön' : 'Makalelere dön';
 return '<a class="article-back" data-list-back href="'+list+'">← '+label+'</a>';
}
async function initArticle(){
 const target=$('#articleView');if(!target)return;
 const data = $('#publishedArticle');
 const article = data ? JSON.parse(data.textContent) : null;
 if(article){updateArticleSeo(article);storyItems.set(String(article.slug),article)}
 else{document.title='Yazı bulunamadı | Psikolog Beyza Nur Ömültay';setSeoMeta('meta[name="robots"]','noindex,nofollow')}
 target.innerHTML=article?''+articleBackLink(article)+'<div class="card-tag">'+esc(article.category)+' · '+esc(article.date||'Yeni yazı')+'</div><h1>'+esc(article.title)+'</h1><p class="muted article-description">'+esc(article.description)+'</p>'+storyInlineTools(article)+'<button class="btn" type="button" id="pdfDownload">PDF olarak indir ↓</button><span id="pdfStatus" role="status"></span>'+sourceBlock(article)+(article.image_url?'<span class="image-fit-frame article-image-frame"><img class="image-fit-blur" src="'+esc(article.image_url)+'"'+responsiveImage(article.image_url,'(max-width: 760px) 95vw, 900px')+' alt="" aria-hidden="true" fetchpriority="high"><img class="article-hero" src="'+esc(article.image_url)+'"'+responsiveImage(article.image_url,'(max-width: 760px) 95vw, 900px')+' alt="'+esc(article.title)+'" fetchpriority="high"></span>':'')+'<div class="article-body">'+esc(article.body||article.description)+'</div>'+sourceBlock(article)+''+articleBackLink(article)+'':''+articleBackLink(article)+'<h1>Bu yazı bulunamadı</h1>';
 if(article) $('#pdfDownload').onclick=()=>downloadWriting(article);
 target.addEventListener('click', event => {
  const link = event.target.closest('[data-list-back]');
  if (!link || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  if (document.referrer && history.length > 1) {
   const previous = new URL(document.referrer);
   if (previous.origin === location.origin && previous.pathname === link.pathname) {
    event.preventDefault();
    history.back();
   }
  }
 });
 document.querySelectorAll('.year').forEach(x=>x.textContent=new Date().getFullYear())
}

const expertiseDescriptions={
 clinic:'Klinik psikoloji, duygu, düşünce ve davranış örüntülerini bilimsel yöntemlerle anlamaya; ruh sağlığı ve iyi oluşla ilgili konuları araştırma, değerlendirme ve uygun uzmanlık kapsamında ele almaya odaklanan psikoloji alanıdır. Bu sitedeki başlık eğitim ve ilgi alanını tanıtır.',
 relationships:'Danışan ve hasta ilişkilerinde güven, saygı, açık iletişim ve kişinin sınırlarına özen temel unsurlardır. Bu başlık, psikoloji ve sağlık ortamlarında destekleyici ve etik iletişim kurmanın önemini kapsar.',
 operations:'Randevu planlama ve klinik operasyonlar; başvuru, takvim ve günlük iş akışlarının düzenli yürütülmesini içerir. Amaç, hizmet süreçlerinin anlaşılır ve koordineli işlemesine katkı sağlamaktır.',
 coordination:'İletişim koordinasyonu, psikolog ile başvuran kişi arasındaki bilgi akışının açık ve düzenli tutulmasına yardımcı olur. Gizlilik, doğru bilgilendirme ve rol sınırlarına saygı bu süreçte önem taşır.',
 records:'Klinik kayıt ve dosya yönetimi; belgelerin doğru, düzenli ve erişim sınırlarına uygun biçimde tutulmasını kapsar. Kişisel ve sağlık bilgilerinin gizliliğini korumak bu alanın temel sorumluluklarındandır.',
 admin:'İdari destek ve rapor hazırlama; bilgileri düzenlemek, iş akışlarını takip etmek ve gerekli raporları anlaşılır biçimde hazırlamak gibi görevleri içerir. Dikkat ve tutarlılık gerektiren bir çalışma alanıdır.',
 writing:'Psikoloji içerik yazarlığı, psikoloji kavramlarını hedef kitlenin anlayabileceği bir dille ve güvenilir kaynaklara dayanarak anlatmayı amaçlar. Türkçe ve İngilizce yazım, anlamı koruyarak açık ve özenli aktarım gerektirir.',
 evidence:'Kanıta dayalı ruh sağlığı içerikleri; bilimsel araştırma ve güvenilir kaynaklardaki bilgileri dikkatle değerlendirerek hazırlar. Bulguların sınırlarını korumak ve kesinlik izlenimi vermemek, sorumlu bilgilendirmenin parçasıdır.',
 content:'Blog ve sosyal medya içerik üretimi, psikoloji bilgisini kısa yazı, eğitici gönderi ve video gibi formatlara uyarlar. Bilginin doğruluğunu ve bağlamını korurken sade ve erişilebilir bir anlatım kurmayı hedefler.',
 emdr:'EMDR, rahatsız edici anılarla çalışırken kişinin anıyı ele almasına ve eş zamanlı çift yönlü uyarım uygulanmasına dayanan yapılandırılmış bir psikoterapi yaklaşımıdır. Uygulama, ilgili eğitim ve mesleki yetkinlik çerçevesinde yürütülür.',
 cbt:'Bilişsel davranışçı terapi (BDT), düşünce, duygu ve davranışların birbirleriyle ilişkisini ele alan; kişinin zorlayıcı düşünce ve davranış örüntülerini fark etmesine ve işlevsel alternatifler geliştirmesine yardımcı olmayı amaçlayan yapılandırılmış bir terapi yaklaşımıdır.',
 sport:'Spor psikolojisi; spor ve egzersiz bağlamında motivasyon, dikkat, performans, takım ilişkileri ve psikolojik iyi oluş gibi konuları inceler. Araştırma ve uygulama alanı sporcuların yanı sıra antrenör ve takımları da kapsayabilir.',
 art:'Sanat terapisi, sanat yapma sürecini duygu ve deneyimleri ifade etme ve keşfetme amacıyla kullanan bir psikoterapi alanıdır. Üretilecek eserin estetik niteliğinden çok, kişinin süreçteki deneyimi ve anlamı önem taşır.',
 sex:'Cinsel terapi, cinsel işlev ve yakınlıkla ilgili güçlükleri kişinin ihtiyaçları ve klinik değerlendirme doğrultusunda ele alan psikoterapi temelli bir çalışma alanıdır. Uygulama, ilgili uzmanlık eğitimi, etik ilkeler ve mesleki yetkinlik gerektirir.'
};
function splitExpertiseModules(areas){
 return (areas||[]).flatMap(area=>{
  const value=String(area||'');
  if(!/terapi yaklaşımları/i.test(value))return [value];
  const modules=value.split(':').slice(1).join(':').replace(/[()]/g,'').split(',').map(x=>x.trim()).filter(Boolean);
  return modules.map(module=>{const key=module.toLocaleLowerCase('tr');if(key.includes('emdr'))return 'EMDR eğitimi';if(key.includes('bilişsel')||key.includes('bdt'))return 'Bilişsel davranışçı terapi (BDT) eğitimi';if(key.includes('spor'))return 'Spor psikolojisi eğitimi';if(key.includes('sanat'))return 'Sanat terapisi eğitimi';if(key.includes('cinsel'))return 'Cinsel terapi eğitimi';return module+' eğitimi'});
 });
}
function titleCaseExpertise(area){
 const value=String(area||'').trim();
 return value?value.charAt(0).toLocaleUpperCase('tr')+value.slice(1):value;
}
function describeExpertise(area){
 const text=String(area||'').toLocaleLowerCase('tr');
 if(text.includes('emdr'))return expertiseDescriptions.emdr;
 if(text.includes('bilişsel')||text.includes('bdt'))return expertiseDescriptions.cbt;
 if(text.includes('spor'))return expertiseDescriptions.sport;
 if(text.includes('sanat'))return expertiseDescriptions.art;
 if(text.includes('cinsel terapi'))return expertiseDescriptions.sex;
 if(text.includes('klinik psikoloji'))return expertiseDescriptions.clinic;
 if(text.includes('danışan')||text.includes('hasta'))return expertiseDescriptions.relationships;
 if(text.includes('randevu'))return expertiseDescriptions.operations;
 if(text.includes('koordinasyon'))return expertiseDescriptions.coordination;
 if(text.includes('kayıt')||text.includes('dosya'))return expertiseDescriptions.records;
 if(text.includes('idari')||text.includes('rapor'))return expertiseDescriptions.admin;
 if(text.includes('kanıta dayalı'))return expertiseDescriptions.evidence;
 if(text.includes('blog')||text.includes('sosyal medya'))return expertiseDescriptions.content;
 if(text.includes('içerik yazarlığı'))return expertiseDescriptions.writing;
 return 'Psikoloji alanındaki çalışma başlığının kapsamını ve günlük uygulama içindeki yerini tanımaya yönelik genel bir başlıktır.';
}
async function initAreasPage(){
 const page=$('#areasPage');if(!page)return;
 const publicProfile=await readProfile();
 const areaList=$('#expertiseCards'),areas=splitExpertiseModules(publicProfile.expertise||[]);
 if(areaList)areaList.innerHTML=areas.length?areas.map((area,index)=>'<article class="card expertise-card" tabindex="0" aria-labelledby="expertise-title-'+index+'" aria-describedby="expertise-info-'+index+'"><div class="card-content"><div class="card-tag">ÇALIŞMA BAŞLIĞI '+String(index+1).padStart(2,'0')+'</div><h3 id="expertise-title-'+index+'">'+esc(titleCaseExpertise(area))+'</h3><p class="expertise-description" id="expertise-info-'+index+'">'+esc(describeExpertise(area))+'</p></div></article>').join(''):'<p class="muted">Çalışma başlıkları henüz eklenmedi.</p>';
 const year=$('#year');if(year)year.textContent=new Date().getFullYear()
}
function slugify(text){return text.toLocaleLowerCase('tr').replace(/ı/g,'i').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ş/g,'s').replace(/ö/g,'o').replace(/ç/g,'c').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}
async function ensureAdminStorageAccess(){const {data:current,error:sessionError}=await db.auth.getSession();let session=current?.session;if(sessionError)return{ok:false,message:'Oturum doğrulanamadı. İçerik Masası’ndan çıkış yapıp yeniden giriş yap.'};if(!session||!session.expires_at||session.expires_at*1000<Date.now()+60000){const {data:refreshed,error:refreshError}=await db.auth.refreshSession();session=refreshed?.session;if(refreshError||!session)return{ok:false,message:'Yönetici oturumun yenilenemedi. İçerik Masası’ndan çıkış yapıp yeniden giriş yap.'}}const {data:admin,error:adminError}=await db.from('site_admins').select('user_id').eq('user_id',session.user.id).maybeSingle();if(adminError||!admin)return{ok:false,message:'Bu oturum yönetici hesabına bağlı değil. İçerik Masası’ndan çıkış yapıp yönetici hesabınla yeniden giriş yap.'};return{ok:true}}
function initAdmin(){const login=$('#loginForm');if(!login)return;const loginMsg=$('#loginMsg'),loginBox=$('#loginBox'),dashboard=$('#dashboard');
 if(!db){loginMsg.textContent='Supabase bağlantısı henüz eklenmemiş. README ve supabase/setup.sql dosyalarındaki kurulum adımlarını tamamla.';login.querySelector('button[type=submit],button:not([type])').disabled=true;return}
 login.onsubmit=async e=>{e.preventDefault();loginMsg.textContent='Giriş yapılıyor…';const {data,error}=await db.auth.signInWithPassword({email:$('#email').value.trim(),password:$('#password').value});if(error){loginMsg.textContent='Giriş başarısız. E-posta ve şifreyi kontrol et.';return}const {data:admin,error:adminError}=await db.from('site_admins').select('user_id').eq('user_id',data.user.id).maybeSingle();if(adminError||!admin){await db.auth.signOut();loginMsg.textContent='Bu hesap yönetici olarak eklenmemiş. README’deki son kurulum adımını tamamla.';return}loginBox.hidden=true;dashboard.hidden=false;await loadAdmin()};
 async function loadAdmin(){const form=$('#profileForm');const [{data:rows,error:articlesError},{data:p,error:profileError}]=await Promise.all([db.from('articles').select('*').order('created_at',{ascending:false}),db.from('site_profile').select('*').eq('id',1).maybeSingle()]);if(articlesError||profileError){$('#profileMsg').textContent='İçerik alınamadı. Supabase SQL kurulumunu ve yönetici kaydını kontrol et.';return}articles=rows||[];profile=p||demoProfile;form.elements.about.value=profile.about||'';form.elements.education.value=(profile.education||[]).map(x=>(x.year||'')+' | '+(x.institution||'')).join('\n');form.elements.expertise.value=(profile.expertise||[]).join('\n');form.elements.contactEmail.value=profile.contact_email||'';form.elements.instagramUrl.value=profile.instagram_url||'';form.elements.linkedinUrl.value=profile.linkedin_url||'';const cvStatus=$('#cvPdfStatus');if(cvStatus)cvStatus.textContent=profile.cv_pdf_url?'Yüklü PDF: '+profile.cv_pdf_url:'Henüz PDF yüklenmedi.';const portraitStatus=$('#portraitPhotoStatus');if(portraitStatus)portraitStatus.textContent=profile.portrait_url?'Mevcut fotoğraf yayında. Yeni fotoğraf seçerek değiştirebilirsiniz.':'Henüz portre fotoğrafı eklenmedi.';drawAdminList()}
 function drawAdminList(){const list=$('#articleList');list.innerHTML=articles.map(a=>'<li><span>'+esc(a.title)+(a.is_short?' <small class="short-type">'+(a.visibility==='private'?'Özel':'Profesyonel')+'</small>':'')+'</span><span class="admin-actions"><button type="button" data-edit="'+esc(a.id)+'">Düzenle</button><button type="button" data-delete="'+esc(a.id)+'">Sil</button></span></li>').join('')||'<li>Henüz makale yok.</li>';list.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>editArticle(b.dataset.edit));list.querySelectorAll('[data-delete]').forEach(b=>b.onclick=async()=>{if(!confirm('Bu makale silinsin mi?'))return;const {error}=await db.from('articles').delete().eq('id',b.dataset.delete);if(error){$('#profileMsg').textContent='Makale silinemedi.';return}$('#profileMsg').textContent='Makale silindi.';await refreshPublicContent('post',articles.find(a=>a.id===b.dataset.delete)?.slug);await loadAdmin()})}
 function editArticle(id){const a=articles.find(x=>x.id===id),f=$('#articleForm');if(!a||$('#saveArticle').disabled)return;f.elements.id.value=a.id;f.elements.title.value=a.title;f.elements.category.value=a.category;f.elements.description.value=a.description;f.elements.body.value=a.body;f.elements.image.value=/^(data:|hpr-cover\/)/.test(a.image_url||'')?'':(a.image_url||'');f.elements.imageFile.value='';f.elements.sourceTitle.value=a.source_title||'';f.elements.sourceAuthor.value=a.source_author||'';f.elements.sourcePublisher.value=a.source_publisher||'';f.elements.sourceDate.value=a.source_date||'';f.elements.sourceUrl.value=a.source_url||'';f.elements.isShort.checked=Boolean(a.is_short);f.elements.visibility.value=a.visibility||'professional';$('#visibilityField').hidden=!a.is_short;$('#formTitle').textContent='Makaleyi düzenle';$('#saveArticle').textContent='Değişiklikleri kaydet';$('#cancelEdit').hidden=false;f.scrollIntoView({behavior:'smooth',block:'start'})}
 function resetArticle(){const f=$('#articleForm');f.reset();$('#visibilityField').hidden=true;f.elements.id.value='';$('#formTitle').textContent='Yeni makale';$('#saveArticle').textContent='Makaleyi yayınla';$('#cancelEdit').hidden=true}
 $('#cancelEdit').onclick=resetArticle;
 $('#articleForm').elements.isShort.onchange=e=>{$('#visibilityField').hidden=!e.target.checked};

 $('#articleForm').onsubmit=async event=>{
  event.preventDefault();
  const form=event.currentTarget, button=$('#saveArticle'), status=$('#profileMsg');
  if(button.disabled)return;
  const fields=form.elements, id=fields.id.value, old=articles.find(a=>String(a.id)===id);
  if(id&&!old){status.textContent='Yazı bulunamadı. İçerik Masası’nı yenile.';return}
  const values={
    title:fields.title.value.trim(),
    category:fields.category.value.trim(),
    description:fields.description.value.trim(),
    body:fields.body.value.trim(),
    source_title:fields.sourceTitle.value.trim(),
    source_author:fields.sourceAuthor.value.trim(),
    source_publisher:fields.sourcePublisher.value.trim(),
    source_date:fields.sourceDate.value.trim(),
    source_url:safeExternalUrl(fields.sourceUrl.value.trim()),
    is_short:fields.isShort.checked,
    visibility:fields.isShort.checked?fields.visibility.value:'professional',
    published:true
  };
  if(!values.title||!values.category||!values.description||!values.body){
    status.textContent='Başlığı, kategoriyi, kısa açıklamayı ve tam metni doldur.';
    return;
  }
  const file=fields.imageFile.files[0];
  let imageUrl=fields.image.value.trim()||old?.image_url||'';
  values.slug=old?.slug||slugify(values.title)||('makale-'+Date.now());
  const privateNote=values.visibility==='private';
  status.textContent='Yazı kaydediliyor…';
  button.disabled=true;
  for(const control of form.elements)control.disabled=true;
  try{
    if(privateNote){
      try{imageUrl=await protectedCover(imageUrl,file)}
      catch{throw new Error('Kapak özel alana aktarılamadı. Görseli dosya olarak seçip yeniden kaydet.')}
    }else if(file){
      const path=crypto.randomUUID()+'-'+file.name.toLowerCase().replace(/[^a-z0-9._-]+/g,'-');
      const {error}=await db.storage.from('blog-covers').upload(path,file,{contentType:file.type});
      if(error)throw new Error('Görsel yüklenemedi: '+error.message);
      imageUrl=db.storage.from('blog-covers').getPublicUrl(path).data.publicUrl;
    }
    values.image_url=imageUrl;
    values.updated_at=new Date().toISOString();
    let query=id?db.from('articles').update(values).eq('id',id).eq('updated_at',old.updated_at):db.from('articles').insert(values);
    const {data,error}=await query.select('id').maybeSingle();
    if(error)throw new Error('Yazı kaydedilemedi: '+error.message);
    if(!data)throw new Error('Bu yazı başka bir oturumda değiştirildi. En güncel kaydı açıp tekrar dene.');
    status.textContent='Yazı kaydedildi.';
    await refreshPublicContent('post',values.slug);
    if(privateNote&&old)await retireOldCover(old,imageUrl);
    resetArticle();await loadAdmin();
  }catch(error){status.textContent=error.message||'Yazı kaydedilemedi.'}
  finally{for(const control of form.elements)control.disabled=false}
 };

 $('#profileForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const status=$('#profileMsg');status.textContent='Bilgiler kaydediliyor…';let cvUrl=profile.cv_pdf_url||null,cvPath=profile.cv_pdf_path||null,portraitUrl=profile.portrait_url||'',portraitPath=profile.portrait_path||'',newPortraitPath='';const portraitFile=f.get('portraitPhoto');if(portraitFile&&portraitFile.size){const allowed={'image/jpeg':'.jpg','image/png':'.png','image/webp':'.webp','image/avif':'.avif'};if(!allowed[portraitFile.type]){status.textContent='JPG, PNG, WebP veya AVIF biçiminde bir fotoğraf seç.';return}if(portraitFile.size>5*1024*1024){status.textContent='Fotoğraf dosyası 5 MB sınırını aşamaz.';return}const access=await ensureAdminStorageAccess();if(!access.ok){status.textContent=access.message;return}newPortraitPath='profile/portrait-'+Date.now()+allowed[portraitFile.type];const {error:portraitError}=await db.storage.from('blog-covers').upload(newPortraitPath,portraitFile,{contentType:portraitFile.type,upsert:false});if(portraitError){status.textContent='Fotoğraf yüklenemedi: '+portraitError.message;return}portraitUrl=db.storage.from('blog-covers').getPublicUrl(newPortraitPath).data.publicUrl+'?v='+Date.now();portraitPath=newPortraitPath}const pdf=f.get('cvPdf');if(pdf&&pdf.size){if(pdf.type!=='application/pdf'){status.textContent='Lütfen PDF dosyası seç.';if(newPortraitPath)await db.storage.from('blog-covers').remove([newPortraitPath]);return}if(pdf.size>15*1024*1024){status.textContent='PDF dosyası 15 MB sınırını aşamaz.';if(newPortraitPath)await db.storage.from('blog-covers').remove([newPortraitPath]);return}const access=await ensureAdminStorageAccess();if(!access.ok){status.textContent=access.message;if(newPortraitPath)await db.storage.from('blog-covers').remove([newPortraitPath]);return}const nextPath='cv/ozgecmis-'+Date.now()+'.pdf';const {error:uploadError}=await db.storage.from('professional-cv').upload(nextPath,pdf,{contentType:'application/pdf',upsert:false});if(uploadError){status.textContent='PDF yüklenemedi: '+uploadError.message;if(newPortraitPath)await db.storage.from('blog-covers').remove([newPortraitPath]);return}cvUrl=db.storage.from('professional-cv').getPublicUrl(nextPath).data.publicUrl;cvPath=nextPath}const values={id:1,about:f.get('about'),education:f.get('education').split('\n').filter(Boolean).map(line=>{const [year,...rest]=line.split('|').map(x=>x.trim());return{year:year||'',institution:rest.join(' | ')}}),expertise:f.get('expertise').split('\n').map(x=>x.trim()).filter(Boolean),contact_email:f.get('contactEmail').trim(),instagram_url:f.get('instagramUrl').trim(),linkedin_url:validLinkedInUrl(f.get('linkedinUrl').trim()),cv_pdf_url:cvUrl,cv_pdf_path:cvPath,portrait_url:portraitUrl,portrait_path:portraitPath,updated_at:new Date().toISOString()};const {error}=await db.from('site_profile').upsert(values,{onConflict:'id'});if(error&&newPortraitPath)await db.storage.from('blog-covers').remove([newPortraitPath]);status.textContent=error?'Bilgiler kaydedilemedi: '+error.message:'Bilgiler ve özgeçmiş PDF kaydedildi.';if(!error){await refreshPublicContent('profile');if(profile.portrait_path&&portraitPath!==profile.portrait_path)await db.storage.from('blog-covers').remove([profile.portrait_path]);if(profile.cv_pdf_path&&cvPath!==profile.cv_pdf_path)await db.storage.from('professional-cv').remove([profile.cv_pdf_path]);await loadAdmin()}};
 $('#logout').onclick=async()=>{await db.auth.signOut();location.reload()};
}

function initMobileMenu() {
  const header = document.querySelector('header.nav:not(.adminbar)');
  if (!header) return;
  const menu = document.createElement('details');
  menu.className = 'mobile-menu';
  menu.innerHTML = '<summary aria-label="Gezinme menüsü"><span></span><span></span><span></span></summary><nav aria-label="Mobil gezinme"></nav>';
  const links = [
    ['/', 'Ana sayfa'], ['/makaleler', 'Makaleler'], ['/kisa-notlar', 'Kısa Notlar'],
    ['/#hakkimda', 'Hakkımda'], ['/ozgecmis', 'Özgeçmiş'],
    ['/calisma-alanlari', 'Çalışma Alanları'], ['/#iletisim', 'İletişim']
  ];
  const nav = menu.querySelector('nav');
  for (const [url, label] of links) {
    const link = document.createElement('a');
    link.href = url;
    link.textContent = label;
    if (location.pathname + location.hash === url) link.setAttribute('aria-current', 'page');
    nav.append(link);
  }
  header.append(menu);
  const close = () => { menu.open = false; };
  nav.addEventListener('click', close);
  document.addEventListener('pointerdown', event => { if (menu.open && !menu.contains(event.target)) close(); });
  document.addEventListener('focusin', event => { if (menu.open && !menu.contains(event.target)) close(); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) { close(); menu.querySelector('summary').focus(); }
  });
  matchMedia('(max-width: 860px)').addEventListener('change', close);
}
initMobileMenu();
function showReadError(selector) {
  const target = $(selector);
  if (target) target.textContent = 'İçerik şu anda yüklenemedi. Lütfen sayfayı yenileyin.';
}
initHome().catch(()=>{if (!$('#articleCards .card')) showReadError('#articleCards')});
initArticlesPage().catch(()=>showReadError('#allArticleCards'));
initArticle();
initCvPage().catch(()=>showReadError('#cvPage'));
initShortPage().catch(()=>showReadError('#shortPostCards'));
initAreasPage().catch(()=>showReadError('#expertiseCards'));
initAdmin();initParallax();initAdminBar();initStoryMode();
function storyFormatDate(article){
 const value=article.created_at||article.updated_at;
 if(!value)return 'Yayındaki bir yazı';
 const date=new Date(value);return Number.isNaN(date.getTime())?'Yayındaki bir yazı':date.toLocaleDateString('tr-TR',{day:'numeric',month:'long',year:'numeric'})
}
function storyLoadImage(url){
 return new Promise(resolve=>{
  if(!url){resolve(null);return}
  const image=new Image();image.crossOrigin='anonymous';let settled=false;
  const finish=value=>{if(settled)return;settled=true;resolve(value)};
  const timeout=setTimeout(()=>finish(null),8000);
  image.onload=()=>{clearTimeout(timeout);finish(image)};
  image.onerror=()=>{clearTimeout(timeout);finish(null)};
  image.src=url;if(image.complete&&image.naturalWidth){clearTimeout(timeout);finish(image)}
 })
}
function storyLines(ctx, text, maxWidth) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? line + ' ' + word : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawEditorialBackdrop(ctx, image, width, height) {
  ctx.fillStyle = '#391f29';
  ctx.fillRect(0, 0, width, height);
  if (image) {
    // Bleed the photograph past the edges so the blur has no visible seam.
    const bleed = 30;
    const photoHeight = height * .78;
    const scale = Math.max((width + 2 * bleed) / image.width, photoHeight / image.height);
    const photo = document.createElement('canvas');
    photo.width = width;
    photo.height = height;
    const layer = photo.getContext('2d');
    layer.filter = 'blur(10px)';
    layer.drawImage(image, (width - image.width * scale) / 2,
      height + bleed - image.height * scale, image.width * scale, image.height * scale);
    // Gradually reveal the photograph down the page.
    const fade = layer.createLinearGradient(0, 0, 0, height);
    fade.addColorStop(0, 'transparent');
    fade.addColorStop(.31, 'transparent');
    fade.addColorStop(.64, 'rgba(0,0,0,.7)');
    fade.addColorStop(1, '#000');
    layer.filter = 'none';
    layer.globalCompositeOperation = 'destination-in';
    layer.fillStyle = fade;
    layer.fillRect(0, 0, width, height);
    ctx.drawImage(photo, 0, 0);
  }
  const shade = ctx.createLinearGradient(0, 0, 0, height);
  shade.addColorStop(0, 'rgba(26,3,14,.60)');
  shade.addColorStop(.5, 'rgba(51,11,26,.36)');
  shade.addColorStop(.85, 'rgba(46,8,22,.55)');
  shade.addColorStop(1, 'rgba(27,4,15,.76)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#ae7782';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(32, 50, width - 64, height - 100, 34);
  ctx.stroke();
}

let bookmarkArt;
async function createStoryBlob(article) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');
  if (!article.is_short && !bookmarkArt) {
    bookmarkArt = storyLoadImage('/assets/story-bookmark.svg').then(image => {
      if (!image) bookmarkArt = null;
      return image;
    });
  }
  const [cover, bookmark] = await Promise.all([
    storyLoadImage(article.image_url?.startsWith('/api/hpr?cover=')?location.origin+article.image_url:safeExternalUrl(article.image_url)),
    article.is_short ? null : bookmarkArt,
    document.fonts.ready
  ]);
  if (!article.is_short && !bookmark) throw new Error('Ayraç görseli yüklenemedi.');
  drawEditorialBackdrop(ctx, cover, canvas.width, canvas.height);

  const ivory = '#f9e9d8';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = ivory;
  ctx.strokeStyle = ivory;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(135, 136, 41, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = '44px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Ψ', 135, 138);
  ctx.textAlign = 'left';
  ctx.font = '32px Georgia, serif';
  ctx.fillText('Psikolog Beyza Nur Ömültay', 202, 136, 505);
  if (bookmark) {
    ctx.save();
    ctx.shadowColor = 'rgba(15,3,8,.50)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 8;
    ctx.drawImage(bookmark, 701, -2, 336, 533);
    ctx.restore();
  }

  ctx.textAlign = 'center';
  const title = String(article.title || '').trim();
  let titleSize = 100;
  let lines;
  do {
    ctx.font = 'italic bold ' + titleSize + 'px Georgia, serif';
    lines = storyLines(ctx, title, 900);
    if ((lines.length <= 3 && lines.every(line => ctx.measureText(line).width <= 900)) || titleSize <= 40) break;
    titleSize -= 2;
  } while (true);
  // Keep the entire headline, including unusually long titles, in its allocated band.
  const titleStep = Math.min(titleSize * 1.05, 480 / Math.max(1, lines.length));
  if (titleStep < titleSize) ctx.font = 'italic bold ' + Math.floor(titleStep * .93) + 'px Georgia, serif';
  let y = 677 - (Math.min(lines.length, 2) - 1) * titleStep / 2;
  for (const line of lines) {
    ctx.fillText(line, 540, y, 900);
    y += titleStep;
  }
  ctx.font = '33px Georgia, serif';
  y += 14;
  const summary = storyLines(ctx, article.description || article.body, 875);
  const visible = summary.slice(0, 3);
  if (summary.length > visible.length) visible[2] += '…';
  for (const line of visible) {
    ctx.fillText(line, 540, y, 875);
    y += 46;
  }

  const date = storyFormatDate(article).toLocaleUpperCase('tr-TR');
  ctx.font = '27px Georgia, serif';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '3px';
  const lineY = y + 67;
  const gap = Math.min(290, ctx.measureText(date).width / 2 + 23);
  ctx.fillText(date, 540, lineY);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.strokeStyle = '#ac7982';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(180, lineY);
  ctx.lineTo(540 - gap, lineY);
  ctx.moveTo(540 + gap, lineY);
  ctx.lineTo(900, lineY);
  ctx.stroke();

  ctx.font = 'italic 54px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#dba1ae';
  ctx.fillText('H.P.R', 974, 1800);
  return new Promise((resolve, reject) => canvas.toBlob(blob => {
    if (blob) resolve({blob, imageIncluded: !!cover});
    else reject(new Error('Hikâye görseli oluşturulamadı.'));
  }, 'image/png'));
}
function initStoryMode(){
 let current=null,opener=null,currentBlob=null,currentName='hikaye',previewUrl=null,renderId=0;
 const modal=document.createElement('div');modal.className='story-modal';modal.id='storyModal';modal.hidden=true;modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label','Tam ekran hikâye önizlemesi');
 modal.innerHTML='<div class="story-modal-backdrop" data-story-close></div><div class="story-screen-backdrop" id="storyScreenBackdrop" aria-hidden="true"></div><div class="story-modal-panel"><button class="story-close" type="button" aria-label="Hikâye önizlemesini kapat">×</button><div class="story-modal-stage"><img class="story-poster-preview" id="storyCanvasPreview" alt=""></div><p class="story-modal-status" id="storyStatus" role="status" aria-live="polite"></p><button class="story-screen-download" id="storyDownload" type="button" aria-label="Hikâye görselini indir" title="Görseli indir" disabled><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v11m0 0 4-4m-4 4-4-4"/><path d="M5 16v4h14v-4"/></svg></button></div>';
 document.body.appendChild(modal);
 const downloadBlob=(blob,name)=>{const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name+'.png';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)};
 const close=()=>{modal.hidden=true;document.body.classList.remove('story-open');currentBlob=null;renderId++;if(previewUrl){URL.revokeObjectURL(previewUrl);previewUrl=null}modal.querySelector('#storyCanvasPreview').removeAttribute('src');if(opener&&opener.isConnected)opener.focus()};
 modal.querySelector('.story-close').addEventListener('click',close);
 modal.querySelector('[data-story-close]').addEventListener('click',close);
 modal.addEventListener('keydown',event=>{
  if(event.key==='Escape'){close();return}
  if(event.key==='Tab'){const items=[...modal.querySelectorAll('button:not(:disabled)')];if(!items.length)return;const first=items[0],last=items[items.length-1];if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}}
 });
 document.addEventListener('click',async event=>{
  const cardDownload=event.target.closest('[data-story-download]');
  if(cardDownload){
   event.preventDefault();event.stopPropagation();const article=storyItems.get(cardDownload.dataset.storyDownload);if(!article)return;
   cardDownload.disabled=true;
   try{const result=await createStoryBlob(article);downloadBlob(result.blob,String(article.slug||'hikaye').replace(/[^a-z0-9-]/gi,'-'))}
   catch(error){cardDownload.title='Görsel oluşturulamadı'}
   finally{if(cardDownload.isConnected)cardDownload.disabled=false}
   return
  }
  const button=event.target.closest('[data-story-open]');if(!button)return;
  event.preventDefault();event.stopPropagation();const article=storyItems.get(button.dataset.storyOpen);if(!article)return;
  opener=button;current=article;currentBlob=null;const task=++renderId;currentName=String(article.slug||'hikaye').replace(/[^a-z0-9-]/gi,'-');
  const status=modal.querySelector('#storyStatus'),download=modal.querySelector('#storyDownload'),preview=modal.querySelector('#storyCanvasPreview'),backdrop=modal.querySelector('#storyScreenBackdrop');
  const image=article.image_url?.startsWith('/api/hpr?cover=')?location.origin+article.image_url:safeExternalUrl(article.image_url);
  backdrop.style.setProperty('--story-modal-bg',image?'url('+JSON.stringify(image)+')':'none');
  status.textContent='9:16 hikâye tasarımı hazırlanıyor…';download.disabled=true;modal.hidden=false;document.body.classList.add('story-open');modal.querySelector('.story-close').focus();
  createStoryBlob(article).then(result=>{
   if(task!==renderId||modal.hidden)return;
   currentBlob=result.blob;previewUrl=URL.createObjectURL(result.blob);preview.src=previewUrl;preview.alt=article.title+' başlıklı 1080 × 1920 tam ekran hikâye kartı';
   download.disabled=false;status.textContent=result.imageIncluded?'Görsel hazır. Sağ alttaki simgeyle PNG olarak kaydedebilirsin.':'Kapak görseli alınamadı; tasarım bulanık bordo arka planla hazırlandı.'
  }).catch(()=>{if(task===renderId&&!modal.hidden)status.textContent='Hikâye görseli hazırlanamadı. Tekrar deneyebilirsin.'})
 });
 modal.querySelector('#storyDownload').addEventListener('click',()=>{
  if(!currentBlob)return;
  downloadBlob(currentBlob,currentName);
  modal.querySelector('#storyStatus').textContent='Hikâye PNG görseli indirildi.'
 });
}
function initAdminBar(){const bar=$('.adminbar');if(!bar)return;let last=window.scrollY,frame=0;const onScroll=()=>{if(frame)return;frame=requestAnimationFrame(()=>{const y=window.scrollY,down=y>last;bar.classList.toggle('adminbar-hidden',down&&y>80);bar.classList.toggle('adminbar-visible',!down||y<=80);last=y;frame=0})};bar.classList.add('adminbar-visible');window.addEventListener('scroll',onScroll,{passive:true})}
function initParallax(){const scene=$('.parallax-scene');if(!scene||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;const objects=scene.querySelectorAll('[data-depth]');let frame=0;const update=()=>{frame=0;const main=$('main'),scroll=Math.max(0,window.scrollY-main.offsetTop);objects.forEach(item=>{const depth=Number(item.dataset.depth)||.5;item.style.setProperty('--parallax-y',(scroll*(1-depth)).toFixed(1)+'px')})};window.addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(update)},{passive:true});update()}
async function protectedCover(current,file){
  if(!file && (!current || current.startsWith('hpr-cover/')))return current;
  let blob=file;
  if(!blob){
    const src=safeExternalUrl(current) || (/^data:image\//.test(current)?current:'');
    if(!src)throw new Error('Kapak okunamadı');
    const response=await fetch(src);
    if(!response.ok)throw new Error('Kapak okunamadı');
    blob=await response.blob();
  }
  const extension={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/avif':'avif'}[blob.type];
  if(!extension||blob.size>5*1024*1024)throw new Error('Kapak biçimi veya boyutu uygun değil');
  const name=crypto.randomUUID()+'.'+extension;
  const {error}=await db.storage.from('note-covers').upload(name,blob,{contentType:blob.type});
  if(error)throw error;
  return 'hpr-cover/'+name;
}
async function retireOldCover(old,newUrl){
  const prefix=config.url+'/storage/v1/object/public/blog-covers/';
  if(!old.image_url?.startsWith(prefix)||old.image_url===newUrl)return;
  const address=new URL(old.image_url);
  const objectPath=decodeURIComponent(address.pathname.split('/public/blog-covers/')[1]);
  if(!objectPath||objectPath.includes('/')||profile.portrait_url?.split('?')[0]===old.image_url.split('?')[0])return;
  const {data,error}=await db.from('articles').select('image_url');
  if(error||data.some(row=>row.image_url?.split('?')[0]===old.image_url.split('?')[0]))return;
  const removed=await db.storage.from('blog-covers').remove([objectPath]);
  if(removed.error)$('#profileMsg').textContent+=' Önceki açık kapak dosyası kaldırılamadı.';
}
async function initPrivateNotes(){
  const gate=$('#hprGate');if(!gate)return;
  const status=$('#hprStatus'),lock=$('#hprLock'),cards=$('#hprCards');
  async function show(){
    const response=await fetch('/api/hpr',{cache:'no-store'});
    if(response.status===401){gate.hidden=false;lock.hidden=true;cards.replaceChildren();return}
    if(!response.ok)throw new Error();
    const rows=await response.json();gate.hidden=true;lock.hidden=false;
    const next=new URLSearchParams(location.search).get('not');
    if(next&&rows.some(item=>item.slug===next)){location.replace('/makale/'+encodeURIComponent(next));return}
    status.textContent=rows.length?'':'Henüz özel not yok.';
    cards.replaceChildren();
    for(const row of rows){
      const link=document.createElement('a'); link.className='private-card';link.href='/makale/'+encodeURIComponent(row.slug);
      const image=document.createElement('img');image.alt='';image.loading='lazy';if(row.image_url)image.src=row.image_url;
      const title=document.createElement('h2');title.textContent=row.title;
      const description=document.createElement('p');description.textContent=row.description;
      const signature=document.createElement('i');signature.textContent='H.P.R';
      link.append(image,title,description,signature);cards.append(link);
    }
  }
  gate.onsubmit=async event=>{
    event.preventDefault();status.textContent='';
    try{const response=await fetch('/api/hpr',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pin:$('#hprPin').value})});
      if(!response.ok){status.textContent='Giriş yapılamadı. Şifreyi kontrol edip tekrar deneyebilirsin.';return}
      gate.reset();await show();
    }catch{status.textContent='Özel alana şu anda ulaşılamıyor.'}
  };
  lock.onclick=async()=>{try{const result=await fetch('/api/hpr',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({logout:true})});if(!result.ok)throw new Error();location.replace('/hpr')}catch{status.textContent='Oturum kapatılamadı.'}};
  await show();
}
let pdfLibrary;
function loadScript(src){return new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=reject;document.head.append(s)})}
async function downloadWriting(article){
  const button=$('#pdfDownload'),status=$('#pdfStatus');button.disabled=true;status.textContent=' PDF hazırlanıyor…';
  try{
    const page=await fetch('/makale/'+encodeURIComponent(article.slug),{cache:'no-store'});
    if(!page.ok)throw new Error('Yazıya erişim kapalı. Sayfayı yenileyip tekrar dene.');
    const data=new DOMParser().parseFromString(await page.text(),'text/html').querySelector('#publishedArticle');
    if(!data)throw new Error('Yazı bulunamadı.');
    const post=JSON.parse(data.textContent);
    pdfLibrary??=loadScript('/assets/pdf/pdfmake.min.js').then(()=>loadScript('/assets/pdf/vfs_fonts.js')).catch(e=>{pdfLibrary=null;throw e});
    await pdfLibrary;
    const canvas=document.createElement('canvas');canvas.width=700;canvas.height=990;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#381725';ctx.fillRect(0,0,700,990);
    const image=await storyLoadImage(post.image_url);
    if(image){
      const scale=Math.max(740/image.width,1030/image.height);
      ctx.filter='blur(12px)';ctx.drawImage(image,(700-image.width*scale)/2,(990-image.height*scale)/2,image.width*scale,image.height*scale);ctx.filter='none';
      ctx.fillStyle='rgba(40,8,24,.76)';ctx.fillRect(0,0,700,990);
    }
    const items=[{text:post.title,fontSize:30,bold:true,italics:true,margin:[0,0,0,14]},
      {text:post.description||'',fontSize:15,italics:true,margin:[0,0,0,18]}, {text:post.body||'',lineHeight:1.35}];
    if(post.source_url&&safeExternalUrl(post.source_url))items.push({text:'Kaynak sayfasına gidin ↗',link:post.source_url,margin:[0,18,0,0]});
    const doc={info:{title:post.title},pageSize:'A4',pageMargins:[48,82,48,74],defaultStyle:{fontSize:12,color:'#fff1df'},
      images:{back:canvas.toDataURL('image/jpeg',.84)},
      background:()=>[{image:'back',width:596,height:843,absolutePosition:{x:0,y:0}},{canvas:[{type:'rect',x:18,y:20,w:559,h:802,r:12,lineWidth:.7,lineColor:'#b28591'}],absolutePosition:{x:0,y:0}}],
      header:{text:'Psikolog Beyza Nur Ömültay',fontSize:10,margin:[48,40,0,0]},
      footer:(page)=>({columns:[{text:String(page)},{text:'H.P.R',italics:true,bold:true,alignment:'right'}],margin:[48,15,48,0]}),content:items};
    await new Promise(resolve=>window.pdfMake.createPdf(doc).download(post.slug+'.pdf',resolve));
    status.textContent='';
  }catch(error){status.textContent=' '+(error.message||'PDF hazırlanamadı. Lütfen tekrar dene.')}finally{button.disabled=false}
}
initPrivateNotes().catch(()=>showReadError('#hprStatus'));
addEventListener('pageshow',event=>{if(event.persisted&&($('#hprGate')||$('#publishedArticle')?.textContent.includes('"visibility":"private"')))location.reload()});

})();
