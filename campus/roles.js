;(() => {
 const role=new URLSearchParams(location.search).get('role')
 const main=document.querySelector('main')
 if(!window.Lighting)return
 const hint='합성 데이터 · 화면 구분은 실제 접근 권한이 아닙니다. 장치 연결과 외부 전송이 없습니다.'
 const style=document.createElement('style')
 style.textContent=`
 .brief{max-width:660px;margin:auto;padding:18px 4%}
 .brief section{padding:22px;margin:16px 0}
 .brief button,.brief select{min-height:54px;font-size:17px}
 .brief button{width:100%;margin-top:10px;font-weight:650}
 .brief button.primary{background:#095e58;color:white}
 .brief small,.demoNote{color:#47606a;font-size:13px}
 .brief h1{font-size:30px;margin:20px 0 6px}
 .brief strong{font-size:28px;display:block;color:#075e58}
 .brief summary{padding:14px 0;font-weight:650;cursor:pointer}
 .brief output{display:block;background:#e5f3ef;border-radius:8px;padding:14px;margin:14px 0}
 .brief select{width:100%}
 .brief .pair{display:grid;grid-template-columns:1fr 1fr;gap:12px}
 .brief .pair>*{min-width:0}
 .brief .pair label{display:block}
 .brief .actions{position:sticky;bottom:0;background:white;padding-bottom:max(10px,env(safe-area-inset-bottom))}
 .brief.owner{max-width:1080px}
 .brief.owner table{min-width:0;width:100%}
 .brief.owner svg{display:block;width:100%}
 @media(min-width:900px){.owner .report{display:grid;grid-template-columns:2fr 1fr;gap:16px}}
 body.staff #review,body.staff #role{display:none}
 #favorite{margin:8px 0;min-height:44px;width:100%}`
 document.head.append(style)
 function screen(name,body){
   onresize=null
   main.className='brief '+role
   main.innerHTML='<header><b>Aetherion　/　조명</b><small>모의 화면</small></header><h1>'+name+'</h1><small>'+hint+'</small>'+body
   document.title=name+' · Aetherion'
 }
 if(role==='guest'){
   screen('방문 공간 조명',`<section><h2>라운지 · 창가</h2><p>가입 없이 이 공간의 밝기 조정을 요청해 보세요. 다른 이용자와 함께 쓰는 조명입니다.</p>
   <div id="preview"></div><label>희망 밝기<select id="wish"><option>조금 더 밝게</option><option>조금 더 어둡게</option></select></label>
   <output id="reply" role="status">15분간 요청 · 개인정보 입력 없음</output>
   <button class="primary" id="ask">밝기 조정 요청</button></section><small>이 페이지에서만 연습할 수 있습니다. 창을 닫으면 기록이 사라집니다.</small>`)
   function preview(){
     const v=$('wish').selectedIndex?35:75
     $('preview').innerHTML='<svg viewBox="0 0 320 136" style="width:100%;display:block" role="img" aria-label="현재 55퍼센트와 요청 '+v+'퍼센트 비교">'+[55,v].map((p,i)=>`<g transform="translate(${i*162},0)"><rect width="158" height="136" rx="9" fill="#234358"/><path d="M58 15H100L148 104H10Z" fill="#ffe7a1" opacity="${p/100}"/><path d="M56 15H102" stroke="#fff3bb" stroke-width="6"/><path d="M23 86H135M37 86V104M121 86V104" stroke="#162f41" stroke-width="5"/><text x="79" y="124" fill="white" font-size="14" text-anchor="middle">${i?'요청':'현재'} ${p}%</text></g>`).join('')+'</svg>'
   }
   $('wish').onchange=preview;preview()
   $('ask').onclick=()=>{
     const sent=$('wish').disabled=!$('wish').disabled
     $('reply').textContent=sent?'모의 접수 · '+$('wish').value+' · 15분':'요청을 취소했습니다.'
     $('ask').textContent=sent?'요청 취소':'밝기 조정 요청'
   }
   return
 }
 if(role==='owner'){
   const r=sim({hourly:true,outage:true,unknown:true})
   const peak=Math.max(...r.hours.flat())
   const bars=r.hours.map(([base,v],i)=>`<rect x="${i*14}" width="10" y="${132-120*v/peak}" height="${120*v/peak}" fill="#09746a"/><path d="M${i*14} ${132-120*base/peak}h14" stroke="#805121" stroke-width="2"/>${i%4?'':'<text x="'+i*14+'" y="151">'+i+'시</text>'}`).join('')
   screen('조명 에너지 요약',`<p>20층 · 19,200등 · 합성 하루 · 읽기 전용</p>
   <div class="report"><section><h2>하루 추정 전력량</h2><strong>${fmt(r.kwh)} kWh</strong>
   <p>시간 예약 기준 ${fmt(r.baselineKwh)} kWh</p>
   <svg role="img" aria-label="24시간 평균 전력 비교. 아래 표에서 시간별 수치를 확인하세요." viewBox="-2 0 345 158" font-size="12">${bars}</svg>
   <small>청록 막대　재실·일광 정책　 /　갈색 선　예약<br>시간 평균 전력 · 눈금 상한 ${fmt(peak,0)} kW</small>
   <details><summary>시간별 전력표 보기</summary><table><thead><tr><th>시각</th><th>정책 kW</th><th>예약 kW</th></tr></thead><tbody>${r.hours.map(([b,v],i)=>'<tr><td>'+i+'시</td><td>'+fmt(v)+'</td><td>'+fmt(b)+'</td></tr>').join('')}</tbody></table></details></section>
   <section><h2>미해결 장애 · 2유형</h2><p>14시 기준 · 각 층 A1</p><strong>${r.offline}등</strong>통신 끊김 · 직전 출력 유지<hr><strong>${r.unknown}등</strong>재실 미상 · 소등 보류<p>두 범위는 겹칩니다. 장애가 포함된 전력 차이는 절감 실적이 아닙니다.</p></section></div>`)
   return
 }
 if(role==='field'){
   screen('현장 단건 점검',`<section><div class="pair"><label>층<select id="site">${range(20).map(i=>opt(i+1,i+1+'층')).join('')}</select></label><label>구역<select id="area">${range(20).map(i=>opt(i,zone(i))).join('')}</select></label></div>
   <p>14시 · 재실 및 일광 자동 조절</p><div id="reading"></div><output id="result" role="status"></output>
   <div class="actions"><button class="primary" id="check"></button><button id="back">점검 취소</button></div></section>`)
   function inspect(state){
     const id=+$('area').value
     const r=sim({floor:+$('site').value,zone:id,outage:true,unknown:true})
     const q=r.zones[id]
     const count=r.lights.filter((l,i)=>l.offline&&Math.floor(i/240)*5+Math.floor(i%40/8)===id).length
     $('reading').innerHTML='<strong>'+fmt(q.watts)+' W</strong>'+q.reason+'<p>통신 끊김 '+count+' / 48등 · 일광 '+q.daylight+'%p</p>'
     $('site').disabled=$('area').disabled=state===1
     $('result').textContent=['점검 전 · 한 구역을 선택하세요.','점검 중 · 표시된 상태를 확인하세요.','확인 기록 완료 · 장애 상태는 변경되지 않습니다.','점검을 취소했습니다.'][state]
     $('check').textContent=state===1?'확인 기록 남기기':'이 구역 점검 시작'
     $('back').hidden=!state
     $('back').textContent=state===2?'기록 되돌리기':'점검 취소'
     if(state===3)$('back').hidden=true
     $('check').onclick=()=>inspect(state===1?2:1)
   }
   $('site').onchange=$('area').onchange=()=>inspect(0)
   $('back').onclick=()=>inspect(3)
   inspect(0)
   return
 }
 main.querySelector('header').insertAdjacentHTML('afterend','<small class="demoNote">'+hint+'</small>')
 if(role==='staff'){
   document.body.classList.add('staff')
   $('role').click()
   $('mobile').insertAdjacentHTML('afterend','<button id="favorite">현재 자리와 밝기 기억하기</button><small id="saved" role="status">이 탭에서만 기억합니다.</small>')
   let saved
   $('favorite').onclick=()=>{
     if(!saved){
       saved=[$('myfloor').value,z,$('level').value,$('minutes').value]
       $('favorite').textContent='저장한 자리와 밝기 불러오기'
       $('saved').textContent=saved[0]+'층 '+zone(z)+' · '+saved[2]+'% · '+saved[3]+'분 저장됨'
     }else{
       $('floor').value=$('myfloor').value=saved[0];z=saved[1];$('myzone').value=z
       $('level').value=saved[2];$('minutes').value=saved[3];reset()
       $('saved').textContent='저장한 설정을 불러왔습니다. 요청 전 확인하세요.'
     }
   }
   $('send').addEventListener('click',()=>{$('favorite').disabled=true;$('cancel').focus()})
   $('cancel').addEventListener('click',()=>{$('favorite').disabled=false})
 }
})()

if(new URLSearchParams(location.search).get('role')==='field'){
 const link=document.createElement('a')
 link.href='fleet.html?view=field'
 link.textContent='3개 동 장애 조회'
 link.style.cssText='display:inline-flex;align-items:center;min-height:44px;color:#06665c;font-weight:650'
 document.querySelector('header')?.append(link)
}
