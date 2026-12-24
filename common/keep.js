'use strict'
// Keep the chosen conditions in the address. A reload, another language and a copied link then open the same view.
// An entry is the id of a control or a radio group, or [name, read, write] for a choice without one.
function keepView(entries,shared){
 const query=new URLSearchParams(location.search)
 const control=id=>{
  const el=document.getElementById(id),radios=[...el.querySelectorAll('input[type=radio]')]
  if(radios.length)return [id,()=>radios.find(r=>r.checked)?.value,v=>{const to=radios.find(r=>r.value===v);if(to)to.checked=true}]
  if(el.type==='checkbox')return [id,()=>el.checked?'1':'0',v=>{el.checked=v==='1'}]
  // A value that the control does not offer or accept leaves it as it was.
  return [id,()=>el.value,v=>{const was=el.value;el.value=v;if(el.value!==v||!el.checkValidity()||el.selectedOptions?.[0].disabled)el.value=was}]
 }
 const kept=entries.map(e=>typeof e==='string'?control(e):e).map(([name,read,write])=>{
  const usual=String(read()),asked=query.get(name)
  if(asked!==null)write(asked)
  return [name,read,usual]
 })
 function save(){
  const url=new URL(location.href)
  for(const to of [url,shared])if(to)for(const [name,read,usual] of kept){
   const now=String(read())
   if(now===usual)to.searchParams.delete(name);else to.searchParams.set(name,now)
  }
  if(url.href!==location.href)try{history.replaceState(history.state,'',url)}catch{}
 }
 // Safari allows a hundred changes of the address in half a minute, so a dragged slider is saved once it rests.
 let wait
 for(const event of ['input','change','click'])document.addEventListener(event,()=>{clearTimeout(wait);wait=setTimeout(save,200)})
}
if(typeof module!=='undefined')module.exports=keepView
