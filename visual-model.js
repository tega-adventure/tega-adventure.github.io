// Only question text supplies the stimulus. Answers and explanations are never read.
const words={nol:0,satu:1,sebuah:1,sebutir:1,selembar:1,dua:2,tiga:3,empat:4,lima:5,enam:6,tujuh:7,delapan:8,sembilan:9,sepuluh:10,sebelas:11,duabelas:12};
const number='(?:-?\\d+(?:[.,]\\d+)?|dua belas|sebelas|sepuluh|sembilan|delapan|tujuh|enam|lima|empat|tiga|dua|satu|sebuah|sebutir|selembar|nol)';
const num=s=>Object.hasOwn(words,String(s).replace(/\s/g,''))?words[String(s).replace(/\s/g,'')]:Number(String(s).replace(',','.'));
const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const matchNumber=(s,re)=>{const m=s.match(re);return m?num(m[1]):null;};
const labels={fraction:'Model pecahan',count:'Benda dalam soal',numberline:'Garis bilangan',shapes:'Bangun dalam soal',water:'Pengamatan air',plant:'Pengamatan tumbuhan',energy:'Rangkaian pada soal',adiksimba:'Peta pertanyaan',observe:'Pemandangan pengamatan',ecosystem:'Pengamatan lingkungan'};
export function analyzeVisual(q={}){
  const s=String(q.prompt||'').toLowerCase().replace(/\s+/g,' ').slice(0,2000),v=q.visual||{},manual=v.type&&v.type!=='auto',requested=manual?v.type:null;
  if(requested==='none')return {type:'none',reason:'Ilustrasi dinonaktifkan.'};
  let inferred=null;
  if(/\bpecahan\b|\bper(?:dua|tiga|empat|lima|enam|tujuh|delapan)\b|setengah|seper|\d+\s*\/\s*\d+|bagian sama besar/.test(s)){
    if(!manual&&(s.match(/\b\d+\s*\/\s*\d+\b/g)||[]).length>1)return {type:'none',reason:'Soal memuat beberapa pecahan. Pilih ilustrasi secara manual agar seluruh data terwakili.'};
    let n=null,d=null;const slash=s.match(/\b(\d+)\s*\/\s*(\d+)\b/),verbal=s.match(new RegExp('('+number+')\\s+per\\s+('+number+')'));
    if(slash){n=+slash[1];d=+slash[2];}
    else if(verbal){n=num(verbal[1]);d=num(verbal[2]);}
    else if(/setengah|seperdua/.test(s)){n=1;d=2;}
    else if(/seperempat/.test(s)){n=1;d=4;}
    else if(/sepertiga/.test(s)){n=1;d=3;}
    else {d=matchNumber(s,new RegExp('(?:dibagi(?: menjadi)?|terbagi(?: menjadi)?|menjadi)\\s+('+number+')\\s+bagian'));n=matchNumber(s,new RegExp('('+number+')\\s+(?:dari\\s+'+number+'\\s+)?bagian\\s+(?:diarsir|berwarna|dimakan|diambil)'));if(n===null)n=matchNumber(s,new RegExp('(?:diarsir|dimakan|diambil)\\s+('+number+')\\s+bagian'));if(n===null)n=matchNumber(s,new RegExp('('+number+')\\s+dari\\s+('+number+')\\s+bagian'));if(d===null){const of=s.match(new RegExp('('+number+')\\s+dari\\s+('+number+')\\s+bagian'));if(of){n=num(of[1]);d=num(of[2]);}}if(n===null&&/satu bagian|sebuah bagian/.test(s))n=1;}
    if(int(d,2,20)&&(n===null||int(n,0,d)))inferred={type:'fraction',denominator:d,value:n===null?0:n,partitionOnly:n===null};
    else if(!manual)return {type:'none',reason:'Data pecahan belum lengkap atau di luar model 2–20 bagian. Lengkapi soal atau pilih ilustrasi manual.'};
  }
  if(!inferred&&/garis bilangan/.test(s)){
    const range=s.match(/(?:dari\s+)?(-?\d+)\s+(?:sampai|hingga|s\.?d\.?)\s+(-?\d+)/);let start=range?+range[1]:0,end=range?+range[2]:10;
    const point=s.match(/(?:titik|posisi|bilangan)\s+([a-z]\s+)?(?:berada\s+)?(?:pada\s+)?(?:bilangan\s+)?(-?\d+)/);let value=point?+point[2]:null;
    if(int(start,-100,100)&&int(end,-100,100)&&end>start&&end-start<=20&&(value===null||int(value,start,end)))inferred={type:'numberline',start,end,value,rangeExplicit:!!range};
  }
  if(!inferred&&/persegi panjang|persegi|segitiga|lingkaran/.test(s)){
    const kind=/persegi panjang/.test(s)?'rectangle':/segitiga/.test(s)?'triangle':/lingkaran/.test(s)?'circle':'square';
    const dimension=name=>{const m=s.match(new RegExp('(?:'+name+')\\s*(?:adalah\\s+|=\\s*)?('+number+')\\s*(cm|mm|km|m)\\b'));return m&&num(m[1])>0&&num(m[1])<=1000?{value:num(m[1]),unit:m[2]}:null;};
    inferred={type:'shapes',kind,width:dimension(kind==='triangle'?'alas':kind==='square'?'sisi':'panjang'),height:dimension(kind==='triangle'?'tinggi':'lebar'),radius:dimension('jari-jari|radius')};
  }
  if(!inferred){const nouns='apel|jeruk|mangga|kelereng|bola|pensil|buku|permen|bunga|ikan|burung|kue';const hits=[...s.matchAll(new RegExp('\\b('+number+')\\s+(?:(?:buah|butir|ekor|batang|biji|lembar)\\s+)?('+nouns+')\\b','g'))];if(hits.length&&hits.length<=3&&hits.every(m=>int(num(m[1]),0,20))){inferred={type:'count',groups:hits.map(m=>({value:num(m[1]),noun:m[2]}))};}}
  // Contextual scenes show all components neutrally; the key is never consulted.
  if(!inferred&&/\bsawah\b|\bkolam\b|\bekosistem\b|\bbiotik\b|\babiotik\b|komponen lingkungan/.test(s))inferred={type:'ecosystem',scene:/\bsawah\b/.test(s)?'sawah':/\bkolam\b/.test(s)?'kolam':'lingkungan'};
  if(!inferred&&/siklus air|penguapan|mengembun|kondensasi|air.*(?:dipanaskan|menguap|membeku)|es.*(?:mencair|meleleh)/.test(s))inferred={type:'water',scene:/siklus air/.test(s)?'cycle':/mengembun|kondensasi/.test(s)?'glass':/es.*(?:mencair|meleleh)/.test(s)?'ice':/dipanaskan|menguap/.test(s)?'heat':'rain',steam:/uap|menguap|penguapan/.test(s)};
  if(!inferred&&/\bhujan\b/.test(s))inferred={type:'water',scene:'rain',steam:false};
  if(!inferred&&/tumbuhan|akar|daun|fotosintesis|bunga/.test(s))inferred={type:'plant',focus:/akar/.test(s)?'root':/daun/.test(s)?'leaf':/batang/.test(s)?'stem':null};
  if(!inferred&&/rangkaian listrik|baterai|sakelar/.test(s))inferred={type:'energy',open:/terbuka|sakelar.*(?:dibuka|terputus)/.test(s)};
  if(!inferred&&/adiksimba/.test(s))inferred={type:'adiksimba'};
  if(!manual)return inferred||{type:'none',reason:'Belum ada model ilustrasi yang cocok. Lengkapi data soal atau pilih jenis gambar secara manual.'};
  if(inferred?.type===requested){if(requested==='fraction'&&int(Number(v.value),0,inferred.denominator))inferred.value=Number(v.value);if(requested==='numberline'&&int(Number(v.value),inferred.start,inferred.end))inferred.value=Number(v.value);if(requested==='count')inferred.groups=[{value:int(Number(v.value),0,20)?Number(v.value):4,noun:inferred.groups[0].noun}];return inferred;}
  const value=int(Number(v.value),0,20)?Number(v.value):4;
  if(requested==='fraction')return {type:'fraction',denominator:8,value:Math.min(8,value)};
  if(requested==='count')return {type:'count',groups:[{value,noun:'benda'}]};
  if(requested==='numberline')return {type:'numberline',start:0,end:10,value:Math.min(10,value)};
  if(requested==='shapes')return {type:'shapes',kind:'square'};
  return Object.hasOwn(labels,requested)?{type:requested,scene:'cycle',open:false}:{type:'none',reason:'Jenis ilustrasi belum didukung.'};
}
export function renderResolvedVisual(model,interactive=true,caption=''){
  const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  if(!model||model.type==='none')return '';
  const text=(x,y,s,size=15)=>`<text x="${x}" y="${y}" text-anchor="middle" fill="#163e50" font-size="${size}" font-family="sans-serif">${e(s)}</text>`;
  let body='',range=null;const m=model;
  if(m.type==='ecosystem'){
    body='<path d="M0 0h420v135H0Z" fill="#e0f0ef"/><path d="M0 105q100-28 205 8t215-4v111H0Z" fill="#9dc989"/><path d="M0 156q140 8 230-12t190 12v64H0Z" fill="#b38d66"/><path d="M10 132q65-35 145-13t55 43q-100 30-190-3Z" fill="#87c5d8" stroke="#538ca0" stroke-width="2"/><path d="M35 142q30-8 60-1m20 10q30-8 60-2" stroke="#d7eef3" stroke-width="3" fill="none"/>';
    if(m.scene==='sawah')for(let x=32;x<180;x+=36)body+=`<path d="M${x} 110V65m0 30-13-14m13 5 12-16m-12 5-8-9" stroke="#508b45" stroke-width="3" fill="none"/><path d="M${x} 66q9-12 17-6" stroke="#c5a54b" stroke-width="4" fill="none"/>`;
    else body+='<path d="M45 115V70m0 30L30 80m15 5 15-20" stroke="#508b45" stroke-width="4" fill="none"/>';
    body+='<path d="M244 136q-22-5-18-15 5-9 23 2m58 13q22-5 18-15-5-9-23 2" fill="#82b982" stroke="#487750" stroke-width="2"/><ellipse cx="275" cy="122" rx="34" ry="20" fill="#82b982" stroke="#487750" stroke-width="2"/><ellipse cx="275" cy="103" rx="27" ry="16" fill="#82b982" stroke="#487750" stroke-width="2"/><circle cx="260" cy="91" r="8" fill="#e7f2d8" stroke="#487750"/><circle cx="290" cy="91" r="8" fill="#e7f2d8" stroke="#487750"/><circle cx="260" cy="91" r="3" fill="#263f3a"/><circle cx="290" cy="91" r="3" fill="#263f3a"/><path d="M264 108q11 6 22 0" fill="none" stroke="#487750" stroke-width="2"/><path d="M183 160l8-23 24-4 19 15-7 17Z" fill="#a7aca9" stroke="#707a79" stroke-width="2"/><path d="M340 166h8m-22 16h7m39-9h9m-30 15h9" stroke="#846544" stroke-width="2"/>';
    body+='<path d="M57 49v65m273-65-33 36m-115 97 16-20m157 23-12-22" stroke="#5b7880" stroke-width="1.5" fill="none"/>'+text(57,41,'Air')+text(330,41,'Katak')+text(176,200,'Batu')+text(360,208,'Tanah');
  }else if(m.type==='fraction'){
    const cols=Math.min(10,m.denominator),w=Math.min(56,350/cols),rows=Math.ceil(m.denominator/cols);
    for(let i=0;i<m.denominator;i++)body+=`<rect x="${(420-cols*w)/2+(i%cols)*w}" y="${rows===1?65:40+Math.floor(i/cols)*58}" width="${w-4}" height="50" rx="4" fill="${i<m.value?'#ffbc65':'#fff'}" stroke="#3d7389" stroke-width="2"/>`;
    body+=text(210,190,m.partitionOnly?`${m.denominator} bagian sama besar`:`${m.value} dari ${m.denominator} bagian sama besar`);range={min:0,max:m.denominator,value:m.value};
  }else if(m.type==='count'){
    const spacing=360/m.groups.length;
    m.groups.forEach((g,j)=>{const x=30+j*spacing,cols=Math.min(5,Math.max(1,g.value)),step=Math.min(28,(spacing-12)/cols);for(let i=0;i<g.value;i++){let cx=x+step/2+(i%cols)*step,cy=44+Math.floor(i/cols)*29;if(/apel|jeruk|mangga/.test(g.noun))body+=`<circle cx="${cx}" cy="${cy}" r="10" fill="${g.noun==='jeruk'?'#f6a33e':'#e97865'}"/><path d="M${cx} ${cy-10}q2-10 9-8" stroke="#36865b" stroke-width="3" fill="none"/>`;else if(/pensil/.test(g.noun))body+=`<path d="M${cx-5} ${cy-12}h10v19l-5 6-5-6Z" fill="#ffc75c" stroke="#54687a"/>`;else if(/buku/.test(g.noun))body+=`<rect x="${cx-9}" y="${cy-11}" width="18" height="23" rx="2" fill="#6ea6d9" stroke="#3f617b"/>`;else body+=`<circle cx="${cx}" cy="${cy}" r="10" fill="#6ba6b8"/>`;}
      body+=text(x+(spacing-12)/2,183,g.noun,13);if(g.value===0)body+=text(x+(spacing-12)/2,100,'Tidak ada benda',12);});
    if(m.groups.length===1)range={min:0,max:20,value:m.groups[0].value};
  }else if(m.type==='numberline'){
    const span=m.end-m.start;body='<path d="M25 110H395" stroke="#3c6c82" stroke-width="3"/>';
    for(let n=m.start;n<=m.end;n++){const x=30+(n-m.start)*360/span;body+=`<path d="M${x} 102v16" stroke="#3c6c82" stroke-width="2"/>`+text(x,142,n,span>12?11:14);}
    if(m.value!==null)body+=`<circle cx="${30+(m.value-m.start)*360/span}" cy="80" r="12" fill="#efa754"/>`;
    body+=text(210,195,'Amati letak bilangan');range={min:m.start,max:m.end,value:m.value??m.start};
  }else if(m.type==='shapes'){
    if(m.kind==='triangle')body='<path d="M85 160H335L210 40Z" fill="#8dcdb1" stroke="#347561" stroke-width="3"/>';
    else if(m.kind==='circle')body='<circle cx="210" cy="105" r="65" fill="#ffcd86" stroke="#986d30" stroke-width="3"/>';
    else {const ratio=m.width&&m.height&&m.width.unit===m.height.unit?m.width.value/m.height.value:1.7;const w=m.kind==='square'?125:Math.max(45,Math.min(250,125*ratio)),h=m.kind==='square'?125:Math.max(45,Math.min(125,250/ratio));body=`<rect x="${210-w/2}" y="${105-h/2}" width="${w}" height="${h}" fill="#9bc8e5" stroke="#3a6f90" stroke-width="3"/>`;}
    const dim=d=>d?`${d.value} ${d.unit}`:'';body+=text(210,205,dim(m.width)||labels.shapes);if(m.height)body+=text(370,105,dim(m.height));if(m.radius)body+='<path d="M210 105h65" stroke="#986d30" stroke-dasharray="4 3"/>'+text(240,95,dim(m.radius),12);
  }else if(m.type==='water'){
    if(m.scene==='heat')body='<rect x="130" y="70" width="160" height="80" rx="12" fill="#b8d9e5" stroke="#3c718c" stroke-width="4"/><path d="M137 98h146v42H137" fill="#71bfdc"/><path d="M178 180q-12-15 5-32 5 15 12 18 12-20 20-20 18 23 0 34Z" fill="#ffb356"/>'+(m.steam?'<path d="M175 55q-10-15 0-30m45 30q-10-15 0-30m40 30q-10-15 0-30" fill="none" stroke="#79a5b9" stroke-width="4"/>':'');
    else if(m.scene==='ice')body='<path d="M95 155q110 48 230 0" stroke="#6fb6d3" stroke-width="9" fill="none"/><path d="M150 70h65v65h-65Z" fill="#bce7ef" stroke="#5294b2" stroke-width="3"/><path d="M215 85h55v55h-55Z" fill="#d8f3f7" stroke="#5294b2" stroke-width="3"/>';
    else if(m.scene==='glass')body='<path d="M140 45h140l-18 125H158Z" fill="#d9edf3" stroke="#628da3" stroke-width="4"/><path d="M150 100h120l-10 63H160Z" fill="#a7dce8"/><path d="M130 90q-12 16 0 18 12-2 0-18m160 30q-12 16 0 18 12-2 0-18" fill="#6cb8d5"/>';
    else body='<circle cx="62" cy="50" r="24" fill="#ffd16f"/><path d="M235 65q-20-45 15-35 20-30 40 0 45-10 35 35Z" fill="#fff" stroke="#8bb9ce" stroke-width="3"/><path d="M0 180q60-25 120 0t120 0t180 0v40H0" fill="#72bfdd"/><path d="M265 90v50m25-50v50m25-50v50" stroke="#63a5c2" stroke-width="4"/>'+(m.scene==='cycle'?'<path d="M125 160V75m-10 12 10-12 10 12" fill="none" stroke="#438ba8" stroke-width="4"/>':'');
    body+=text(210,205,'Amati kondisi yang disebutkan dalam soal',13);
  }else if(m.type==='plant'){
    body='<path d="M0 155H420V220H0" fill="#c9a17b"/><path d="M210 155V60M210 110Q125 60 145 118Q180 137 210 110M210 95Q295 45 275 110Q240 125 210 95" fill="#80c48e" stroke="#3d865b" stroke-width="6"/><path d="M210 155l-35 35m35-35 35 35m-35-35v40" stroke="#845b3d" stroke-width="6"/>';
    const y=m.focus==='root'?177:m.focus==='leaf'?102:m.focus==='stem'?136:null;if(y)body+=`<ellipse cx="210" cy="${y}" rx="${m.focus==='leaf'?85:45}" ry="${m.focus==='leaf'?35:24}" fill="none" stroke="#e6a747" stroke-width="3" stroke-dasharray="6 4"/>`;
  }else if(m.type==='energy')body='<path d="M90 125V50H330V165H90v-20" fill="none" stroke="#4c7890" stroke-width="5"/><path d="M70 125h40m-30 18h20" stroke="#40536b" stroke-width="5"/><circle cx="330" cy="60" r="24" fill="#e5d9af" stroke="#a8812f" stroke-width="3"/>'+(m.open?'<path d="M175 165h65" stroke="#eaf5f5" stroke-width="10"/><path d="M175 165l50-30" stroke="#4c7890" stroke-width="5"/>':'');
  else if(m.type==='adiksimba'){
    ['Apa','Di mana','Kapan','Siapa','Mengapa','Bagaimana'].forEach((w,i)=>{const x=80+(i%3)*130,y=i<3?65:150;body+=`<rect x="${x-55}" y="${y-20}" width="110" height="40" rx="16" fill="#fff" stroke="#75a7b9"/>`+text(x,y+5,w);});
  }else if(m.type==='observe')body='<circle cx="330" cy="45" r="24" fill="#ffd16f"/><path d="M0 180 100 60l110 120 75-80 135 80v40H0" fill="#94c5ad"/>';
  if(!body)return '';
  const title=caption||(m.type==='ecosystem'?'Lingkungan '+(m.scene==='sawah'?'sawah':m.scene==='kolam'?'kolam':'sekitar'):labels[m.type])||'Ilustrasi soal';
  return `<figure class="rv-visual" data-rv-type="${e(m.type)}" data-rv-config="${e(JSON.stringify(m))}"><svg viewBox="0 0 420 220" role="img" aria-label="${e(title)}">${body}</svg><figcaption>${e(title)}</figcaption>${interactive&&range?`<label class="rv-slider">Eksplorasi gambar <input type="range" min="${range.min}" max="${range.max}" value="${range.value}" data-rv-range="${e(m.type)}" aria-label="Ubah simulasi ${e(labels[m.type])}"></label>`:''}<small>Model pendamping dari informasi dalam soal. Perubahan slider hanya untuk eksplorasi.</small></figure>`;
}
export function renderVisual(q,interactive=true){return renderResolvedVisual(analyzeVisual(q),interactive,q.visual?.type==='auto'||!q.visual?.type?'':q.visual?.caption||'');}
