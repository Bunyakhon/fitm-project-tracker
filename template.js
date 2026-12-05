/* Blank project tracker template; all writes secured by Supabase RLS. */
(() => {
'use strict';
const db=window.supabase?.createClient('https://epqbivhfjdnmcwivogah.supabase.co','sb_publishable_zoBBu3ha4ICyFIK6znarhA_xQpuxmeU');
const P='tracker_custom_projects', W='tracker_custom_weeks', T='tracker_custom_tasks';
const E='tracker_custom_evidence', C='tracker_custom_comments', BUCKET='fitm-evidence';
const MAX_IMAGE_BYTES=5*1024*1024;
const ALLOWED_IMAGE_TYPES={ 'image/jpeg':'jpg', 'image/png':'png', 'image/webp':'webp' };
let evidence=[],signedEvidence=new Map(),evidenceError=false;
let comments;
 // Keep the native picker outside the task cards: visibility/realtime refreshes replace
 // #tasks.innerHTML, so an input inside a card can disappear before its change event.
 const evidencePicker=document.createElement('input');
 evidencePicker.type='file';evidencePicker.accept='image/jpeg,image/png,image/webp';
 evidencePicker.multiple=true;evidencePicker.hidden=true;
 document.body.append(evidencePicker);
 let evidenceSelection=null;
 const evidenceUploadFeedback=new Map();
let passwordFlow=/(?:[?&#])type=(?:invite|recovery)(?:&|$)/.test(location.hash + location.search);
const labels={not_started:'ยังไม่เริ่ม',in_progress:'กำลังดำเนินการ',completed:'เสร็จแล้ว'};
const $=id=>document.getElementById(id);
const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const accepted=result=>{if(result.error)throw new Error(result.error.message);return result.data;};
const affected=result=>{const rows=accepted(result);if(!rows?.length)throw new Error('ไม่พบข้อมูลหรือไม่มีสิทธิ์แก้ไข');return rows[0];};
const completed=rows=>rows.filter(r=>r.status==='completed').length;
const percent=rows=>rows.length?Math.round(completed(rows)*100/rows.length):0;
let projects=[],weeks=[],tasks=[],projectId=new URLSearchParams(location.search).get('project')||'',weekId='';
let user=null,editor=false,ready=false,busy=false,editingProject=false,editingWeek='',editingTask='';
let request=0,reloadHandle;
 const openTaskIds=new Set(), noteDrafts=new Map();
 let renderedEditorId=null;
const currentProject=()=>projects.find(p=>p.id===projectId);
const currentWeek=()=>weeks.find(w=>w.id===weekId);
const perWeek=id=>tasks.filter(t=>t.week_id===id);
const canEdit=()=>Boolean(ready&&user&&editor&&!busy);
const tell=(message,error=false)=>{$('feedback').textContent=message;$('feedback').classList.toggle('error',error);};
const ensure=()=>{if(!canEdit())throw new Error('บัญชีของคุณยังไม่ได้รับสิทธิ์ Editor');};
function permissions(){
 const on=canEdit(),hasProject=Boolean(currentProject()),hasWeek=Boolean(currentWeek());
 for(const [id,ok] of [
 ['toggleProject',on],['renameProject',on&&hasProject],['addWeek',on&&hasProject],
 ['addTenWeeks',on&&hasProject&&weeks.length<(currentProject()?.planned_weeks||0)],['editWeek',on&&hasWeek],
 ['deleteWeek',on&&hasWeek],['addTask',on&&hasWeek]
 ])$(id).disabled=!ok;
 $('weekEvidenceManage').disabled=!(on&&hasWeek);
 $('weekEvidenceAccess').textContent=!ready?'กำลังโหลดข้อมูลหรือเชื่อมต่อไม่สำเร็จ':!user?'เข้าสู่ระบบด้วยบัญชี Editor เพื่อเลือกลบรูปหลายรูป':!editor?'บัญชีนี้เป็น Viewer · เฉพาะ Editor ที่ลบรูปได้':busy?'กำลังดำเนินการ กรุณารอสักครู่':!hasWeek?'เลือกสัปดาห์เพื่อจัดการรูป':'เลือกลบหลายรูปหรือลบทั้งหมดเฉพาะสัปดาห์นี้ได้';
 if(!(user&&editor)&&$('weekEvidenceDialog').open&&!galleryDeleting)$('weekEvidenceDialog').close();
 $('loginForm').hidden=Boolean(user);$('signedIn').hidden=!user;
 $('passwordForm').hidden=!(user&&passwordFlow);
 $('togglePassword').hidden=!user;
 $('whoami').textContent=user?.email||'';
 $('editorRole').textContent=user?(editor?'· Editor · แก้ไขข้อมูลส่วนกลางได้':'· Viewer · ยังไม่ได้รับสิทธิ์แก้ไข'):'';
}
function renderProjects(){
 const select=$('projectSelect');
 select.innerHTML=projects.length?projects.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+(p.slug==='coopconnect-original'?' · ขอบเขตต้นฉบับ':'')+'</option>').join(''):'<option value="">ยังไม่มีโปรเจกต์</option>';
 select.value=projectId||'';
 $('projectSummary').textContent=currentProject()?
 (currentProject().description||'ยังไม่ระบุคำอธิบาย')+' · '+weeks.length+' / '+(currentProject().planned_weeks||0)+' สัปดาห์ · '+tasks.length+' ข้อ'
 :'ยังไม่มีโปรเจกต์ · ผู้ได้รับสิทธิ์ Editor สามารถสร้างโปรเจกต์ใหม่จาก Template นี้ได้';
}
function renderStats(){
 const total=tasks.length;
 const notStartedCount=tasks.filter(t=>t.status==='not_started').length;
 const inProgressCount=tasks.filter(t=>t.status==='in_progress').length;
 const completedCount=completed(tasks);
 const overall=percent(tasks);
 $('weekCount').textContent=weeks.length;
 $('totalCount').textContent=total;
 $('notStarted').textContent=notStartedCount;
 $('inProgress').textContent=inProgressCount;
 $('completed').textContent=completedCount;
 $('overallProgress').textContent=overall+'%';

 // Use exact ratios for the donut segments so the angles always add up to 100%.
 const fraction=count=>total?count*100/total:0;
 const donePercent=fraction(completedCount);
 const doingPercent=fraction(inProgressCount);
 const donut=$('projectDonut');
 donut.style.setProperty('--donut-done',donePercent+'%');
 donut.style.setProperty('--donut-doing-end',(donePercent+doingPercent)+'%');
 donut.setAttribute('aria-label',
   'ทั้งหมด '+total+' งาน เสร็จแล้ว '+completedCount+' งาน ('+overall+'%) กำลังดำเนินการ '+
   inProgressCount+' งาน ยังไม่เริ่ม '+notStartedCount+' งาน');
 $('projectDonutPercent').textContent=overall+'%';
 $('projectDonutCount').textContent='เสร็จแล้ว '+completedCount+' จาก '+total+' งาน';
 $('chartTotalTasks').textContent=total;
 for(const [labelId,barId,count] of [
   ['chartNotStarted','barNotStarted',notStartedCount],
   ['chartInProgress','barInProgress',inProgressCount],
   ['chartCompleted','barCompleted',completedCount]
 ]){
   const ratio=fraction(count);
   $(labelId).textContent=count+' งาน · '+Math.round(ratio)+'%';
   $(barId).style.width=ratio+'%';
 }
 // Weekly chart follows the selected project's weeks and the current task statuses.
 $('weeklyProgressChart').innerHTML=weeks.length?weeks.map(w=>{
   const list=perWeek(w.id);
   const rate=percent(list);
   return '<div class="weekly-chart-row" role="listitem">'+
     '<div class="weekly-chart-meta"><div class="weekly-chart-name">'+
       '<span class="weekly-chart-number">'+w.position+'</span>'+
       '<strong title="'+esc(w.title)+'">'+esc(w.title)+'</strong></div>'+
       '<span class="weekly-chart-rate">'+rate+'%</span></div>'+
     '<div class="weekly-chart-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+rate+
       '" aria-label="'+esc('สัปดาห์ที่ '+w.position+' '+w.title)+'">'+
       '<span style="width:'+rate+'%"></span></div>'+
     '<div class="weekly-chart-count">เสร็จแล้ว '+completed(list)+' / '+list.length+' งาน</div></div>';
 }).join(''):'<p class="weekly-empty">โปรเจกต์นี้ยังไม่มีสัปดาห์</p>';
}
function renderWeeks(){
 $('weeks').innerHTML=weeks.length?weeks.map(w=>{
  const list=perWeek(w.id),rate=percent(list);
  return '<button type="button" class="week '+(w.id===weekId?'active':'')+'" data-week="'+esc(w.id)+'" aria-pressed="'+(w.id===weekId)+'">'+
  '<span class="small">สัปดาห์ที่ '+w.position+' · '+list.length+' ข้อ</span><strong>'+esc(w.title)+'</strong>'+
  '<div class="mini"><span style="width:'+rate+'%"></span></div>'+
  '<span class="small">เสร็จแล้ว '+completed(list)+'/'+list.length+' · '+rate+'%</span></button>';
 }).join(''):'<div class="empty">ยังไม่มีสัปดาห์ · กดเพิ่มสัปดาห์เพื่อเริ่ม</div>';
}
function renderFilters(){
 const filter=$('roleFilter'),old=filter.value;
 const roles=[...new Set(perWeek(weekId).map(t=>t.role).filter(Boolean))].sort();
 filter.innerHTML='<option value="all">ทุกบทบาท</option>'+roles.map(role=>'<option value="'+esc(role)+'">'+esc(role)+'</option>').join('');
 filter.value=roles.includes(old)?old:'all';
}

function evidenceMarkup(t){
  const rows=evidence.filter(row=>row.task_id===t.id);
  const count=rows.length;
  const listing=rows.map(row=>{
    const url=signedEvidence.get(row.id);
    if(!url) return '<div class="evidence-item"><p>ไม่สามารถเปิดภาพนี้ได้</p></div>';
    return '<div class="evidence-item">'+
      '<a class="evidence-preview" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer" title="เปิดรูปขนาดเต็ม">'+
      '<img src="'+esc(url)+'" alt="'+esc(row.caption||row.file_name)+'" loading="lazy"></a>'+
      '<p class="evidence-caption">'+esc(row.caption||row.file_name)+'</p><div class="evidence-actions"><a class="btn evidence-view" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">ดูภาพเต็ม</a>'+
      (canEdit()?'<button type="button" class="btn danger" data-delete-evidence="'+esc(row.id)+'">ลบรูป</button>':'')+
    '</div></div>';
  }).join('');
  return '<section class="task-evidence"><h4>รูปภาพหลักฐาน ('+count+')</h4>'+
     (evidenceError?'<p class="evidence-note">ไม่สามารถโหลดรายการรูปหลักฐานได้ กรุณาลองรีเฟรช</p>':count?'<div class="evidence-grid">'+listing+'</div>':'<p class="evidence-empty">ยังไม่มีรูปภาพหลักฐาน</p>')+
    (user&&editor?'<div class="evidence-upload"><h5>เพิ่มรูปหลักฐาน</h5><p class="evidence-note">JPG / PNG / WebP · รูปละไม่เกิน 5 MB · เลือกได้หลายรูป</p>'+
      '<button type="button" class="btn" data-evidence-choose="'+esc(t.id)+'"'+(canEdit()?'':' disabled')+'>เลือกไฟล์รูปภาพ</button>'+
      '<p class="evidence-note" id="evidence-upload-status-'+esc(t.id)+'" role="status" aria-live="polite">'+esc(evidenceUploadFeedback.get(t.id)||'รูปจะถูกอัปโหลดทันทีเมื่อเลือกไฟล์')+'</p></div>':'')+
  '</section>';
}
function card(t){
 const attr=canEdit()?'':' disabled';
 const preventDelete=Boolean(t.source_key)||!canEdit()?' disabled':'';
 const options=Object.entries(labels).map(([value,label])=>'<option value="'+value+'"'+(t.status===value?' selected':'')+'>'+label+'</option>').join('');
 const description=esc(t.description||'ยังไม่ได้ระบุรายละเอียด');
 const details=Array.isArray(t.details)?t.details:[];
 const bulletHtml=details.length?'<ul class="task-details-list">'+details.map(v=>'<li>'+esc(v)+'</li>').join('')+'</ul>':'';
 const preview=details.length?'<ul class="task-details-list">'+details.slice(0,3).map(v=>'<li>'+esc(v)+'</li>').join('')+'</ul>':'';
 return '<article class="task" data-task="'+esc(t.id)+'">'+
 '<div class="task-top"><div class="task-left"><span class="task-badge">'+esc(t.reference||'ไม่มีเลขข้อ')+'</span>'+
 '<div class="task-title">'+esc(t.title)+'</div><span class="role"><b>บทบาท:</b> '+esc(t.role||'ยังไม่ระบุ')+'</span></div>'+
 '<label class="status-control">สถานะ<select data-status="'+esc(t.id)+'"'+attr+'>'+options+'</select></label></div>'+
 '<div class="scope scope-preview"><b>รายละเอียดขอบเขต</b><p class="task-description preview">'+description+'</p>'+preview+'</div>'+
 '<details class="details"'+(openTaskIds.has(t.id)?' open':'')+'><summary>อ่านรายละเอียดทั้งหมด / โน้ต</summary><p class="task-description">'+description+'</p>'+bulletHtml+evidenceMarkup(t)+
 '<div class="task-note">'+(user&&editor?
 '<label for="note-'+esc(t.id)+'">โน้ตความคืบหน้า</label><textarea id="note-'+esc(t.id)+'" data-note="'+esc(t.id)+'" maxlength="10000" placeholder="บันทึกสิ่งที่ทำแล้ว ปัญหาที่พบ หรือแผนงานถัดไป…"'+attr+'>'+
 esc(t.note||'')+'</textarea><div class="actions"><button type="button" class="btn primary" data-save-note="'+esc(t.id)+'"'+attr+'>บันทึกโน้ต</button></div>':
 '<h4>โน้ตความคืบหน้า <span class="public-note-tag">อ่านอย่างเดียว</span></h4><p class="public-note-body">'+esc(t.note||'ยังไม่มีโน้ตความคืบหน้า')+'</p>')+'</div></details>'+
 '<div class="task-commands"><button type="button" class="btn" data-edit-task="'+esc(t.id)+'"'+attr+'>แก้ไขข้อ / ย้ายสัปดาห์</button>'+
 '<button type="button" class="btn danger" data-delete-task="'+esc(t.id)+'"'+preventDelete+'>ลบข้อ</button>'+
 '<button type="button" class="btn comment-button" data-open-comments="'+esc(t.id)+'">ความคิดเห็น <span data-comment-count="'+esc(t.id)+'">…</span></button></div>'+
 '<div class="current-status">สถานะปัจจุบัน: <b>'+esc(labels[t.status]||labels.not_started)+'</b></div>'+comments.inline(t.id)+'</article>';
}
function rememberTaskUI(rememberOpen=true){
 const editorId=user&&editor?user.id:null;
 if(editorId!==renderedEditorId){noteDrafts.clear();}
 for(const card of $('tasks').querySelectorAll('[data-task]')){
  const id=card.dataset.task,panel=card.querySelector('details.details');
  if(rememberOpen&&panel){if(panel.open)openTaskIds.add(id);else openTaskIds.delete(id);}
  if(!editorId||editorId!==renderedEditorId)continue;
  const note=card.querySelector('[data-note]');
  if(note){if(note.value!==note.defaultValue)noteDrafts.set(id,note.value);else noteDrafts.delete(id);}
 }
 renderedEditorId=editorId;
}
function syncExpandButton(){
 const list=perWeek(weekId);
 $('expand').textContent=list.length&&list.every(t=>openTaskIds.has(t.id))?'ย่อรายละเอียดทั้งหมด':'ขยายรายละเอียดทั้งหมด';
}
function renderTasks(rememberOpen=true){
 rememberTaskUI(rememberOpen);
 const active=document.activeElement;
 const field=active?.matches('[data-note]')?'note':'';
 const activeId=field?active.closest('[data-task]')?.dataset.task:null;
 const selection=field?[active.selectionStart,active.selectionEnd,active.selectionDirection]:null;
 const term=$('search').value.trim().toLocaleLowerCase(),s=$('statusFilter').value,r=$('roleFilter').value;
 const list=perWeek(weekId),visible=list.filter(t=>
  (s==='all'||t.status===s)&&(r==='all'||t.role===r)&&
  [t.reference,t.title,t.description,t.role,...(Array.isArray(t.details)?t.details:[])].join(' ').toLocaleLowerCase().includes(term)
 );
 $('tasks').innerHTML=visible.length?visible.map(card).join(''):'<div class="empty">'+
  (list.length?'ไม่พบข้อที่ตรงกับตัวกรอง':'ยังไม่มีข้อ / งาน · กด + เพิ่มข้อ / งาน')+'</div>';
 for(const card of $('tasks').querySelectorAll('[data-task]')){
  const id=card.dataset.task,note=card.querySelector('[data-note]');
  if(renderedEditorId&&note&&noteDrafts.has(id)){
   const draft=noteDrafts.get(id);
   if(draft===note.defaultValue)noteDrafts.delete(id);else note.value=draft;
  }
  if(id===activeId&&field&&renderedEditorId){
   const next=card.querySelector('[data-'+field+']');
   if(next&&!next.disabled){next.focus({preventScroll:true});if(selection)next.setSelectionRange(...selection);}
  }
 }
 syncExpandButton();
 comments.paint();
}
function renderActive(){
 const w=currentWeek();
 $('weekArea').hidden=!w;$('emptyProject').hidden=!!w;
 if(!w){$('emptyProject').textContent=currentProject()?'โปรเจกต์นี้ยังไม่มีสัปดาห์ · เพิ่มสัปดาห์เพื่อเริ่มต้น':'โปรดสร้างโปรเจกต์ใหม่เพื่อเริ่มต้น';return;}
 const list=perWeek(w.id),rate=percent(list);
 $('weekTitle').textContent='สัปดาห์ที่ '+w.position+' — '+w.title;
 $('weekSummary').textContent='งานทั้งหมด '+list.length+' ข้อ · เสร็จแล้ว '+completed(list)+' ข้อ · ความคืบหน้า '+rate+'%';
 $('weekProgress').textContent=rate+'% (เสร็จแล้ว '+completed(list)+'/'+list.length+')';
 $('weekGoal').textContent=w.goal||'';$('weekTogether').textContent=w.together||'';
 $('weekDeliverable').textContent=w.deliverable||'';$('weekBar').style.width=rate+'%';
 renderFilters();renderTasks();
}
function render(){renderProjects();renderStats();renderWeeks();renderActive();permissions();comments.syncAccount();}
async function load(){
 if(!db){ready=false;$('connection').textContent='โหลด Supabase SDK ไม่สำเร็จ';render();return;}
 const ticket=++request;
 try{
  const p=accepted(await db.from(P).select('id,name,description,planned_weeks,slug,created_at').order('created_at',{ascending:false}).limit(200));
  if(ticket!==request)return;projects=p||[];
  if(!currentProject())projectId=projects.find(p=>p.slug==='coopconnect-original')?.id||projects[0]?.id||'';
  // Retain explicit cache-busting parameters, but do not retain auth callbacks/tokens.
  const currentParams=new URLSearchParams(location.search), nextParams=new URLSearchParams();
  for(const key of ['v','build'])if(currentParams.has(key))nextParams.set(key,currentParams.get(key));
  if(projectId)nextParams.set('project',projectId);
  history.replaceState(null,'',location.pathname+(nextParams.size?'?'+nextParams.toString():''));
  const w=projectId?accepted(await db.from(W).select('*').eq('project_id',projectId).order('position',{ascending:true}).limit(500)):[];
  if(ticket!==request)return;weeks=w||[];
  if(!currentWeek())weekId=weeks[0]?.id||'';
  const t=weeks.length?accepted(await db.from(T).select('*').in('week_id',weeks.map(x=>x.id)).order('position',{ascending:true}).limit(4000)):[];
  if(ticket!==request)return;tasks=t||[];
  await loadEvidence();
  if(ticket!==request)return;
  ready=true;$('connection').textContent='เชื่อมต่อ Supabase แล้ว · ข้อมูลโปรเจกต์และงานใช้ร่วมกัน';render();comments.schedule();
 }catch(e){
  ready=false;$('connection').textContent='ยังโหลด Template ไม่ได้ · ตรวจว่าได้รันไฟล์ SQL สำหรับ Template แล้ว';
  tell(e.message,true);permissions();
 }
}

async function loadEvidence(){
 evidence=[];signedEvidence.clear();evidenceError=false;
 if(!tasks.length)return;
 const ids=tasks.map(t=>t.id);
 const result=await db.from(E).select('id,task_id,file_path,file_name,mime_type,bytes,caption,created_at')
   .in('task_id',ids).order('created_at',{ascending:false}).limit(2000);
 if(result.error){evidenceError=true;return;}
 evidence=result.data||[];
 for(const row of evidence){
   const signed=await db.storage.from(BUCKET).createSignedUrl(row.file_path,900);
   if(!signed.error&&signed.data?.signedUrl)signedEvidence.set(row.id,signed.data.signedUrl);
 }
}
function uploadFeedback(taskId,message,error=false){
  evidenceUploadFeedback.set(taskId,message);
  const node=$('evidence-upload-status-'+taskId);
  if(node)node.textContent=message;
  tell(message,error);
}
function chooseEvidence(taskId){
  if(!canEdit()||!tasks.some(t=>t.id===taskId))return;
  evidenceSelection={taskId,projectId,weekId,actorId:user.id};
  evidencePicker.value='';
  evidencePicker.click();
}
evidencePicker.addEventListener('cancel',()=>{evidenceSelection=null;evidencePicker.value='';});
evidencePicker.addEventListener('change',()=>{
  // Capture File objects synchronously, before any asynchronous work or rerender.
  const selection=evidenceSelection,files=Array.from(evidencePicker.files||[]);
  evidenceSelection=null;evidencePicker.value='';
  if(!selection||!files.length)return;
  const {taskId,actorId}=selection;
  if(!canEdit()||user.id!==actorId||projectId!==selection.projectId||weekId!==selection.weekId||
     !tasks.some(t=>t.id===taskId&&t.week_id===weekId)){
    tell('ยังไม่ได้อัปโหลด '+files.length+' รูป: งานหรือสิทธิ์เปลี่ยนไป กรุณาเลือกใหม่',true);return;
  }
  uploadFeedback(taskId,'เลือกแล้ว '+files.length+' รูป · กำลังตรวจสอบ…');
  void uploadEvidence(taskId,files,actorId).catch(error=>{
    uploadFeedback(taskId,'อัปโหลดไม่สำเร็จ ('+files.length+' รูป): '+error.message,true);
  });
});
async function uploadEvidence(taskId,fileList,actorId){
  if(!canEdit()||user.id!==actorId)throw Error('ไม่มีสิทธิ์เพิ่มรูป');
  if(!tasks.some(t=>t.id===taskId))throw Error('ไม่พบข้อกำหนด');
  if(!fileList.length)return;
  for(const file of fileList){
    if(!ALLOWED_IMAGE_TYPES[file.type])throw Error('รองรับเฉพาะ JPG, PNG, WebP');
    if(!file.size||file.size>MAX_IMAGE_BYTES)throw Error('รูปต้องมีขนาด 1 byte ถึง 5 MB');
  }
  busy=true;
  let saved=0, failure=null, refreshWarning=false;
  try{
    permissions();
    for(const button of $('tasks').querySelectorAll('[data-evidence-choose]'))button.disabled=true;
    // The local evidence array may be reloading when a native picker closes.
    // Use the current server count for the existing 30-image limit.
    const countResult=await db.from(E).select('id',{count:'exact',head:true}).eq('task_id',taskId);
    accepted(countResult);
    if(!Number.isInteger(countResult.count))throw Error('ตรวจสอบจำนวนรูปเดิมไม่ได้');
    if(countResult.count+fileList.length>30)throw Error('จำกัดไม่เกิน 30 รูปต่อข้อ');
    for(const file of fileList){
      if(!user||user.id!==actorId||!editor)throw Error('บัญชีหรือสิทธิ์เปลี่ยนไป');
      uploadFeedback(taskId,'กำลังอัปโหลดรูปที่ '+(saved+1)+'/'+fileList.length+' · สำเร็จ '+saved+' รูป');
      const filePath=taskId+'/'+crypto.randomUUID()+'.'+ALLOWED_IMAGE_TYPES[file.type];
      const stored=await db.storage.from(BUCKET).upload(filePath,file,{
        contentType:file.type,cacheControl:'3600',upsert:false
      });
      accepted(stored);
      const inserted=await db.from(E).insert({
        task_id:taskId,file_path:filePath,file_name:file.name.slice(0,250),
        mime_type:file.type,bytes:file.size,caption:'',uploaded_by:actorId
      });
      if(inserted.error){
        await db.storage.from(BUCKET).remove([filePath]);
        throw new Error('บันทึกข้อมูลหลักฐานไม่สำเร็จ: '+inserted.error.message);
      }
      saved++;
    }
  }catch(error){failure=error;}
  finally{
    if(saved){
      try{await loadEvidence();refreshWarning=evidenceError;}catch(_){refreshWarning=true;}
    }
    busy=false;render();
  }
  const message=(failure?'อัปโหลดสำเร็จ '+saved+'/'+fileList.length+' รูป · หยุดอัปโหลด: '+failure.message:
    'อัปโหลดสำเร็จ '+saved+'/'+fileList.length+' รูป')+
    (refreshWarning?' · โหลดรายการรูปใหม่ไม่สำเร็จ กรุณารีเฟรช':'');
  uploadFeedback(taskId,message,Boolean(failure||refreshWarning));
}
async function deleteEvidence(id){
 if(!(ready&&user&&editor))throw Error('ไม่มีสิทธิ์ลบหลักฐาน');
 const row=evidence.find(x=>x.id===id);
 if(!row)throw Error('ไม่พบรูป');
 affected(await db.from(E).delete().eq('id',id).select('id'));
 const removed=await db.storage.from(BUCKET).remove([row.file_path]);
 if(removed.error)tell('ลบข้อมูลรูปแล้ว แต่ลบไฟล์ไม่สำเร็จ: '+removed.error.message,true);
 await loadEvidence();
}
async function account(){
 if(!db)return;
 try{
  const result=await db.auth.getUser();user=result.error?null:result.data.user;editor=false;
  if(user){const r=await db.from('tracker_editors').select('user_id').eq('user_id',user.id).maybeSingle();editor=!r.error&&!!r.data;}
  if(ready)await loadEvidence();
  render();
 }catch(e){tell(e.message,true);}
}
async function save(work,success){
 if(busy)return;
 try{ensure();busy=true;permissions();await work();await load();tell(success||'บันทึกสำเร็จ');}
 catch(e){tell('ไม่สำเร็จ: '+e.message,true);}
 finally{busy=false;render();}
}
function projectForm(edit){
 if(!canEdit())return;
 editingProject=edit;$('projectFormTitle').textContent=edit?'แก้ไขโปรเจกต์':'สร้างโปรเจกต์ใหม่';
 $('projectName').value=edit?currentProject()?.name||'':'';
 $('projectDescription').value=edit?currentProject()?.description||'':'';
 $('projectWeeks').value=edit?currentProject()?.planned_weeks||10:10;
 $('projectForm').hidden=false;$('projectName').focus();
}
function weekDialog(id){
 if(!canEdit())return;
 const w=weeks.find(x=>x.id===id);editingWeek=w?.id||'';
 const f=$('weekForm');f.reset();
 for(const key of ['title','goal','together','deliverable'])f.elements.namedItem(key).value=w?.[key]||'';
 $('weekDialogTitle').textContent=w?'แก้ไขสัปดาห์ที่ '+w.position:'เพิ่มสัปดาห์ใหม่';
 $('weekDialog').showModal();
}
function taskDialog(id){
 if(!canEdit())return;
 const t=tasks.find(x=>x.id===id);editingTask=t?.id||'';
 const f=$('taskForm');f.reset();
 const weeksSelect=f.elements.namedItem('week_id');
 weeksSelect.innerHTML=weeks.map(w=>'<option value="'+esc(w.id)+'">สัปดาห์ที่ '+w.position+' — '+esc(w.title)+'</option>').join('');
 weeksSelect.value=t?.week_id||weekId;
 for(const key of ['reference','title','role','description','status'])f.elements.namedItem(key).value=t?.[key]||(key==='status'?'not_started':'');
 f.elements.namedItem('details').value=Array.isArray(t?.details)?t.details.join('\n'):'';
 $('taskDialogTitle').textContent=t?'แก้ไขข้อ / ย้ายสัปดาห์':'เพิ่มข้อ / งานใหม่';
 $('taskDialog').showModal();
}
$('loginForm').addEventListener('submit',async e=>{
 e.preventDefault();
 if(!db)return tell('Supabase ไม่พร้อมใช้งาน',true);
 try{
  accepted(await db.auth.signInWithPassword({email:$('loginEmail').value.trim(),password:$('loginPassword').value}));
  $('loginPassword').value='';await account();tell('เข้าสู่ระบบสำเร็จ');
 }catch(x){tell(x.message,true);}
});
$('logout').addEventListener('click',async()=>{
 try{accepted(await db.auth.signOut());user=null;editor=false;render();tell('ออกจากระบบแล้ว');}
 catch(x){tell(x.message,true);}
});
$('projectSelect').addEventListener('change',e=>{
 projectId=e.target.value;weekId='';$('search').value='';$('statusFilter').value='all';void load();
});
$('toggleProject').addEventListener('click',()=>projectForm(false));
$('renameProject').addEventListener('click',()=>projectForm(true));
$('cancelProject').addEventListener('click',()=>{$('projectForm').hidden=true;});
$('projectForm').addEventListener('submit',e=>{
 e.preventDefault();
 const name=$('projectName').value.trim(),description=$('projectDescription').value.trim();
 const plannedWeeks=Number($('projectWeeks').value);
 if(!name||name.length>120||description.length>2000||!Number.isInteger(plannedWeeks)||plannedWeeks<1||plannedWeeks>104)return tell('ชื่อหรือคำอธิบายไม่ถูกต้อง',true);
 void save(async()=>{
  if(editingProject)affected(await db.from(P).update({name,description,planned_weeks:plannedWeeks}).eq('id',projectId).select('id'));
  else{
   const r=affected(await db.from(P).insert({name,description,planned_weeks:plannedWeeks,created_by:user.id}).select('id'));
   projectId=r.id;weekId='';
   const created=await db.from(W).insert(Array.from({length:plannedWeeks},(_,i)=>({
     project_id:r.id,position:i+1,title:'สัปดาห์ที่ '+(i+1),goal:'',together:'',deliverable:''
   })));
   if(created.error)throw Error('สร้างโครงการแล้ว แต่สร้างสัปดาห์ไม่ครบ: '+created.error.message+' · ใช้ปุ่มเติมสัปดาห์เพื่อแก้ไข');
  }
  $('projectForm').hidden=true;
 },'บันทึกโปรเจกต์เรียบร้อย');
});
$('addWeek').addEventListener('click',()=>weekDialog(''));
$('editWeek').addEventListener('click',()=>weekDialog(weekId));
$('addTenWeeks').addEventListener('click',()=>{
 if(!canEdit()||!currentProject())return;
 const desired=currentProject().planned_weeks||0;
 const missing=Array.from({length:desired},(_,i)=>i+1).filter(n=>!weeks.some(w=>w.position===n));
 if(!missing.length)return;
 if(!confirm('เติมสัปดาห์ว่างที่ขาดอยู่ '+missing.length+' สัปดาห์หรือไม่?'))return;
 void save(async()=>{
  accepted(await db.from(W).insert(missing.map(position=>({
   project_id:projectId,position,title:'สัปดาห์ที่ '+position,goal:'',together:'',deliverable:''
  }))));
 },'เติมสัปดาห์ตามจำนวนที่กำหนดแล้ว');
});
$('weeks').addEventListener('click',e=>{
 const b=e.target.closest('[data-week]');if(!b)return;
 weekId=b.dataset.week;$('search').value='';$('statusFilter').value='all';render();
});
$('weekForm').addEventListener('submit',e=>{
 e.preventDefault();
 const f=e.currentTarget,values={};
 for(const key of ['title','goal','together','deliverable'])values[key]=f.elements.namedItem(key).value.trim();
 if(!values.title||values.title.length>160)return tell('ชื่อสัปดาห์ไม่ถูกต้อง',true);
 void save(async()=>{
  if(editingWeek)affected(await db.from(W).update(values).eq('id',editingWeek).select('id'));
  else{
   values.project_id=projectId;values.position=Math.max(0,...weeks.map(w=>w.position))+1;
   weekId=affected(await db.from(W).insert(values).select('id')).id;
  }
  $('weekDialog').close();
 },'บันทึกสัปดาห์แล้ว');
});
$('deleteWeek').addEventListener('click',()=>{
 const w=currentWeek();if(!w||!canEdit())return;
 if(perWeek(w.id).some(t=>t.source_key))return tell('ไม่อนุญาตให้ลบสัปดาห์จากขอบเขต CoopConnect เดิม',true);
 if(!confirm('ลบสัปดาห์ '+w.title+' พร้อมงาน '+perWeek(w.id).length+' ข้ออย่างถาวรหรือไม่?'))return;
 void save(async()=>{affected(await db.from(W).delete().eq('id',w.id).select('id'));weekId='';},'ลบสัปดาห์แล้ว');
});
$('addTask').addEventListener('click',()=>taskDialog(''));
$('taskForm').addEventListener('submit',e=>{
 e.preventDefault();
 const f=e.currentTarget,values={};
 for(const key of ['week_id','reference','title','role','description','status'])values[key]=f.elements.namedItem(key).value.trim();
 values.details=f.elements.namedItem('details').value.split('\n').map(v=>v.trim()).filter(Boolean);
 if(values.details.length>100||values.details.some(x=>x.length>1000))return tell('รายการย่อยต้องไม่เกิน 100 รายการ และแต่ละรายการไม่เกิน 1,000 ตัวอักษร',true);
 if(!values.title||values.title.length>250||!labels[values.status]||!weeks.some(w=>w.id===values.week_id))
  return tell('ชื่อข้อ สถานะ หรือสัปดาห์ไม่ถูกต้อง',true);
 void save(async()=>{
  if(editingTask){
   const old=tasks.find(t=>t.id===editingTask);
   if(!old)throw new Error('ไม่พบข้อ');
   if(old.week_id!==values.week_id){
    values.position=Math.max(0,...perWeek(values.week_id).map(t=>t.position))+1;
    weekId=values.week_id;
   }
   values.updated_at=new Date().toISOString();
   affected(await db.from(T).update(values).eq('id',editingTask).select('id'));
  }else{
   values.position=Math.max(0,...perWeek(values.week_id).map(t=>t.position))+1;
   affected(await db.from(T).insert(values).select('id'));weekId=values.week_id;
  }
  $('taskDialog').close();
 },'บันทึกข้อ / งานแล้ว');
});
$('tasks').addEventListener('change',e=>{
 const s=e.target.closest('select[data-status]');if(!s||!canEdit()||!labels[s.value])return;
 void save(async()=>{affected(await db.from(T).update({status:s.value,updated_at:new Date().toISOString()}).eq('id',s.dataset.status).select('id'));},'เปลี่ยนสถานะแล้ว');
});
$('tasks').addEventListener('click',e=>{
 const choose=e.target.closest('[data-evidence-choose]');
 if(choose){chooseEvidence(choose.dataset.evidenceChoose);return;}
 const comment=e.target.closest('[data-open-comments]');
 if(comment){comments.openTask(comment.dataset.openComments);return;}
 const edit=e.target.closest('[data-edit-task]');
 if(edit)return taskDialog(edit.dataset.editTask);
 const del=e.target.closest('[data-delete-task]');
 if(del){
  if(!canEdit())return;
  const t=tasks.find(x=>x.id===del.dataset.deleteTask);
  if(!t||t.source_key||!confirm('ลบข้อ '+t.title+' พร้อมภาพหลักฐานอย่างถาวรหรือไม่?'))return;
  return void save(async()=>{affected(await db.from(T).delete().eq('id',t.id).select('id'));},'ลบข้อแล้ว');
 }
 const delEvidence=e.target.closest('[data-delete-evidence]');
 if(delEvidence){
   if(!canEdit()||!confirm('ลบรูปภาพหลักฐานนี้หรือไม่?'))return;
   return void save(async()=>{await deleteEvidence(delEvidence.dataset.deleteEvidence);},'ลบรูปหลักฐานแล้ว');
 }
 const note=e.target.closest('[data-save-note]');
 if(note){
  if(!canEdit())return;
  const value=note.closest('.task').querySelector('textarea[data-note]').value;
  if(value.length>10000)return tell('โน้ตต้องไม่เกิน 10,000 ตัวอักษร',true);
  void save(async()=>{affected(await db.from(T).update({note:value,updated_at:new Date().toISOString()}).eq('id',note.dataset.saveNote).select('id'));},'บันทึกโน้ตแล้ว');
 }
});
comments=window.createFitmCommentCenter({
 db,esc,accepted,affected,
 account:()=>user&&editor?user.id:null,
 canEdit,
 projects:()=>projects,
 goToTask:async (row)=>{
  projectId=row.projectId;weekId=row.weekId;
  $('search').value='';$('statusFilter').value='all';$('roleFilter').value='all';
  await load();
  if(!tasks.some(t=>t.id===row.task_id)||weekId!==row.weekId)throw Error('ไม่พบงานที่เกี่ยวข้อง');
 }
});
$('resetPassword').addEventListener('click',async()=>{
 const email=$('loginEmail').value.trim();
 if(!email)return tell('กรุณากรอกอีเมลก่อนขอลิงก์ตั้งรหัสผ่าน',true);
 try{
   accepted(await db.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname}));
   tell('ส่งคำขอแล้ว โปรดตรวจอีเมลและเปิดลิงก์ตั้งรหัสผ่าน');
 }catch(error){tell(error.message,true);}
});
$('togglePassword').addEventListener('click',()=>{passwordFlow=!passwordFlow;permissions();});
$('passwordForm').addEventListener('submit',async event=>{
 event.preventDefault();
 const pass=$('newPassword').value;
 if(pass.length<8||pass!==$('confirmPassword').value)return tell('รหัสผ่านทั้งสองช่องต้องตรงกันและยาวอย่างน้อย 8 ตัวอักษร',true);
 try{
   accepted(await db.auth.updateUser({password:pass}));
   passwordFlow=false;$('newPassword').value='';$('confirmPassword').value='';
   permissions();tell('เปลี่ยนรหัสผ่านสำเร็จ');
 }catch(error){tell('ตั้งรหัสผ่านไม่สำเร็จ: '+error.message,true);}
});
$('search').addEventListener('input',renderTasks);
$('statusFilter').addEventListener('change',renderTasks);
$('roleFilter').addEventListener('change',renderTasks);
$('tasks').addEventListener('toggle',e=>{
 const panel=e.target;
 if(!panel.matches('details.details')||!$('tasks').contains(panel))return;
 const id=panel.closest('[data-task]')?.dataset.task;
 if(!id)return;
 if(panel.open)openTaskIds.add(id);else openTaskIds.delete(id);
 syncExpandButton();
},true);
$('expand').addEventListener('click',()=>{
 rememberTaskUI();
 const list=perWeek(weekId),allOpen=list.length>0&&list.every(t=>openTaskIds.has(t.id));
 for(const t of list){if(allOpen)openTaskIds.delete(t.id);else openTaskIds.add(t.id);}
 renderTasks(false);
});
document.querySelectorAll('[data-close]').forEach(button=>button.addEventListener('click',()=>$(button.dataset.close).close()));
let timer;
async function start(){
 if(!db){$('connection').textContent='ไม่สามารถโหลด Supabase SDK ได้';render();return;}
 db.auth.onAuthStateChange(event=>{
   if(event==='PASSWORD_RECOVERY')passwordFlow=true;
   setTimeout(()=>void account(),0);
 });
 await load();await account();comments.start();
 db.channel('fitm-custom-template')
 .on('postgres_changes',{event:'*',schema:'public',table:P},changedRealtime)
 .on('postgres_changes',{event:'*',schema:'public',table:W},changedRealtime)
 .on('postgres_changes',{event:'*',schema:'public',table:T},changedRealtime)
 .on('postgres_changes',{event:'*',schema:'public',table:E},changedRealtime)
 .subscribe(state=>{if(['CHANNEL_ERROR','TIMED_OUT'].includes(state))tell('Realtime ขัดข้อง · กดรีเฟรชเพื่อดูข้อมูลล่าสุด',true);});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)void load();});
}
function changedRealtime(){
 clearTimeout(timer);
 timer=setTimeout(()=>{if(!busy&&!document.querySelector('dialog[open]'))void load();},220);
}

/* Week-scoped evidence gallery, independent of task search and status filters. */
let galleryRows=[],gallerySelected=new Set(),galleryScope='',galleryUser='',galleryVersion=0;
let galleryLoading=false,galleryDeleting=false;
async function fetchWeekEvidence(scope){
 const rows=[],size=200;
 for(let offset=0;;offset+=size){
  const page=accepted(await db.from(E).select('id,task_id,file_path,file_name,caption,tracker_custom_tasks!inner(week_id,title,reference)').eq('tracker_custom_tasks.week_id',scope).order('id',{ascending:true}).range(offset,offset+size-1))||[];
  rows.push(...page);
  if(page.length<size)break;
 }
 return rows;
}
const galleryAuthorized=()=>Boolean(ready&&editor&&user&&user.id===galleryUser&&weekId===galleryScope);
function galleryMessage(message,error=false){
 $('weekEvidenceMessage').textContent=message;
 $('weekEvidenceMessage').classList.toggle('error',error);
}
function galleryControls(){
 const enabled=galleryAuthorized()&&!galleryLoading&&!galleryDeleting&&!busy;
 $('weekEvidenceCount').textContent='เลือก '+gallerySelected.size+' / '+galleryRows.length+' รูป';
 $('weekEvidenceSelectAll').disabled=!enabled||!galleryRows.length||gallerySelected.size===galleryRows.length;
 $('weekEvidenceClear').disabled=!enabled||!gallerySelected.size;
 $('weekEvidenceDeleteSelected').disabled=!enabled||!gallerySelected.size;
 $('weekEvidenceDeleteAll').disabled=!enabled||!galleryRows.length;
 $('weekEvidenceRefresh').disabled=!enabled;
 $('weekEvidenceClose').disabled=galleryDeleting;
 for(const box of $('weekEvidenceGrid').querySelectorAll('input[data-gallery-id]')){
  box.checked=gallerySelected.has(box.dataset.galleryId);box.disabled=!enabled;
 }
}
function renderGallery(){
 $('weekEvidenceGrid').innerHTML=galleryRows.map(row=>{
  const task=row.tracker_custom_tasks||{};
  return '<label class="week-evidence-card"><span class="week-evidence-choice"><input type="checkbox" data-gallery-id="'+esc(row.id)+'"> เลือกรูป</span>'+
   '<span class="week-evidence-preview" data-gallery-preview="'+esc(row.id)+'">กำลังโหลดภาพ…</span>'+
   '<strong>'+esc(row.caption||row.file_name||'รูปหลักฐาน')+'</strong><small>'+esc([task.reference,task.title].filter(Boolean).join(' · '))+'</small></label>';
 }).join('');
 galleryControls();
}
async function signGallery(version,rows){
 const previews=new Map([...$('weekEvidenceGrid').querySelectorAll('[data-gallery-preview]')].map(el=>[el.dataset.galleryPreview,el]));
 for(let i=0;i<rows.length;i+=12){
  if(version!==galleryVersion||!$('weekEvidenceDialog').open)return;
  await Promise.all(rows.slice(i,i+12).map(async row=>{
   let url='';
   try{const result=await db.storage.from(BUCKET).createSignedUrl(row.file_path,900);url=result.error?'':result.data?.signedUrl||'';}catch(_){}
   if(version!==galleryVersion||!$('weekEvidenceDialog').open)return;
   const node=previews.get(row.id);if(!node)return;
   if(url){const img=document.createElement('img');img.src=url;img.alt=row.caption||row.file_name||'รูปหลักฐาน';img.loading='lazy';node.replaceChildren(img);}
   else node.textContent='ไม่สามารถเปิดภาพได้';
  }));
 }
}
async function refreshGallery(message='',isError=false){
 const version=++galleryVersion;
 galleryLoading=true;galleryRows=[];gallerySelected.clear();renderGallery();galleryMessage('กำลังโหลดรูปทั้งหมดในสัปดาห์…');
 try{
  if(!galleryAuthorized())throw Error('สิทธิ์หรือสัปดาห์เปลี่ยนไป กรุณาปิดและเปิดใหม่');
  const rows=await fetchWeekEvidence(galleryScope);
  if(version!==galleryVersion)return;
  if(!galleryAuthorized())throw Error('สิทธิ์หรือสัปดาห์เปลี่ยนไป');
  galleryRows=rows;renderGallery();
  galleryMessage(message||(!rows.length?'สัปดาห์นี้ยังไม่มีรูปหลักฐาน':'เลือกได้หลายรูปจากทุกงานในสัปดาห์นี้'),isError);
  void signGallery(version,rows);
 }catch(error){
  if(version===galleryVersion){galleryRows=[];gallerySelected.clear();renderGallery();galleryMessage('โหลดรูปไม่สำเร็จ: '+error.message,true);}
 }finally{if(version===galleryVersion){galleryLoading=false;galleryControls();}}
}
async function removeGallery(all){
 if(!canEdit()||!galleryAuthorized()||galleryLoading||galleryDeleting)return;
 const snapshot=galleryRows.filter(row=>all||gallerySelected.has(row.id));
 if(!snapshot.length)return;
 const scope=galleryScope,week=currentWeek();
 if(!confirm('ยืนยันลบ'+(all?'รูปทั้งหมด':'รูปที่เลือก')+' '+snapshot.length+' รูป จากสัปดาห์ที่ '+week.position+' อย่างถาวร? งานและโน้ตจะไม่ถูกลบ'))return;
 galleryDeleting=true;busy=true;permissions();galleryControls();
 let success=0,failures=[],message='',isError=false;
 try{
  const fresh=await fetchWeekEvidence(scope),byId=new Map(fresh.map(row=>[row.id,row]));
  if(!galleryAuthorized()||(all&&fresh.length!==snapshot.length)||snapshot.some(row=>{
   const latest=byId.get(row.id);
   return !latest||latest.file_path!==row.file_path||latest.task_id!==row.task_id;
  }))throw Error('รายการรูปมีการเปลี่ยนแปลง กรุณาตรวจรายการใหม่ก่อนยืนยัน');
  for(const row of snapshot){
   if(!galleryAuthorized()){failures.push('สิทธิ์หรือสัปดาห์เปลี่ยนไป');break;}
   galleryMessage('กำลังลบ '+(success+failures.length+1)+' / '+snapshot.length+' รูป…');
   try{
    if(!row.file_path||!row.file_path.startsWith(row.task_id+'/'))throw Error('ตำแหน่งไฟล์ไม่ตรงกับงาน');
    // Delete via Storage API; retain metadata when Storage reports an error.
    accepted(await db.storage.from(BUCKET).remove([row.file_path]));
    affected(await db.from(E).delete().eq('id',row.id).eq('task_id',row.task_id).select('id'));
    success++;
   }catch(error){failures.push((row.file_name||row.id)+': '+error.message);}
  }
  isError=success!==snapshot.length;
  message='ลบสำเร็จ '+success+' / '+snapshot.length+' รูป'+(isError?' · บางรูปอาจยังมีข้อมูลค้าง กรุณาตรวจสอบและลองใหม่: '+failures.slice(0,3).join(' | '):'');
 }catch(error){isError=true;message='ไม่ได้ลบครบ: '+error.message;}
 finally{
  try{await load();}catch(error){message+=' · โหลดงานใหม่ไม่สำเร็จ: '+error.message;isError=true;}
  tell(message,isError);
  if($('weekEvidenceDialog').open)await refreshGallery(message,isError);
  galleryDeleting=false;busy=false;render();galleryControls();
 }
}
$('weekEvidenceManage').addEventListener('click',()=>{
 if(!canEdit()||!currentWeek())return;
 galleryScope=weekId;galleryUser=user.id;
 $('weekEvidenceTitle').textContent='จัดการรูปหลักฐาน · สัปดาห์ที่ '+currentWeek().position;
 $('weekEvidenceDialog').showModal();void refreshGallery();
});
$('weekEvidenceClose').addEventListener('click',()=>{if(!galleryDeleting)$('weekEvidenceDialog').close();});
$('weekEvidenceDialog').addEventListener('cancel',event=>{if(galleryDeleting)event.preventDefault();});
$('weekEvidenceDialog').addEventListener('close',()=>{galleryVersion++;galleryRows=[];gallerySelected.clear();galleryLoading=false;});
$('weekEvidenceGrid').addEventListener('change',event=>{
 const input=event.target.closest('input[data-gallery-id]');
 if(!input||!galleryAuthorized()||galleryLoading||galleryDeleting||busy||!galleryRows.some(row=>row.id===input.dataset.galleryId))return;
 if(input.checked)gallerySelected.add(input.dataset.galleryId);else gallerySelected.delete(input.dataset.galleryId);
 galleryControls();
});
$('weekEvidenceSelectAll').addEventListener('click',()=>{if(!galleryAuthorized()||galleryLoading||galleryDeleting||busy)return;gallerySelected=new Set(galleryRows.map(row=>row.id));galleryControls();});
$('weekEvidenceClear').addEventListener('click',()=>{if(!galleryAuthorized()||galleryLoading||galleryDeleting||busy)return;gallerySelected.clear();galleryControls();});
$('weekEvidenceRefresh').addEventListener('click',()=>{if(!galleryDeleting&&!galleryLoading)void refreshGallery();});
$('weekEvidenceDeleteSelected').addEventListener('click',()=>void removeGallery(false));
$('weekEvidenceDeleteAll').addEventListener('click',()=>void removeGallery(true));

$('releaseRuntime').dataset.ready='true';
$('releaseRuntime').textContent='โหลด JavaScript เวอร์ชัน v2 แล้ว';
void start();
})();