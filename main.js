const $=s=>document.querySelector(s)
const filters=['Journals','Proceedings','Preprints']
function show(category){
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
  if(doi.includes('physrevapplied'))row.lastChild.insertAdjacentHTML('beforeend','<a href="https://doi.org/10.1103/9rfq-298h">Erratum ↗</a>')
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
