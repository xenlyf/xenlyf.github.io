import { loadState, saveState, clearState } from './db.js';
import {
  defaultState, normaliseState, createId, todayKey, addDays, formatDate, formatDuration,
  currentTimerMs, reviewInterval, dueReviews, subjectStats, lectureLabel, examSubjectIds, detachSubjectFromExams, escapeHTML as e,
} from './data.js';
import {
  openModal, closeModal, toast, field, selectOptions, confirmDialog, actionButton, icon,
} from './ui.js';
import { renderShell, renderPage } from './views.js';

let state;
let page = 'today';
let calendarMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
let weekOffset = 0;
let timerInterval = null;
let saveQueue = Promise.resolve();
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const val = (fd, key) => String(fd.get(key) ?? '').trim();
const num = (fd, key, fallback = 0) => {
  const raw = fd.get(key);
  if (raw === null || raw === '') return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) throw new Error(`${key} must be a non-negative number.`);
  return n;
};
const checked = (fd, key) => fd.get(key) === 'on';
const subject = id => state.subjects.find(x => x.id === id);
const chapter = id => state.chapters.find(x => x.id === id);
const lecture = id => state.lectures.find(x => x.id === id);
const dateInput = (v = todayKey()) => field('Date', 'date', v, 'date', { required: true });
const subjectsSelect = (selected = '') => field('Subject', 'subjectId', selected, 'select', { options: selectOptions(state.subjects) });
const subjectCheckboxes = (selected = [], coverage = {}) => {
  const selectedIds = new Set(selected);
  const choices = state.subjects.map(item => {
    const inputId = `exam-subject-${item.id}`;
    const value = coverage?.[item.id] ?? '';
    return `<div class=\"exam-subject-option\"><label class=\"multi-check-option\" for=\"${e(inputId)}\"><input id=\"${e(inputId)}\" type=\"checkbox\" name=\"subjectIds\" value=\"${e(item.id)}\" ${selectedIds.has(item.id) ? 'checked' : ''}><span>${e(item.name)}</span></label><label class=\"exam-coverage-input\"><span>Syllabus covered</span><span class=\"exam-coverage-control\"><input type=\"number\" name=\"coverage_${e(item.id)}\" min=\"0\" max=\"100\" step=\"1\" value=\"${e(value)}\" placeholder=\"—\" aria-label=\"${e(item.name)} exam syllabus coverage percentage\"><b>%</b></span></label></div>`;
  }).join('');
  return `<fieldset class=\"field multi-check-field\"><legend>Subjects included</legend>${choices ? `<div class=\"multi-check-list\">${choices}</div>` : '<p class=\"field-hint\">Create at least one subject in Learning before adding an exam.</p>'}<small class=\"field-hint\">Select every subject covered by this examination. Optionally enter the exam-specific syllabus completion percentage for each subject. Leave it blank until you have measured it.</small></fieldset>`;
};
const lecturesSelect = (selected = '') => field('Lecture', 'lectureId', selected, 'select', { options: selectOptions(state.lectures.map(l => ({ id: l.id, name: `${subject(chapter(l.chapterId)?.subjectId)?.name || 'Subject'} · ${chapter(l.chapterId)?.name || 'Chapter'} · ${l.title}` }))) });

async function persist({ rerender = true } = {}) {
  saveQueue = saveQueue.catch(() => {}).then(() => saveState(state));
  await saveQueue;
  if (rerender) render();
}

function applyTheme() {
  document.documentElement.dataset.theme = state.settings.theme || 'system';
  document.documentElement.classList.toggle('compact', Boolean(state.settings.compact));
}

function render() {
  applyTheme();
  const content = $('#page-content');
  if (content) content.innerHTML = renderPage(state, page, { calendarMonth, weekOffset });
  $$('.nav-link, .dock-item').forEach(el => el.classList.toggle('active', el.dataset.page === page));
  $('.mobile-dock [data-action="toggle-menu"]')?.classList.toggle('active', !['today','learning','study','planner'].includes(page));
  const crumb = $('.crumb strong');
  if (crumb) crumb.textContent = ({today:'Today',learning:'Learning',study:'Study time',reviews:'Reviews',planner:'Planner',ritual:'Ritual & vision',command:'Command centre',problems:'Problem solving',settings:'Settings & data',guide:'Guide & help'})[page] || 'Today';
  const profile = $('.profile-mini span');
  if (profile) profile.textContent = state.profile.name || 'Your workspace';
  const avatar = $('.profile-mini .avatar');
  if (avatar) avatar.textContent = (state.profile.name || 'X').slice(0,1).toUpperCase();
  updateTimerDisplay();
}

async function navigate(to) {
  page = to;
  state.ui.activePage = to;
  $('#sidebar')?.classList.remove('open');
  await persist();
}

function showModalActions(title, intro, actions) {
  const content = `<p class="confirm-copy">${e(intro)}</p><div class="grid" style="gap:8px">${actions.map(a=>`<button class="button button-secondary" type="button" data-action="${e(a.action)}">${e(a.label)}</button>`).join('')}</div>`;
  openModal({ title, content });
}

function subjectForm(existing = null) {
  const isEdit = Boolean(existing);
  openModal({
    title: isEdit ? 'Edit subject' : 'Create subject',
    subtitle: 'Subjects contain chapters, and chapters contain lectures.',
    content: `${field('Subject name','name',existing?.name||'','text',{required:true,placeholder:'e.g. Mathematics'})}${field('Short description','description',existing?.description||'','text',{placeholder:'Optional'})}${field('Colour','color',existing?.color||'green','select',{options:[{value:'green',label:'Forest'},{value:'blue',label:'Blue'},{value:'amber',label:'Amber'},{value:'purple',label:'Purple'},{value:'rose',label:'Rose'}]})}`,
    onSubmit: async fd => {
      const name=val(fd,'name'); if(!name) throw new Error('Add a subject name.');
      if(isEdit) Object.assign(existing,{name,description:val(fd,'description'),color:val(fd,'color')});
      else state.subjects.push({id:createId('sub'),name,description:val(fd,'description'),color:val(fd,'color'),createdAt:new Date().toISOString()});
      await persist(); toast(isEdit?'Subject updated.':'Subject created.');
    },
  });
}

function chapterForm(subjectId, existing = null) {
  const sub=subject(subjectId || existing?.subjectId);
  if(!sub) return toast('Choose a subject first.','error');
  openModal({
    title:existing?'Edit chapter':'Add chapter', subtitle:`Inside ${sub.name}`,
    content:`${field('Chapter name','name',existing?.name||'','text',{required:true,placeholder:'e.g. Trigonometry'})}${field('Total lecture count','totalLectures',existing?.totalLectures??0,'number',{required:true,min:0,step:1,hint:'The total is independent of the lecture records you have added.'})}${field('Important notes','notes',existing?.notes||'','textarea')}`,
    onSubmit:async fd=>{const name=val(fd,'name');if(!name)throw new Error('Add a chapter name.');const total=num(fd,'totalLectures');const recorded=state.lectures.filter(l=>l.chapterId===existing?.id).length;if(existing&&total<recorded)throw new Error(`This chapter already contains ${recorded} lecture records. Total count cannot be lower.`);if(existing)Object.assign(existing,{name,totalLectures:total,notes:val(fd,'notes')});else state.chapters.push({id:createId('ch'),subjectId:sub.id,name,totalLectures:total,notes:val(fd,'notes'),createdAt:new Date().toISOString()});await persist();toast(existing?'Chapter updated.':'Chapter added.');},
  });
}

function lectureForm(chapterId, existing = null) {
  const ch=chapter(chapterId||existing?.chapterId); if(!ch)return toast('Choose a chapter first.','error');
  openModal({title:existing?'Edit lecture':'Add lecture',subtitle:`${subject(ch.subjectId)?.name||'Subject'} · ${ch.name}`,content:`${field('Lecture title or number','title',existing?.title||'','text',{required:true,placeholder:'e.g. Lecture 01 — Limits'})}${field('Study notes','notes',existing?.notes||'','textarea')}`,onSubmit:async fd=>{const title=val(fd,'title');if(!title)throw new Error('Add a lecture title.');if(existing)Object.assign(existing,{title,notes:val(fd,'notes')});else state.lectures.push({id:createId('lec'),chapterId:ch.id,title,notes:val(fd,'notes'),status:'planned',createdAt:new Date().toISOString(),completedAt:null});await persist();toast(existing?'Lecture updated.':'Lecture added.');}});
}

function lectureActions(id) {
  const l=lecture(id); if(!l)return;
  const recallCount=state.recalls.filter(r=>r.lectureId===id).length;
  const practiceCount=state.practices.filter(p=>p.lectureId===id).length;
  showModalActions(l.title,`${lectureLabel(l,state)} · ${l.status==='completed'?'Completed':'Not completed'} · ${recallCount} recall sessions · ${practiceCount} practice records`,[
    {label:'Record active recall',action:`new-recall:${id}`},
    {label:'Record question practice',action:`new-practice-lecture:${id}`},
    {label:'Edit lecture',action:`edit-lecture:${id}`},
    {label:'View lecture history',action:`lecture-history:${id}`},
  ]);
}

function recallForm(lectureId) {
  const l=lecture(lectureId); if(!l)return toast('Lecture not found.','error');
  openModal({title:'Record active recall',subtitle:`Retrieve first, then compare with your notes · ${l.title}`,content:`${dateInput()}${field('Recall quality','quality','partial','select',{options:[{value:'difficult',label:'Difficult · forgotten or misunderstood'},{value:'partial',label:'Partial · some concepts retrieved'},{value:'strong',label:'Strong · most concepts retrieved'}]})}${field('Attempts / sessions','attempts',1,'number',{min:1,step:1})}${field('Concepts remembered','remembered','','textarea',{placeholder:'What did you retrieve without looking?'})}${field('Concepts forgotten or misunderstood','forgotten','','textarea',{placeholder:'What needs attention?'})}${field('Next review note','nextNote','','textarea',{placeholder:'What should you test next time?'})}<p class="field-hint">A suggested review is scheduled from the quality you select: difficult 1 day, partial 3 days, strong 7 days. This is a simple rule, not AI.</p>`,onSubmit:async fd=>{const date=val(fd,'date')||todayKey();const quality=val(fd,'quality');const attempts=num(fd,'attempts',1);const record={id:createId('rec'),lectureId:l.id,date,quality,attempts,remembered:val(fd,'remembered'),forgotten:val(fd,'forgotten'),nextNote:val(fd,'nextNote'),createdAt:new Date().toISOString()};state.recalls.push(record);const next=addDays(new Date(`${date}T12:00:00`),reviewInterval(quality));state.reviews.push({id:createId('rev'),lectureId:l.id,dueDate:todayKey(next),reason:`${titleQuality(quality)} recall · ${attempts} attempt${attempts===1?'':'s'}`,completedAt:null,sourceRecallId:record.id});await persist();toast(`Recall saved. Next review: ${formatDate(todayKey(next))}.`);}});
}
function titleQuality(q){return ({difficult:'Difficult',partial:'Partial',strong:'Strong'})[q]||'Partial';}

function practiceForm({lectureId='',subjectId='',category='homework'}={}) {
  const selectedLecture=lecture(lectureId);const selectedChapter=selectedLecture?chapter(selectedLecture.chapterId):null;
  const content=`${field('Category','category',category,'select',{options:[{value:'homework',label:'Homework questions'},{value:'extra',label:'Extra / reference-book questions'}]})}${subjectsSelect(selectedChapter?.subjectId||subjectId)}${field('Chapter (optional)','chapterId',selectedChapter?.id||'','select',{options:selectOptions(state.chapters.map(c=>({id:c.id,name:`${subject(c.subjectId)?.name||'Subject'} · ${c.name}`})))})}${lecturesSelect(lectureId)}${dateInput()}<div class="form-grid">${field('Questions attempted','attempted',1,'number',{min:0,step:1,required:true})}${field('Questions solved','solved',0,'number',{min:0,step:1,required:true})}</div><div class="form-grid">${field('Question set / assignment','setName',category==='homework'?'Homework set':'Reference book','text',{placeholder:'Optional label'})}${field('Questions remaining in set','remaining','','number',{min:0,step:1,hint:'Snapshot after this session; latest value per set is shown.'})}</div><div class="form-grid">${field('Time spent (minutes)','minutes',0,'number',{min:0,step:1})}${field('Important questions','important',0,'number',{min:0,step:1,hint:'Optional count'})}</div>${field('Notes / difficulties','notes','','textarea')}${field('Needs another attempt','needsRetry',false,'checkbox')}`;
  openModal({title:'Record question practice',subtitle:'Attempted, solved, and time spent remain separate.',content,onSubmit:async fd=>{const attempted=num(fd,'attempted');const solved=num(fd,'solved');if(solved>attempted)throw new Error('Solved questions cannot exceed attempted questions.');const sid=val(fd,'subjectId')||selectedChapter?.subjectId||chapter(val(fd,'chapterId'))?.subjectId||'';const lid=val(fd,'lectureId')||lectureId;const linkedLecture=lecture(lid);const linkedChapter=linkedLecture?chapter(linkedLecture.chapterId):null;if(val(fd,'chapterId')&&linkedLecture&&linkedLecture.chapterId!==val(fd,'chapterId'))throw new Error('Selected lecture does not belong to the selected chapter.');if(sid&&linkedChapter&&linkedChapter.subjectId!==sid)throw new Error('Selected lecture does not belong to the selected subject.');const practice={id:createId('prac'),category:val(fd,'category'),setName:val(fd,'setName'),remaining:val(fd,'remaining'),subjectId:sid,chapterId:val(fd,'chapterId'),lectureId:lid,date:val(fd,'date')||todayKey(),attempted,solved,minutes:num(fd,'minutes'),important:num(fd,'important'),needsRetry:checked(fd,'needsRetry'),notes:val(fd,'notes'),createdAt:new Date().toISOString()};state.practices.push(practice);await persist();toast('Practice record saved.');}});
}

function reviewCompleteForm(id) {
  const r=state.reviews.find(x=>x.id===id);if(!r)return;const l=lecture(r.lectureId);
  openModal({title:'Complete active review',subtitle:`${l?.title||'Lecture'} · retrieve before you reopen notes`,content:`${field('Recall quality','quality','partial','select',{options:[{value:'difficult',label:'Difficult'},{value:'partial',label:'Partial'},{value:'strong',label:'Strong'}]})}${field('Concepts retrieved','remembered','','textarea')}${field('Concepts still unclear','forgotten','','textarea')}${field('Next review note','notes','','textarea')}`,onSubmit:async fd=>{const quality=val(fd,'quality');r.completedAt=todayKey();r.quality=quality;r.notes=val(fd,'notes');const recall={id:createId('rec'),lectureId:r.lectureId,date:todayKey(),quality,attempts:1,remembered:val(fd,'remembered'),forgotten:val(fd,'forgotten'),nextNote:val(fd,'notes'),createdAt:new Date().toISOString()};state.recalls.push(recall);const next=addDays(new Date(`${todayKey()}T12:00:00`),reviewInterval(quality));state.reviews.push({id:createId('rev'),lectureId:r.lectureId,dueDate:todayKey(next),reason:`Follow-up · ${titleQuality(quality)} recall`,completedAt:null,sourceRecallId:recall.id});await persist();toast(`Review completed. Next suggested review ${formatDate(todayKey(next))}.`);}});
}

function manualReviewForm() {
  if(!state.lectures.length)return toast('Add a lecture before scheduling a review.','error');
  openModal({title:'Schedule a review',content:`${lecturesSelect()}${field('Due date','dueDate',todayKey(),'date',{required:true})}${field('Reason','reason','Planned retrieval','text')}`,onSubmit:async fd=>{state.reviews.push({id:createId('rev'),lectureId:val(fd,'lectureId'),dueDate:val(fd,'dueDate'),reason:val(fd,'reason'),completedAt:null});await persist();toast('Review scheduled.');}});
}

function weeklyGoalForm(weekStart) {
  openModal({title:'Add a weekly outcome',subtitle:`Week starting ${formatDate(weekStart,{day:'numeric',month:'short',year:'numeric'})} · keep it to one clear result`,content:`${field('Outcome','title','','text',{required:true,placeholder:'What meaningful result should be true by week end?'})}${field('Why it matters / measure','description','','textarea')}`,onSubmit:async fd=>{const title=val(fd,'title');if(!title)throw new Error('Add a weekly outcome.');state.weeklyGoals.push({id:createId('wgoal'),weekStart,title,description:val(fd,'description'),done:false,createdAt:new Date().toISOString()});await persist();toast('Weekly outcome added.');}});
}

function taskForm(existing=null, dateOverride='', pillarOverride='') {
  const t=existing;
  openModal({title:t?'Edit task':'Add a task',subtitle:'Give the action a date and a priority. Avoid planning more than the next week.',content:`${field('Task','title',t?.title||'','text',{required:true,placeholder:'The next concrete action'})}${field('Date','date',t?.date||dateOverride||todayKey(),'date',{required:true})}<div class="form-grid">${field('Priority','priority',t?.priority||'medium','select',{options:[{value:'high',label:'High'},{value:'medium',label:'Medium'},{value:'low',label:'Low'}]})}${field('Life pillar','pillar',t?.pillar||pillarOverride,'select',{options:[{value:'',label:'Not assigned'},{value:'rich',label:'Become incredibly rich'},{value:'muscular',label:'Become muscular'},{value:'intelligent',label:'Become intelligent'}]})}</div><div class="form-grid">${field('Category','category',t?.category||'','text',{placeholder:'e.g. Study, admin, training'})}${field('Repeat','recurring',t?.recurring||'none','select',{options:[{value:'none',label:'Does not repeat'},{value:'daily',label:'Daily'},{value:'weekly',label:'Weekly'}]})}</div>${field('Notes','notes',t?.notes||'','textarea')}` ,onSubmit:async fd=>{const title=val(fd,'title');if(!title)throw new Error('Add a task title.');const obj={id:t?.id||createId('task'),title,date:val(fd,'date'),priority:val(fd,'priority'),pillar:val(fd,'pillar'),category:val(fd,'category'),recurring:val(fd,'recurring'),notes:val(fd,'notes'),done:t?.done||false,createdAt:t?.createdAt||new Date().toISOString()};if(t)Object.assign(t,obj);else state.tasks.push(obj);await persist();toast(t?'Task updated.':'Task added.');}});
}

async function toggleTask(id) {
  const t=state.tasks.find(x=>x.id===id);if(!t)return;t.done=!t.done;
  if(t.done&&t.recurring&&t.recurring!=='none'){
    let next=addDays(new Date(`${t.date}T12:00:00`),t.recurring==='daily'?1:7);if(todayKey(next)<=todayKey())next=addDays(new Date(`${todayKey()}T12:00:00`),t.recurring==='daily'?1:7);
    const nextKey=todayKey(next);const exists=state.tasks.some(x=>x.title===t.title&&x.date===nextKey&&x.recurring===t.recurring&&x.pillar===t.pillar);
    if(!exists)state.tasks.push({...t,id:createId('task'),date:nextKey,done:false,createdAt:new Date().toISOString()});
  }
  await persist();toast(t.done?'Task completed.':'Task reopened.');
}

function examForm(existing=null) {
  const selected = existing ? examSubjectIds(existing) : [];
  openModal({title:existing?'Edit exam':'Add exam',subtitle:'Create one examination and attach every subject it covers.',wide:true,content:`${field('Exam name','name',existing?.name||'','text',{required:true,placeholder:'e.g. Semester 1 Examination'})}${subjectCheckboxes(selected,existing?.subjectCoverage||{})}${field('Exam date','date',existing?.date||todayKey(),'date',{required:true})}${field('Syllabus / milestones','notes',existing?.notes||'','textarea')}`,onSubmit:async fd=>{
    const name=val(fd,'name');
    if(!name)throw new Error('Add an exam name.');
    const subjectIds=[...new Set(fd.getAll('subjectIds').map(value=>String(value)).filter(Boolean))];
    if(!subjectIds.length)throw new Error('Select at least one subject for this exam.');
    const knownIds=new Set(state.subjects.map(item=>item.id));
    if(subjectIds.some(id=>!knownIds.has(id)))throw new Error('One or more selected subjects no longer exist. Refresh the form and try again.');
    const subjectCoverage={};
    for(const id of subjectIds){const raw=val(fd,`coverage_${id}`);if(raw===''){subjectCoverage[id]=null;continue;}const coverage=Number(raw);if(!Number.isFinite(coverage)||coverage<0||coverage>100)throw new Error(`Syllabus coverage for ${subject(id)?.name||'a subject'} must be between 0 and 100.`);subjectCoverage[id]=coverage;}
    const obj={id:existing?.id||createId('exam'),name,subjectIds,subjectId:subjectIds[0],subjectCoverage,date:val(fd,'date'),notes:val(fd,'notes')};
    if(existing)Object.assign(existing,obj);else state.exams.push(obj);
    await persist();toast(existing?'Exam updated.':'Exam added.');
  }});
}
function testResultForm(examId) {
  const ex=state.exams.find(x=>x.id===examId);if(!ex)return;
  const linkedSubjects=examSubjectIds(ex).map(id=>subject(id)).filter(Boolean);
  if(!linkedSubjects.length)return toast('Add at least one existing subject to this exam first.','error');
  const subjectDefault=linkedSubjects.length===1?linkedSubjects[0].id:'';
  openModal({title:'Record practice test',subtitle:`${ex.name} · choose the subject this test covers`,content:`${field('Subject','subjectId',subjectDefault,'select',{options:selectOptions(linkedSubjects) ,required:true,hint:'Each practice-test result belongs to one subject. Add separate results for separate subject papers.'})}${field('Test name','name','','text',{required:true,placeholder:'e.g. Mechanics mock test'})}${field('Date','date',todayKey(),'date',{required:true})}<div class=\"form-grid\">${field('Score','score',0,'number',{min:0,step:'any',required:true})}${field('Maximum marks','maxMarks',100,'number',{min:0.01,step:'any',required:true})}</div>${field('Notes','notes','','textarea')}${field('Areas to improve','improvements','','textarea')}`,onSubmit:async fd=>{
    const selectedSubject=val(fd,'subjectId');
    if(!linkedSubjects.some(item=>item.id===selectedSubject))throw new Error('Choose a subject included in this exam.');
    const name=val(fd,'name');if(!name)throw new Error('Add a test name.');
    const score=num(fd,'score');const max=num(fd,'maxMarks');
    if(max<=0||score>max)throw new Error('Score must be between zero and maximum marks.');
    state.testResults.push({id:createId('test'),examId,subjectId:selectedSubject,name,date:val(fd,'date'),score,maxMarks:max,percentage:Math.round(score/max*1000)/10,notes:val(fd,'notes'),improvements:val(fd,'improvements')});
    await persist();toast('Practice-test result saved.');
  }});
}

function sessionForm() {
  const chapterChoices=state.chapters.map(x=>({id:x.id,name:`${subject(x.subjectId)?.name||'Subject'} · ${x.name}`}));
  const lectureChoices=state.lectures.map(x=>({id:x.id,name:lectureLabel(x,state)}));
  openModal({title:'Add study session',subtitle:'Manual entries are useful for study time completed away from the timer.',content:`${dateInput()}<div class="form-grid">${field('Duration (minutes)','minutes',30,'number',{min:1,step:1,required:true})}${field('Activity','activity','general','select',{options:[{value:'lecture',label:'Watching lectures'},{value:'recall',label:'Active recall'},{value:'homework',label:'Homework questions'},{value:'extra',label:'Extra/reference questions'},{value:'revision',label:'Revision'},{value:'general',label:'General study'}]})}</div>${subjectsSelect()}${field('Chapter (optional)','chapterId','','select',{options:selectOptions(chapterChoices)})}${field('Lecture (optional)','lectureId','','select',{options:selectOptions(lectureChoices)})}${field('Notes','notes','','textarea')}`,onSubmit:async fd=>{const minutes=num(fd,'minutes',30);if(!minutes)throw new Error('Enter a duration greater than zero.');const subjectId=val(fd,'subjectId');const lectureId=val(fd,'lectureId');const linkedLecture=lecture(lectureId);const linkedChapter=chapter(val(fd,'chapterId')||linkedLecture?.chapterId);if(lectureId&&val(fd,'chapterId')&&linkedLecture?.chapterId!==val(fd,'chapterId'))throw new Error('Selected lecture does not belong to the selected chapter.');if(subjectId&&linkedChapter&&linkedChapter.subjectId!==subjectId)throw new Error('Selected chapter does not belong to the selected subject.');state.sessions.push({id:createId('sess'),date:val(fd,'date'),durationMs:minutes*60000,activity:val(fd,'activity'),subjectId:subjectId||linkedChapter?.subjectId||'',chapterId:linkedChapter?.id||'',lectureId:lectureId||'',notes:val(fd,'notes'),source:'manual',createdAt:new Date().toISOString()});await persist();toast('Study session saved.');}});
}

async function startTimer() {
  const subjectId=$('#timer-subject')?.value??state.timer.subjectId??'';
  const chapterId=$('#timer-chapter')?.value??state.timer.chapterId??'';
  const lectureId=$('#timer-lecture')?.value??state.timer.lectureId??'';
  const linkedLecture=lecture(lectureId);const linkedChapter=chapter(chapterId||linkedLecture?.chapterId);
  if(lectureId&&chapterId&&linkedLecture?.chapterId!==chapterId)throw new Error('Selected lecture does not belong to the selected chapter.');
  if(subjectId&&linkedChapter&&linkedChapter.subjectId!==subjectId)throw new Error('Selected chapter does not belong to the selected subject.');
  const activity=$('#timer-activity')?.value||state.timer.activity||'general';
  const today=todayKey();const dayBase=state.timer.startedDate===today?Number(state.timer.elapsedAtDayStart??state.timer.elapsedBeforeStart??0):Number(state.timer.elapsedBeforeStart||0);state.timer={...state.timer,subjectId:subjectId||linkedChapter?.subjectId||'',chapterId:linkedChapter?.id||'',lectureId,activity,running:true,startedAt:Date.now(),startedDate:today,elapsedAtDayStart:dayBase};
  await persist();startTimerLoop();toast('Timer started.');
}
async function pauseTimer() {
  state.timer.elapsedBeforeStart=currentTimerMs(state);state.timer.running=false;state.timer.startedAt=null;
  await persist();toast('Timer paused.');
}
async function stopTimer() {
  const ms=currentTimerMs(state);const t=state.timer;const date=t.startedDate||todayKey();
  if(ms>0)state.sessions.push({id:createId('sess'),date,durationMs:ms,activity:t.activity||'general',subjectId:t.subjectId||'',chapterId:t.chapterId||'',lectureId:t.lectureId||'',notes:'',source:'timer',createdAt:new Date().toISOString()});
  state.timer={running:false,startedAt:null,elapsedBeforeStart:0,subjectId:t.subjectId||'',chapterId:t.chapterId||'',lectureId:t.lectureId||'',activity:t.activity||'general'};
  await persist();toast(ms>0?`Session saved · ${formatDuration(ms)}.`:'No elapsed time to save.');
}
async function discardTimer() {
  state.timer={running:false,startedAt:null,elapsedBeforeStart:0,subjectId:state.timer.subjectId||'',chapterId:state.timer.chapterId||'',lectureId:state.timer.lectureId||'',activity:state.timer.activity||'general'};
  await persist();toast('Timer cleared.');
}
function startTimerLoop() {
  clearInterval(timerInterval);timerInterval=setInterval(updateTimerDisplay,1000);
}
function updateTimerDisplay() {
  const node=$('#timer-display');if(!node)return;
  const ms=currentTimerMs(state);const total=Math.floor(ms/1000),h=Math.floor(total/3600),m=Math.floor(total%3600/60),ss=total%60;
  node.textContent=[h,m,ss].map(n=>String(n).padStart(2,'0')).join(':');
}

function habitForm() {
  openModal({title:'Add a routine',subtitle:'Track whether it happened today. XENLYF does not invent streaks.',content:`${field('Routine name','name','','text',{required:true,placeholder:'e.g. Morning walk'})}${field('Cadence','cadence','Daily','text')}`,onSubmit:async fd=>{const name=val(fd,'name');if(!name)throw new Error('Add a routine name.');state.habits.push({id:createId('habit'),name,cadence:val(fd,'cadence')||'Daily',createdAt:new Date().toISOString()});await persist();toast('Routine added.');}});
}
async function toggleHabit(id) {
  const key=todayKey();const current=state.habitLogs.find(x=>x.habitId===id&&x.date===key);
  if(current)current.done=!current.done;else state.habitLogs.push({id:createId('hlog'),habitId:id,date:key,done:true});
  await persist();
}

function visionForm(existing=null) {
  openModal({title:existing?'Edit vision item':'Add vision item',subtitle:'Make the outcome clear, and connect it to action in your planner.',content:`${field('Title','title',existing?.title||'','text',{required:true})}${field('Type','type',existing?.type||'Ambition','select',{options:[{value:'Ambition',label:'Ambition'},{value:'Goal',label:'Goal'},{value:'Milestone',label:'Milestone'},{value:'Visual reference',label:'Visual reference'}]})}${field('Description','description',existing?.description||'','textarea')}${field('Progress reflection','progressNote',existing?.progressNote||'','textarea',{placeholder:'What has changed? What is the next milestone?'})}${field('Target date','targetDate',existing?.targetDate||'','date')}${field('Image / reference URL','imageUrl',existing?.imageUrl||'','url',{placeholder:'https://…'})}`,onSubmit:async fd=>{const name=val(fd,'title');if(!name)throw new Error('Add a title.');const obj={id:existing?.id||createId('vision'),title:name,type:val(fd,'type'),description:val(fd,'description'),progressNote:val(fd,'progressNote'),targetDate:val(fd,'targetDate'),imageUrl:val(fd,'imageUrl')};if(existing)Object.assign(existing,obj);else state.vision.push(obj);await persist();toast(existing?'Vision item updated.':'Vision item added.');}});
}

function observationForm() {
  openModal({title:'Record a data drop',subtitle:'A specific instance is more useful than a broad label about yourself.',content:`${dateInput()}${field('What happened?','what','','textarea',{required:true,placeholder:'Describe the event or behaviour factually.'})}${field('Context / situation','context','','textarea')}${field('Trigger','trigger','','textarea',{placeholder:'What happened immediately before?'})}${field('Effect on work or wellbeing','effect','','textarea')}${field('Pattern noticed','pattern','','textarea',{placeholder:'Record a possibility, not a permanent verdict.'})}`,onSubmit:async fd=>{const what=val(fd,'what');if(!what)throw new Error('Describe the observation.');state.observations.push({id:createId('obs'),date:val(fd,'date'),what,context:val(fd,'context'),trigger:val(fd,'trigger'),effect:val(fd,'effect'),pattern:val(fd,'pattern'),createdAt:new Date().toISOString()});await persist();toast('Observation saved.');}});
}

function problemForm(existing=null) {
  const p=existing||{};
  const content=`${field('Problem / case title','title',p.title||'','text',{required:true})}<div class="form-grid">${field('Nature of problem','nature',p.nature||'Behavioural','select',{options:['Behavioural','Emotional','Academic','Financial','Relationship','Health / routine','External constraint','Other'].map(v=>({value:v,label:v}))})}${field('Emotional impact (%)','impact',p.impact??'','number',{min:0,max:100,step:1})}</div>${field('Control','control',p.control||'Within my control','select',{options:[{value:'Within my control',label:'Within my control'},{value:'Partly within my control',label:'Partly within my control'},{value:'External constraint',label:'Mostly external'}]})}
    <div class="reflection-box" style="margin-bottom:13px"><h3>Observe the pattern</h3>${field('What am I doing wrong?','wrongBehavior',p.wrongBehavior||'','textarea')}${field('What triggers it?','trigger',p.trigger||'','textarea')}${field('Is this a daily or repeated pattern?','dailyPattern',p.dailyPattern||'','textarea')}${field('What is the need / root?','root',p.root||'','textarea')}${field('Similarities with past experiences','similarities',p.similarities||'','textarea')}</div>
    <div class="reflection-box" style="margin-bottom:13px"><h3>Compute the consequences</h3>${field('What should change to avoid the trigger?','avoidTrigger',p.avoidTrigger||'','textarea')}${field('What will I do when the behaviour starts?','whenStarts',p.whenStarts||'','textarea')}${field('How does this damage the long term?','longTermCost',p.longTermCost||'','textarea')}</div>
    <div class="reflection-box"><h3>Repair the system</h3>${field('What should I do instead?','alternative',p.alternative||'','textarea')}${field('How will that benefit me?','benefit',p.benefit||'','textarea')}${field('What can I control or change?','whatControl',p.whatControl||'','textarea')}${field('Emotional coping strategy','strategy',p.strategy||'','textarea')}${field('Next specific action / contingency','nextStep',p.nextStep||'','textarea',{placeholder:'What can be changed tomorrow?'})}<div class="form-grid">${field('Does the solution work long-term?','solutionLongTerm',p.solutionLongTerm||'needs-review','select',{options:[{value:'yes',label:'Yes'},{value:'no',label:'No'},{value:'needs-review',label:'Needs review'}]})}${field('Can I apply it tomorrow?','solutionTomorrow',p.solutionTomorrow||'needs-review','select',{options:[{value:'yes',label:'Yes'},{value:'no',label:'No'},{value:'needs-review',label:'Needs review'}]})}</div>${field('Does it offer long-term satisfaction?','solutionSatisfaction',p.solutionSatisfaction||'needs-review','select',{options:[{value:'yes',label:'Yes'},{value:'no',label:'No'},{value:'needs-review',label:'Needs review'}]})}</div>`;
  openModal({title:existing?'Edit investigation':'Investigate a problem',subtitle:'Follow the source template: observe → compute → realise → capitalise.',content,wide:true,onSubmit:async fd=>{const title=val(fd,'title');if(!title)throw new Error('Name the problem.');const obj={id:p.id||createId('problem'),title,nature:val(fd,'nature'),impact:val(fd,'impact'),control:val(fd,'control'),wrongBehavior:val(fd,'wrongBehavior'),trigger:val(fd,'trigger'),dailyPattern:val(fd,'dailyPattern'),root:val(fd,'root'),similarities:val(fd,'similarities'),avoidTrigger:val(fd,'avoidTrigger'),whenStarts:val(fd,'whenStarts'),longTermCost:val(fd,'longTermCost'),alternative:val(fd,'alternative'),benefit:val(fd,'benefit'),whatControl:val(fd,'whatControl'),strategy:val(fd,'strategy'),nextStep:val(fd,'nextStep'),solutionLongTerm:val(fd,'solutionLongTerm'),solutionTomorrow:val(fd,'solutionTomorrow'),solutionSatisfaction:val(fd,'solutionSatisfaction'),createdAt:p.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()};if(existing)Object.assign(existing,obj);else state.problems.push(obj);await persist();toast(existing?'Investigation updated.':'Investigation saved.');}});
}

function goalForm(pillarId, existing=null) {
  const g=existing||{};
  openModal({title:existing?'Edit long-term goal':'Add a long-term goal',subtitle:'Choose a measurable outcome and define milestones you can act on.',content:`${field('Goal','title',g.title||'','text',{required:true})}${field('Description / why it matters','description',g.description||'','textarea')}${field('Pillar','pillar',g.pillar||pillarId,'select',{options:[{value:'rich',label:'Become incredibly rich'},{value:'muscular',label:'Become muscular'},{value:'intelligent',label:'Become intelligent'}]})}${field('Target date','targetDate',g.targetDate||'','date')}<div class="form-grid">${field('Current value','currentValue',g.currentValue??'','number',{min:0,step:'any'})}${field('Target value','targetValue',g.targetValue??'','number',{min:0,step:'any'})}</div>${field('Unit','unit',g.unit||'','text',{placeholder:'e.g. ₹, kg, books, hours'})}${field('Milestones (one per line)','milestones',Array.isArray(g.milestones)?g.milestones.map(m=>m.text).join('\n'):'','textarea',{placeholder:'First checkpoint\nSecond checkpoint'})}`,onSubmit:async fd=>{const title=val(fd,'title');if(!title)throw new Error('Add a goal title.');const lines=val(fd,'milestones').split('\n').map(x=>x.trim()).filter(Boolean);const old=Array.isArray(g.milestones)?g.milestones:[];const milestones=lines.map(text=>({text,done:old.find(x=>x.text===text)?.done||false}));const obj={id:g.id||createId('goal'),title,description:val(fd,'description'),pillar:val(fd,'pillar'),targetDate:val(fd,'targetDate'),currentValue:val(fd,'currentValue'),targetValue:val(fd,'targetValue'),unit:val(fd,'unit'),milestones,createdAt:g.createdAt||new Date().toISOString()};if(existing)Object.assign(existing,obj);else state.goals.push(obj);await persist();toast(existing?'Goal updated.':'Goal created.');}});
}

function profileForm() {
  openModal({title:'Profile settings',subtitle:'Only used to personalise this local workspace.',content:`${field('Name','name',state.profile.name||'','text',{placeholder:'Your name'})}${field('Primary focus','focus',state.profile.focus||'','text',{placeholder:'What are you prioritising now?'})}${field('Purpose / anchor','purpose',state.profile.purpose||'','textarea',{placeholder:'What is the long-term direction behind your work?'})}${field('When I mess up script','messUpScript',state.profile.messUpScript||'','textarea',{placeholder:'A direct, practical script for your common failure patterns.'})}`,onSubmit:async fd=>{state.profile.name=val(fd,'name');state.profile.focus=val(fd,'focus');state.profile.purpose=val(fd,'purpose');state.profile.messUpScript=val(fd,'messUpScript');await persist();toast('Profile updated.');}});
}


function lectureHistory(id) {
  const l=lecture(id);if(!l)return;const recalls=state.recalls.filter(r=>r.lectureId===id).sort((a,b)=>b.date.localeCompare(a.date));const reviews=state.reviews.filter(r=>r.lectureId===id).sort((a,b)=>(b.completedAt||b.dueDate).localeCompare(a.completedAt||a.dueDate));const practice=state.practices.filter(p=>p.lectureId===id);
  const rows=recalls.map(r=>`<div class="reflection-item"><strong>${formatDate(r.date)} · ${e(titleQuality(r.quality))} recall</strong><p>${e(r.remembered||'No remembered concepts logged.')}</p>${r.forgotten?`<p>Needs work: ${e(r.forgotten)}</p>`:''}${r.nextNote?`<p>Next: ${e(r.nextNote)}</p>`:''}</div>`).join('');
  openModal({title:`History · ${l.title}`,subtitle:`${lectureLabel(l,state)}`,wide:true,content:`<div class="grid grid-2"><div class="metric"><div class="panel-kicker">Recall sessions</div><div class="metric-value">${recalls.length}</div></div><div class="metric"><div class="panel-kicker">Practice records</div><div class="metric-value">${practice.length}</div></div></div><div class="section-row"><h2>Recall history</h2></div>${rows||'<p class="page-subtitle">No recall sessions recorded yet.</p>'}<div class="section-row"><h2>Review history</h2></div>${reviews.map(r=>`<div class="review-line"><strong>${e(r.reason||'Review')}</strong><span class="tag ${r.completedAt?'green':'gold'}">${r.completedAt?`Completed ${formatDate(r.completedAt)}`:`Due ${formatDate(r.dueDate)}`}</span></div>`).join('')||'<p class="page-subtitle">No reviews scheduled.</p>'}`});
}

function searchWorkspace(query) {
  const q=query.toLowerCase().trim();if(!q)return;
  const results=[];
  state.subjects.forEach(x=>{if(x.name.toLowerCase().includes(q))results.push({type:'Subject',name:x.name,action:`search-subject:${x.id}`});});
  state.chapters.forEach(x=>{if(x.name.toLowerCase().includes(q))results.push({type:'Chapter',name:x.name,action:`search-learning:${x.id}`});});
  state.lectures.forEach(x=>{if(x.title.toLowerCase().includes(q))results.push({type:'Lecture',name:x.title,action:`search-lecture:${x.id}`});});
  state.tasks.forEach(x=>{if(x.title.toLowerCase().includes(q))results.push({type:'Task',name:x.title,action:`search-task:${x.id}`});});
  state.goals.forEach(x=>{if(x.title.toLowerCase().includes(q))results.push({type:'Goal',name:x.title,action:`search-command:${x.id}`});});
  openModal({title:`Search · ${query}`,subtitle:`${results.length} result${results.length===1?'':'s'} in your local workspace`,content:results.length?`<div class="grid" style="gap:7px">${results.slice(0,30).map(r=>`<button type="button" class="button button-secondary" style="justify-content:space-between" data-action="${r.action}"><span>${e(r.name)}</span><span class="tag">${r.type}</span></button>`).join('')}</div>`:'<p class="page-subtitle">No matching subjects, chapters, lectures, tasks, or goals found.</p>'});
}

function downloadBackup() {
  const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`xenlyf-backup-${todayKey()}.json`;document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);toast('Backup download started.');
}
async function copyBackup() {
  const text=JSON.stringify(state,null,2);
  try { await navigator.clipboard.writeText(text);toast('Backup JSON copied.'); }
  catch { openModal({title:'Copy backup JSON',subtitle:'Clipboard access was not available. Select and copy the text below.',content:`<textarea rows="12" readonly style="width:100%;background:var(--surface-2);color:var(--ink);border:1px solid var(--line);border-radius:9px;padding:10px">${e(text)}</textarea>`}); }
}
function importBackup() { $('#import-file')?.click(); }
async function handleImport(file) {
  if(!file)return;
  try {
    const parsed=JSON.parse(await file.text());const imported=normaliseState(parsed);
    confirmDialog({title:'Replace local workspace?',message:'Import replaces all current XENLYF records and settings in this browser. Export the current workspace first if you need to keep it.',confirmLabel:'Replace data',destructive:true,onConfirm:async()=>{state=imported;page=state.ui.activePage||'today';await persist();toast('Backup restored successfully.');}});
  } catch(error) { toast(`Import rejected: ${error.message}`,'error'); }
  $('#import-file').value='';
}

function toggleMilestone(goalId,index) {
  const g=state.goals.find(x=>x.id===goalId);if(!g||!g.milestones?.[index])return;g.milestones[index].done=!g.milestones[index].done;persist();
}

async function handleAction(action) {
  if(!action)return;
  if(action==='toggle-menu') { $('#sidebar')?.classList.toggle('open'); return; }
  if(action==='new-subject') return subjectForm();
  if(action.startsWith('edit-subject:')) return subjectForm(subject(action.split(':')[1]));
  if(action.startsWith('delete-subject:')) {const id=action.split(':')[1];const item=subject(id);if(!item)return;return confirmDialog({title:'Delete subject and its learning records?',message:`This removes ${item.name}, its chapters and lectures, subject-specific test results, and its link to any multi-subject exams. Exams with other subjects will remain. Export a backup first if you need to keep these records.`,confirmLabel:'Delete subject',destructive:true,onConfirm:async()=>{const chapterIds=state.chapters.filter(x=>x.subjectId===id).map(x=>x.id);const lectureIds=state.lectures.filter(x=>chapterIds.includes(x.chapterId)).map(x=>x.id);state.subjects=state.subjects.filter(x=>x.id!==id);state.chapters=state.chapters.filter(x=>!chapterIds.includes(x.id));state.lectures=state.lectures.filter(x=>!lectureIds.includes(x.id));state.recalls=state.recalls.filter(x=>!lectureIds.includes(x.lectureId));state.reviews=state.reviews.filter(x=>!lectureIds.includes(x.lectureId));state.practices=state.practices.filter(x=>x.subjectId!==id&&!lectureIds.includes(x.lectureId));const examRecords=detachSubjectFromExams(id,state.exams,state.testResults);state.exams=examRecords.exams;state.testResults=examRecords.testResults;await persist();toast('Subject deleted. Multi-subject exams with other subjects were kept.');}});}
  if(action.startsWith('delete-chapter:')) {const id=action.split(':')[1];const item=chapter(id);if(!item)return;return confirmDialog({title:'Delete chapter?',message:`This removes ${item.name}, its lectures, and all associated recall, review, and question-practice records.`,confirmLabel:'Delete chapter',destructive:true,onConfirm:async()=>{const lectureIds=state.lectures.filter(x=>x.chapterId===id).map(x=>x.id);state.chapters=state.chapters.filter(x=>x.id!==id);state.lectures=state.lectures.filter(x=>x.chapterId!==id);state.recalls=state.recalls.filter(x=>!lectureIds.includes(x.lectureId));state.reviews=state.reviews.filter(x=>!lectureIds.includes(x.lectureId));state.practices=state.practices.filter(x=>x.chapterId!==id&&!lectureIds.includes(x.lectureId));await persist();toast('Chapter deleted.');}});}
  if(action.startsWith('delete-lecture:')) {const id=action.split(':')[1];const item=lecture(id);if(!item)return;return confirmDialog({title:'Delete lecture?',message:`This removes ${item.title} and its recall, review, and question-practice history.`,confirmLabel:'Delete lecture',destructive:true,onConfirm:async()=>{state.lectures=state.lectures.filter(x=>x.id!==id);state.recalls=state.recalls.filter(x=>x.lectureId!==id);state.reviews=state.reviews.filter(x=>x.lectureId!==id);state.practices=state.practices.filter(x=>x.lectureId!==id);await persist();toast('Lecture deleted.');}});}
  if(action.startsWith('new-chapter:')) return chapterForm(action.split(':')[1]);
  if(action.startsWith('edit-chapter:')) {const ch=chapter(action.split(':')[1]);return chapterForm(ch?.subjectId,ch);}
  if(action.startsWith('new-lecture:')) return lectureForm(action.split(':')[1]);
  if(action.startsWith('edit-lecture:')) return lectureForm(lecture(action.split(':')[1])?.chapterId,lecture(action.split(':')[1]));
  if(action.startsWith('lecture-menu:')) return lectureActions(action.split(':')[1]);
  if(action.startsWith('lecture-history:')) return lectureHistory(action.split(':')[1]);
  if(action.startsWith('toggle-lecture:')) {const l=lecture(action.split(':')[1]);if(l){l.status=l.status==='completed'?'planned':'completed';l.completedAt=l.status==='completed'?todayKey():null;await persist();toast(l.status==='completed'?'Lecture marked complete.':'Lecture reopened.');}return;}
  if(action.startsWith('new-recall:')) return recallForm(action.split(':')[1]);
  if(action.startsWith('new-practice-lecture:')) return practiceForm({lectureId:action.split(':')[1]});
  if(action==='new-practice') return practiceForm();
  if(action==='new-task') return taskForm();
  if(action.startsWith('new-task-date:')) return taskForm(null,action.split(':')[1]);
  if(action.startsWith('new-pillar-task:')) return taskForm(null,'',action.split(':')[1]);
  if(action.startsWith('edit-task:')) return taskForm(state.tasks.find(x=>x.id===action.split(':')[1]));
  if(action.startsWith('delete-task:')) {const id=action.split(':')[1];const task=state.tasks.find(x=>x.id===id);return confirmDialog({title:'Delete task?',message:`Remove “${task?.title||'this task'}” from your planner?`,confirmLabel:'Delete task',destructive:true,onConfirm:async()=>{state.tasks=state.tasks.filter(x=>x.id!==id);await persist();}});}
  if(action==='week-prev'){weekOffset--;render();return;}
  if(action==='week-next'){weekOffset++;render();return;}
  if(action.startsWith('new-weekly-goal:'))return weeklyGoalForm(action.split(':')[1]);
  if(action.startsWith('toggle-weekly-goal:')){const g=state.weeklyGoals.find(x=>x.id===action.split(':')[1]);if(g){g.done=!g.done;await persist();}return;}
  if(action.startsWith('delete-weekly-goal:')){const id=action.split(':')[1];return confirmDialog({title:'Delete weekly outcome?',message:'Remove this outcome from the selected week?',confirmLabel:'Delete outcome',destructive:true,onConfirm:async()=>{state.weeklyGoals=state.weeklyGoals.filter(x=>x.id!==id);await persist();}});}
  if(action.startsWith('toggle-task:')) return toggleTask(action.split(':')[1]);
  if(action.startsWith('focus-task:')) {await navigate('planner');return;}
  if(action.startsWith('focus-lecture:')) {await navigate('learning');return lectureActions(action.split(':')[1]);}
  if(action.startsWith('complete-review:')) return reviewCompleteForm(action.split(':')[1]);
  if(action==='new-review') return manualReviewForm();
  if(action==='new-exam') return examForm();
  if(action.startsWith('edit-exam:')) return examForm(state.exams.find(x=>x.id===action.split(':')[1]));
  if(action.startsWith('new-test:')) return testResultForm(action.split(':')[1]);
  if(action.startsWith('view-tests:')) {const id=action.split(':')[1];const ex=state.exams.find(x=>x.id===id);const list=state.testResults.filter(x=>x.examId===id).sort((a,b)=>b.date.localeCompare(a.date));return openModal({title:`Test history · ${ex?.name||'Exam'}`,wide:true,content:list.map(t=>`<div class="reflection-item"><strong>${e(t.name)} · ${t.percentage}% (${t.score}/${t.maxMarks})</strong><small class="field-hint">${e(subject(t.subjectId)?.name||'Subject not assigned')} · ${formatDate(t.date)}</small><p>${e(t.notes||'')}</p>${t.improvements?`<p>Improve: ${e(t.improvements)}</p>`:''}</div>`).join('')||'<p>No test results yet.</p>'});}
  if(action.startsWith('delete-exam:')) {const id=action.split(':')[1];const ex=state.exams.find(x=>x.id===id);return confirmDialog({title:'Delete exam?',message:`This removes ${ex?.name||'the exam'} and its practice test records.`,confirmLabel:'Delete exam',destructive:true,onConfirm:async()=>{state.exams=state.exams.filter(x=>x.id!==id);state.testResults=state.testResults.filter(x=>x.examId!==id);await persist();}});}
  if(action==='new-session') return sessionForm();
  if(action==='timer-start') return startTimer();
  if(action==='timer-pause') return pauseTimer();
  if(action==='timer-stop') return stopTimer();
  if(action==='timer-discard') return confirmDialog({title:'Discard timer?',message:'The current unsaved timer duration will be discarded.',confirmLabel:'Discard time',destructive:true,onConfirm:discardTimer});
  if(action==='new-habit') return habitForm();
  if(action.startsWith('toggle-habit:')) return toggleHabit(action.split(':')[1]);
  if(action.startsWith('delete-habit:')) {const id=action.split(':')[1];return confirmDialog({title:'Delete routine?',message:'This removes the routine and its completion history.',confirmLabel:'Delete',destructive:true,onConfirm:async()=>{state.habits=state.habits.filter(x=>x.id!==id);state.habitLogs=state.habitLogs.filter(x=>x.habitId!==id);await persist();}});}
  if(action==='new-vision') return visionForm();
  if(action.startsWith('edit-vision:')) return visionForm(state.vision.find(x=>x.id===action.split(':')[1]));
  if(action==='new-observation') return observationForm();
  if(action==='new-problem') return problemForm();
  if(action.startsWith('edit-problem:')) return problemForm(state.problems.find(x=>x.id===action.split(':')[1]));
  if(action.startsWith('new-goal:')) return goalForm(action.split(':')[1]);
  if(action.startsWith('edit-goal:')) return goalForm('',state.goals.find(x=>x.id===action.split(':')[1]));
  if(action.startsWith('toggle-milestone:')) return;
  if(action==='edit-profile') return profileForm();
  if(action==='open-guide') {state.ui.onboardingDismissed=true;await persist({rerender:false});closeModal();return navigate('guide');}
  if(action==='mark-principle') {const today=todayKey();const exists=state.principleLogs.some(x=>x.date===today);if(!exists)state.principleLogs.push({id:createId('plog'),date:today,principleIndex:new Date().getDate()%7,applied:true});await persist();toast('Principle marked as applied.');return;}
  if(action.startsWith('theme:')) {state.settings.theme=action.split(':')[1];await persist();toast('Theme updated.');return;}
  if(action==='calendar-prev') {calendarMonth=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()-1,1);render();return;}
  if(action==='calendar-next') {calendarMonth=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+1,1);render();return;}
  if(action==='review-unfinished') {const list=state.tasks.filter(t=>!t.done&&t.date<=todayKey());showModalActions('Unfinished tasks',`${list.length} incomplete task(s) are dated today or earlier. Edit them one by one and choose a realistic date.`,list.slice(0,8).map(t=>({label:`Reschedule · ${t.title}`,action:`edit-task:${t.id}`})));return;}
  if(action==='export-json') return downloadBackup();
  if(action==='copy-backup') return copyBackup();
  if(action==='import-json') return importBackup();
  if(action==='ui-reset') return confirmDialog({title:'Reset interface preferences?',message:'This resets the theme and layout preferences only. Your learning records, tasks, goals, and reflections remain untouched.',confirmLabel:'Reset interface',onConfirm:async()=>{state.settings={theme:'system',reminders:false,compact:false,showWeekends:true};await persist();toast('Interface preferences reset.');}});
  if(action==='factory-reset') return confirmDialog({title:'Delete all XENLYF data?',message:'This permanently deletes all records stored by XENLYF in this browser, including learning records, sessions, tasks, goals, and reflections. Export a backup first if you may need it.',confirmLabel:'Delete everything',destructive:true,onConfirm:async()=>{await clearState();state=defaultState();page='today';await persist();toast('Workspace reset.');}});
  if(action.startsWith('search-subject:')) {closeModal();await navigate('learning');return;}
  if(action.startsWith('search-learning:')) {closeModal();await navigate('learning');return;}
  if(action.startsWith('search-lecture:')) {const id=action.split(':')[1];closeModal();await navigate('learning');return lectureActions(id);}
  if(action.startsWith('search-task:')) {const t=state.tasks.find(x=>x.id===action.split(':')[1]);closeModal();return taskForm(t);}
  if(action.startsWith('search-command:')) {closeModal();await navigate('command');return;}
}

document.addEventListener('click', async event => {
  const nav=event.target.closest('[data-page]');if(nav){event.preventDefault();await navigate(nav.dataset.page);return;}
  const action=event.target.closest('[data-action]');if(action){if(action.dataset.action.startsWith('toggle-milestone:'))return;event.preventDefault();try{await handleAction(action.dataset.action);}catch(error){console.error(error);toast(error.message||'Action failed.','error');}}
});

document.addEventListener('submit', async event => {
  if(event.target.id==='script-form'){event.preventDefault();state.profile.messUpScript=String(new FormData(event.target).get('messUpScript')||'').trim();await persist();toast('Your script was saved.');}
  if(event.target.id==='ritual-form'){
    event.preventDefault();const fd=new FormData(event.target);const date=todayKey();let r=state.reflections.find(x=>x.date===date);const obj={date,purpose:val(fd,'purpose'),intention:val(fd,'intention'),priority1:val(fd,'priority1'),priority2:val(fd,'priority2'),priority3:val(fd,'priority3'),evening:val(fd,'evening'),lesson:val(fd,'lesson'),principleReflection:val(fd,'principleReflection'),improvement:val(fd,'improvement'),updatedAt:new Date().toISOString()};if(r)Object.assign(r,obj);else state.reflections.push({id:createId('reflection'),...obj});if(obj.purpose)state.profile.purpose=obj.purpose;await persist();toast('Daily ritual saved.');
  }
});

document.addEventListener('change', async event => {
  const target=event.target;
  if(target.matches('[data-setting]')){
    const key=target.dataset.setting;const next=target.type==='checkbox'?target.checked:target.value;
    if(key==='reminders'&&next&&'Notification' in window&&Notification.permission==='default'){
      const permission=await Notification.requestPermission();
      if(permission!=='granted'){target.checked=false;state.settings.reminders=false;await persist();toast('Browser notifications were not allowed. The preference remains off.','error');return;}
    }
    if(key==='reminders'&&next&&!('Notification' in window)){target.checked=false;toast('This browser does not support notifications.','error');return;}
    state.settings[key]=next;await persist();toast('Preference saved.');return;
  }
  if(target.id==='timer-subject'){state.timer.subjectId=target.value;const selectedChapter=chapter(state.timer.chapterId);const selectedLecture=lecture(state.timer.lectureId);if((selectedChapter&&selectedChapter.subjectId!==target.value)||(selectedLecture&&chapter(selectedLecture.chapterId)?.subjectId!==target.value)){state.timer.chapterId='';state.timer.lectureId='';}await persist();return;}
  if(target.id==='timer-chapter'){state.timer.chapterId=target.value;const selectedChapter=chapter(target.value);if(selectedChapter){state.timer.subjectId=selectedChapter.subjectId;const selectedLecture=lecture(state.timer.lectureId);if(selectedLecture&&selectedLecture.chapterId!==target.value)state.timer.lectureId='';}await persist();return;}
  if(target.id==='timer-lecture'){state.timer.lectureId=target.value;const selectedLecture=lecture(target.value);if(selectedLecture){state.timer.chapterId=selectedLecture.chapterId;state.timer.subjectId=chapter(selectedLecture.chapterId)?.subjectId||state.timer.subjectId;}await persist();return;}
  if(target.id==='timer-activity'){state.timer.activity=target.value;await persist({rerender:false});return;}
  if(target.id==='import-file'&&target.files?.[0])return handleImport(target.files[0]);
  if(target.matches('[data-action^="toggle-milestone:"]')){const [gid,index]=target.dataset.action.split(':').slice(1);const g=state.goals.find(x=>x.id===gid);if(g?.milestones?.[Number(index)]){g.milestones[Number(index)].done=target.checked;await persist();}return;}
});

document.addEventListener('keydown', event => {
  if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();$('#global-search')?.focus();}
  if(event.key==='Enter'&&event.target.id==='global-search'){event.preventDefault();searchWorkspace(event.target.value);}
});


function maybeNotifyDueReviews() {
  if (!state.settings.reminders || !('Notification' in window) || Notification.permission !== 'granted') return;
  const today = todayKey();
  if (state.settings.lastReminderDate === today) return;
  const count = dueReviews(state).length;
  if (!count) return;
  try {
    new Notification('XENLYF · Reviews due', { body: `${count} review${count===1?'':'s'} need your attention. Retrieve first, then check your notes.`, icon: './assets/icons/icon-192.png' });
    state.settings.lastReminderDate = today;
    persist({ rerender: false });
  } catch (error) { console.warn('Could not show browser reminder:', error); }
}

async function init() {
  state=await loadState();page=state.ui.activePage||'today';
  document.body.innerHTML=renderShell(state,page);
  render();
  if(state.timer?.running)startTimerLoop();
  maybeNotifyDueReviews();
  // Save any normalised state and make sure the first visit has a durable database entry.
  await persist({rerender:false});
  if('serviceWorker' in navigator && (location.protocol==='https:'||location.hostname==='localhost')){
    navigator.serviceWorker.register('./sw.js').catch(error=>console.warn('Service worker registration failed:',error));
  }
  // A deliberately non-blocking first-run setup. The full Guide & help page is always available from the top bar, sidebar, and Settings.
  if(!state.ui.onboardingDismissed && !state.subjects.length && !sessionStorage.getItem('xenlyf-welcomed')){
    sessionStorage.setItem('xenlyf-welcomed','1');
    openModal({title:'Set up your workspace',subtitle:'Five small steps. You can skip now and return to the guide later.',content:`${field('Name (optional)','onboardName',state.profile.name||'','text',{placeholder:'How should XENLYF address this workspace?'})}${field('Current focus (optional)','onboardFocus',state.profile.focus||'','text',{placeholder:'What are you prioritising now?'})}${field('Starting theme','onboardTheme',state.settings.theme||'system','select',{options:[{value:'system',label:'System'},{value:'light',label:'Light'},{value:'dark',label:'Dark'},{value:'dracula',label:'Dracula'},{value:'catppuccin',label:'Catppuccin'},{value:'amoled',label:'AMOLED'}]})}<div class="grid grid-2"><div class="reflection-box"><h3>1 · Profile</h3><p>Set your name, focus, and starting theme.</p></div><div class="reflection-box"><h3>2 · Structure</h3><p>Create a subject and its chapters.</p></div><div class="reflection-box"><h3>3 · Learning</h3><p>Set chapter lecture totals and add lectures.</p></div><div class="reflection-box"><h3>4 · Direction</h3><p>Set one measurable goal in the Command Centre.</p></div><div class="reflection-box"><h3>5 · Daily execution</h3><p>Plan the week, record recall, and use Today to choose your next action.</p></div></div><div class="reflection-box" style="margin-top:12px"><h3>Need help while using XENLYF?</h3><p>The full Guide & help page explains what each area does, how to use the controls, and how the daily and weekly workflows fit together.</p><button type="button" class="button button-secondary button-small" data-action="open-guide">Open Guide & help</button></div>`,submitLabel:'Start with a subject',onSubmit:async fd=>{state.profile.name=val(fd,'onboardName');state.profile.focus=val(fd,'onboardFocus');state.settings.theme=val(fd,'onboardTheme')||'system';state.ui.onboardingDismissed=true;await persist();closeModal();subjectForm();return false;}});
    // Explicit skip control remains available even when no data has been entered.
    const host=$('#overlay .modal-body');if(host){const skip=document.createElement('button');skip.type='button';skip.className='text-button';skip.style.marginTop='10px';skip.textContent='Skip for now';skip.addEventListener('click',async()=>{state.ui.onboardingDismissed=true;await persist();closeModal();});host.append(skip);}
  }
}

init().catch(error=>{console.error(error);document.body.innerHTML=`<main style="padding:30px;font:14px system-ui"><h1>XENLYF could not start</h1><p>${e(error.message)}</p><p>Try opening the app in a modern browser with local storage enabled.</p></main>`;});
