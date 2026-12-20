const $=s=>document.querySelector(s)
const filters=['Journals','Proceedings','Preprints']
let activeCategory
function show(category){
 activeCategory=category
 $('.filters').replaceChildren();$('#list').replaceChildren()
 for(let k of filters){
  let b=document.createElement('button');b.textContent=k+' ('+papers.filter(p=>p[1]===k).length+')'
  b.setAttribute('aria-pressed',category===k);b.onclick=()=>show(k);$('.filters').append(b)
 }
 papers.forEach(([year,kind,title,venue,doi,authors],i)=>{
  if(category!==kind)return
  let row=document.createElement('details')
  row.innerHTML='<summary><time></time><span></span><small></small></summary><p></p><p><a>DOI ↗</a><button>Download BibTeX</button></p>'
  ;[year,title,venue,authors.join(', ')].forEach((item,n)=>row.querySelectorAll('time,span,small,p')[n].textContent=item)
  row.querySelector('a').href='https://doi.org/'+doi
  if(doi.toLowerCase()==='10.1103/physrevapplied.23.064027')row.lastChild.insertAdjacentHTML('beforeend','<a href="https://doi.org/10.1103/9rfq-298h">Erratum ↗</a>')
  row.querySelector('button').onclick=()=>{
   let tag=kind==='Proceedings'?'inproceedings':kind==='Preprints'?'misc':'article'
   let key='Assogna'+year+'_'+i
   let data='@'+tag+'{'+key+',\n  title = {{'+title+'}},\n  author = {'+authors.join(' and ')+'},\n  year = {'+year+'},\n  '+({article:'journal',inproceedings:'booktitle',misc:'howpublished'})[tag]+' = {'+venue.replaceAll('&','\\&')+'},\n  doi = {'+doi+'}\n}'
   let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/plain'}));a.download=key+'.bib';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
  }
  $('#list').append(row)
 })
}
show(filters[0])

// Keep the curated bibliography available while checking new Crossref deposits.
const orcid='0009-0008-8141-3443'
const norm=value=>value.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'')
const colleagues=new Set(papers.flatMap(p=>p[5]).filter(a=>!a.includes('Assogna')).map(norm))
function clean(value){
 return String(value||'').replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/&#x0*27;|&#39;|&apos;/gi,"'").replace(/\s+/g,' ').trim()
}
function identify(work){
 const kind={'journal-article':'Journals','proceedings-article':'Proceedings','posted-content':'Preprints'}[work.type]
 const year=work.published?.['date-parts']?.[0]?.[0],doi=clean(work.DOI),title=clean(work.title?.[0])
 if(!kind||!Number.isInteger(year)||year<2026||!/^10\.\d{4,9}\/\S+$/.test(doi)||!title||/^(correction|erratum|retraction|corrigendum|withdrawn|publisher.s note)/i.test(title))return
 const authors=work.author||[],names=authors.map(a=>clean([a.given,a.family].filter(Boolean).join(' ')||a.name)).filter(Boolean)
 const match=authors.some(a=>{
  if(a.ORCID)return a.ORCID.split('/').pop()===orcid
  if(norm(clean(a.family))!=='assogna'||norm(clean(a.given))!=='luca')return false
  return a.affiliation?.some(x=>/aquila|\bdesy\b|elektronen.synchrotron/i.test(clean(x.name)))||names.some(n=>colleagues.has(norm(n)))
 })
 if(match&&names.length)return [year,kind,title,clean(work['container-title']?.[0]||work.publisher||kind),doi,names]
}
function merge(works){
 const additions=[]
 for(const item of works.map(identify).filter(Boolean).sort((a,b)=>filters.indexOf(a[1])-filters.indexOf(b[1]))){
  if(papers.some(p=>p[4].toLowerCase()===item[4].toLowerCase()))continue
  const duplicate=papers.find(p=>norm(p[2])===norm(item[2]))
  if(duplicate){
   if(duplicate[1]!=='Preprints'||item[1]!=='Journals')continue
   papers.splice(papers.indexOf(duplicate),1)
  }
  papers.push(item);additions.push(item)
 }
 if(!additions.length)return
 const opened=[...document.querySelectorAll('#list details[open]')].map(d=>d.querySelector('a').href)
 papers.sort((a,b)=>b[0]-a[0])
 show(activeCategory)
 document.querySelectorAll('#list details').forEach(d=>d.open=opened.includes(d.querySelector('a').href))
}
async function refresh(){
 const key='luca-crossref-v1'
 let previous=[]
 try{
  const cache=JSON.parse(localStorage.getItem(key))
  if(cache){previous=cache.items;merge(previous);if(Date.now()-cache.time<86400000)return}
 }catch{}
 try{
  const url=new URL('https://api.crossref.org/works')
  url.search=new URLSearchParams({'query.author':'Luca Assogna',filter:'from-pub-date:2026-01-01',rows:100,select:'DOI,title,author,container-title,published,type'})
  const response=await fetch(url,{referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)})
  if(!response.ok)return
  const items=(await response.json()).message.items.filter(identify)
  const combined=[...new Map([...previous,...items].map(w=>[w.DOI,w])).values()]
  merge(combined)
  localStorage.setItem(key,JSON.stringify({time:Date.now(),items:combined}))
 }catch{/* The local bibliography remains usable offline. */}
}
refresh()
