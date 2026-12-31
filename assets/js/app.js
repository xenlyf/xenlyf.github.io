import { loadState, saveState, clearState } from './db.js';
import {
  APP_VERSION, defaultState, normaliseState, createId, ensureLecturePlaceholders, todayKey, addDays, parseDate, formatDate, formatTime, formatLiveTime, setFormatPreferences, searchWorkspaceRecords, startOfWeek, formatDuration, sortAcademicStages, chapterLectureCountMode,
  currentTimerMs, currentTimerBreakMs, closeTimerBreak, dueReviews, dueTaskReminders, reminderLeadMinutes, subjectStats, lectureLabel, examSubjectIds, detachSubjectFromExams,
  createInitialReviewSequence, scheduleAfterReview, rebalanceAdaptiveReviews, normalizeReviewQuality, nextTaskDate, taskTimeConflict, rescheduleLinkedReviewTasks, suggestNextTimeSlot, copyOneOffTasksToNextWeek, reorderAcademicStages, isTaskClosed, prioritizeRecoveryTasks, suggestRecoveryDate, nearestExamDateForLecture, detachDeletedLearningLinks, studyLinkOptions, escapeHTML as e,
} from './data.js';
import {
  openModal, closeModal, toast, field, selectOptions, confirmDialog, actionButton, icon,
} from './ui.js';
import { renderShell, renderPage, guideTocMarkup } from './views.js';
import { jsonStringChunks } from './backup.js';
import { readAndNormalizeBackup, commitBackupAfterSave } from './backup-core.js';

let state;
let page = 'today';
let menuOpen = false;
let desktopSidebarOpen = true;
const mobileSidebarLayout = () => window.matchMedia('(max-width: 800px)').matches;
let calendarMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
let weekOffset = 0;
const learningExpandedSubjects = new Set();
const learningExpandedChapters = new Set();
let learningSearchTerm = '';
let timerInterval = null;
let liveClockInterval = null;
let saveQueue = Promise.resolve();
let fallbackStorageNoticeShown = false;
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
  // Snapshot at the moment of the action. Queued writes must not all serialize a
  // later mutable state object, or fast consecutive edits can blur save ordering.
  let snapshot;
  try { snapshot = JSON.parse(JSON.stringify(state)); }
  catch (error) { throw new Error(`This change could not be prepared for saving: ${error.message}`); }
  saveQueue = saveQueue.catch(() => {}).then(() => saveState(snapshot));
  let result;
  try { result = await saveQueue; }
  catch (error) {
    const message = error?.code === 'XENLYF_CONFLICT'
      ? 'Another tab saved newer data, so this stale save was blocked. Export a backup from this tab for reference, close it, and reload; do not import that older backup over newer data without reconciling it.'
      : 'Save failed. Your current page is still open, but this change is not confirmed as saved. Export a backup before closing.';
    toast(message, 'error');
    error.xenlyfSaveNotified = true;
    throw error;
  }
  if (result?.storage === 'localStorage' && !fallbackStorageNoticeShown) {
    fallbackStorageNoticeShown = true;
    toast('Saved using browser fallback storage because IndexedDB was unavailable. Export a JSON backup soon.', 'error');
  }
  if (rerender) render();
  return result;
}

function updateLiveClock() {
  const clock = $('#live-clock');
  if (!clock) return;
  const now = new Date();
  clock.textContent = formatLiveTime(now);
  clock.dateTime = now.toISOString();
}

function startLiveClock() {
  clearInterval(liveClockInterval);
  updateLiveClock();
  liveClockInterval = setInterval(updateLiveClock, 1000);
}

const THEME_BROWSER_COLORS = {
  light: '#f4f7f4', dark: '#101713', dracula: '#242633',
  catppuccin: '#1e1e2e', amoled: '#000000',
};

function applyTheme() {
  const selectedTheme = state.settings.theme || 'system';
  document.documentElement.dataset.theme = selectedTheme;
  try { localStorage.setItem('xenlyf-theme', selectedTheme); } catch { /* IndexedDB preference remains authoritative. */ }
  const effectiveTheme = selectedTheme === 'system'
    ? (window.matchMedia?.('(prefers-color-scheme: dark)')?.matches ? 'dark' : 'light')
    : selectedTheme;
  const themeColor = $('meta[name="theme-color"]');
  if (themeColor) themeColor.content = THEME_BROWSER_COLORS[effectiveTheme] || THEME_BROWSER_COLORS.light;
  const colorScheme = $('meta[name="color-scheme"]');
  if (colorScheme) colorScheme.content = effectiveTheme === 'light' ? 'light' : 'dark';
  document.documentElement.classList.toggle('compact', Boolean(state.settings.compact));
  setFormatPreferences(state.settings);
}

function captureLearningDisclosureState() {
  if (page !== 'learning' || learningSearchTerm) return;
  const library = $('#learning-library');
  if (!library) return;
  $$('[data-learning-subject-panel]', library).forEach(item => {
    if (item.open) learningExpandedSubjects.add(item.dataset.learningSubjectPanel);
    else learningExpandedSubjects.delete(item.dataset.learningSubjectPanel);
  });
  $$('[data-learning-chapter]', library).forEach(item => {
    if (item.open) learningExpandedChapters.add(item.dataset.learningChapter);
    else learningExpandedChapters.delete(item.dataset.learningChapter);
  });
}

function applyLearningLibraryFilter() {
  const library = $('#learning-library');
  if (!library) return;
  const query = String(learningSearchTerm || '').trim().toLocaleLowerCase();
  const subjects = $$('[data-learning-subject]', library);
  subjects.forEach(subjectCard => {
    const subjectMatches = Boolean(query) && String(subjectCard.dataset.learningSubjectName || '').includes(query);
    const subjectPanel = subjectCard.querySelector('[data-learning-subject-panel]');
    let hasVisibleChapter = false;
    $$('[data-learning-chapter]', subjectCard).forEach(chapterCard => {
      const chapterMatches = Boolean(query) && String(chapterCard.dataset.learningChapterName || '').includes(query);
      const lectureRows = $$('.lecture-row[data-learning-lecture-name]', chapterCard);
      const matchingLectures = lectureRows.filter(row => String(row.dataset.learningLectureName || '').includes(query));
      const chapterVisible = !query || subjectMatches || chapterMatches || matchingLectures.length > 0;
      chapterCard.hidden = !chapterVisible;
      lectureRows.forEach(row => {
        row.hidden = Boolean(query) && !subjectMatches && !chapterMatches && !String(row.dataset.learningLectureName || '').includes(query);
      });
      if (query) chapterCard.open = chapterMatches || matchingLectures.length > 0;
      else chapterCard.open = learningExpandedChapters.has(chapterCard.dataset.learningChapter);
      if (chapterVisible) hasVisibleChapter = true;
    });
    subjectCard.hidden = Boolean(query) && !subjectMatches && !hasVisibleChapter;
    if (subjectPanel) {
      subjectPanel.open = query ? (subjectMatches || hasVisibleChapter) : learningExpandedSubjects.has(subjectPanel.dataset.learningSubjectPanel);
    }
  });
}

function render() {
  applyTheme();
  captureLearningDisclosureState();
  const content = $('#page-content');
  if (content) content.innerHTML = renderPage(state, page, {
    calendarMonth,
    weekOffset,
    learningUi: {
      expandedSubjects: [...learningExpandedSubjects],
      expandedChapters: [...learningExpandedChapters],
      searchTerm: learningSearchTerm,
    },
  });
  if (page === 'learning' && learningSearchTerm) applyLearningLibraryFilter();
  $$('.nav-link, .dock-item').forEach(el => {
    const active = el.dataset.page === page;
    el.classList.toggle('active', active);
    if (active) el.setAttribute('aria-current', 'page');
    else el.removeAttribute('aria-current');
  });
  $('.mobile-dock [data-action="toggle-menu"]')?.classList.toggle('active', !['today','learning','study','planner'].includes(page));
  const settingsTopbar = $('.topbar [data-page="settings"]');
  if (settingsTopbar) { if (page === 'settings') settingsTopbar.setAttribute('aria-current', 'page'); else settingsTopbar.removeAttribute('aria-current'); }
  const crumb = $('.crumb strong');
  const pageLabel = ({today:'Today',learning:'Learning',study:'Study time',reviews:'Reviews',planner:'Planner',recovery:'Recovery',ritual:'Ritual & vision',command:'Command centre',problems:'Problem solving',settings:'Settings & data',guide:'Guide & help'})[page] || 'Today';
  if (crumb) crumb.textContent = pageLabel;
  document.title = `XENLYF · ${pageLabel}`;
  const profile = $('.profile-mini span');
  if (profile) profile.textContent = state.profile.name || 'Your workspace';
  const avatar = $('.profile-mini .avatar');
  if (avatar) avatar.textContent = (state.profile.name || 'X').slice(0,1).toUpperCase();
  updateTimerDisplay();
}

function setMenuOpen(open) {
  menuOpen = Boolean(open);
  const mobile = mobileSidebarLayout();
  const sidebar = $('#sidebar');
  const scrim = $('.sidebar-scrim');
  if (mobile) {
    sidebar?.classList.toggle('open', menuOpen);
    scrim?.classList.toggle('visible', menuOpen);
    scrim?.setAttribute('aria-hidden', String(!menuOpen));
    if (scrim) scrim.tabIndex = menuOpen ? 0 : -1;
    document.body.classList.toggle('menu-open', menuOpen);
    document.body.classList.remove('sidebar-collapsed');
  } else {
    desktopSidebarOpen = menuOpen;
    document.body.classList.toggle('sidebar-collapsed', !desktopSidebarOpen);
    document.body.classList.remove('menu-open');
    sidebar?.classList.remove('open');
    scrim?.classList.remove('visible');
    scrim?.setAttribute('aria-hidden', 'true');
    if (scrim) scrim.tabIndex = -1;
  }

  const visible = mobile ? menuOpen : desktopSidebarOpen;
  // Keep a single visible toggle: the top-bar control opens a closed sidebar;
  // the control inside the sidebar closes it once it is open.
  document.body.classList.toggle('sidebar-visible', visible);
  $$('[data-action="toggle-menu"]').forEach(button => {
    button.setAttribute('aria-expanded', String(visible));
    button.setAttribute('aria-label', visible ? 'Hide sidebar' : 'Show sidebar');
    button.setAttribute('title', visible ? 'Hide sidebar' : 'Show sidebar');
  });
  const topbarToggle = $('.topbar .sidebar-toggle');
  if (topbarToggle) {
    topbarToggle.hidden = visible;
    topbarToggle.tabIndex = visible ? -1 : 0;
    topbarToggle.setAttribute('aria-hidden', String(visible));
  }
  const closeButton = $('.sidebar-close');
  if (closeButton) {
    closeButton.hidden = !visible;
    closeButton.tabIndex = visible ? 0 : -1;
    closeButton.setAttribute('aria-hidden', String(!visible));
    closeButton.setAttribute('aria-label', 'Hide sidebar');
    closeButton.setAttribute('title', 'Hide sidebar');
  }
}

function toggleSidebar() {
  const visible = mobileSidebarLayout() ? menuOpen : desktopSidebarOpen;
  setMenuOpen(!visible);
}

function resetSectionScroll() {
  const root = document.documentElement;
  const previousScrollBehavior = root.style.scrollBehavior;
  root.style.scrollBehavior = 'auto';
  const targets = [...new Set([
    document.scrollingElement,
    root,
    document.body,
    $('.main'),
    $('#page-content'),
  ].filter(Boolean))];

  const reset = () => {
    targets.forEach(element => {
      if (!element.isConnected && element !== document.scrollingElement) return;
      element.scrollTop = 0;
      element.scrollLeft = 0;
    });
    window.scrollTo(0, 0);
  };

  reset();
  // A second pass after layout prevents the previous section's scroll offset
  // from being restored when the newly rendered section changes page height.
  requestAnimationFrame(() => {
    reset();
    root.style.scrollBehavior = previousScrollBehavior;
  });
}

async function navigate(to) {
  captureLearningDisclosureState();
  page = to;
  state.ui.activePage = to;
  if (mobileSidebarLayout()) setMenuOpen(false);
  await persist();
  resetSectionScroll();
  requestAnimationFrame(() => $('#page-content')?.focus({ preventScroll: true }));
}


let viewportSyncFrame = 0;
function syncViewportLayout() {
  if (viewportSyncFrame) cancelAnimationFrame(viewportSyncFrame);
  viewportSyncFrame = requestAnimationFrame(() => {
    viewportSyncFrame = 0;
    const viewportHeight = Math.max(1, Math.round(window.visualViewport?.height || window.innerHeight || document.documentElement.clientHeight));
    document.documentElement.style.setProperty('--xenlyf-viewport-height', `${viewportHeight}px`);

    if (mobileSidebarLayout()) {
      // A desktop sidebar-open state must not leak into the mobile drawer state.
      setMenuOpen(false);
    } else {
      document.body.classList.remove('menu-open');
      setMenuOpen(desktopSidebarOpen);
    }

    // Force one layout read after the viewport variables and responsive classes settle.
    document.documentElement.getBoundingClientRect();
  });
}
function scheduleViewportSync() {
  syncViewportLayout();
  window.setTimeout(syncViewportLayout, 120);
}
window.addEventListener('resize', syncViewportLayout, { passive: true });
window.addEventListener('orientationchange', scheduleViewportSync, { passive: true });
window.addEventListener('pageshow', syncViewportLayout, { passive: true });
document.addEventListener('fullscreenchange', scheduleViewportSync);
document.addEventListener('webkitfullscreenchange', scheduleViewportSync);
window.visualViewport?.addEventListener('resize', syncViewportLayout, { passive: true });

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

function bindLectureCountMode(selectName, wrapperId, helpId) {
  const select = $(`#field-${selectName}`);
  const wrapper = $(`#${wrapperId}`);
  const help = $(`#${helpId}`);
  if (!select || !wrapper) return;
  const descriptions = {
    known: 'Enter the confirmed total. XENLYF will create numbered lecture entries up to this count, without overwriting any entries you already made.',
    unknown: 'You can leave this blank, or enter a rough estimate (for example 40). XENLYF will create Lecture 1, Lecture 2… entries up to that estimate. The estimate is not treated as confirmed coverage and can be edited later.',
    flexible: 'Use this when you learn from multiple sources or a topic has no meaningful fixed lecture count. Existing lecture records are kept; add entries as needed.',
  };
  const update = () => {
    const mode = select.value;
    const enabled = mode !== 'flexible';
    wrapper.hidden = !enabled;
    const input = wrapper.querySelector('input[name="totalLectures"],input[name="onboardChapterLectures"]');
    if (input) {
      input.disabled = !enabled;
      input.required = mode === 'known';
      input.min = '1';
      input.max = '500';
      input.placeholder = mode === 'known' ? 'e.g. 40' : 'Optional rough estimate, e.g. 40';
    }
    const label = wrapper.querySelector('.field > span');
    if (label) label.textContent = mode === 'known' ? 'Confirmed total lectures' : 'Approximate lecture count (optional)';
    if (help) help.textContent = descriptions[mode] || descriptions.unknown;
  };
  select.addEventListener('change', update);
  update();
}

function chapterForm(subjectId, existing = null) {
  const sub=subject(subjectId || existing?.subjectId);
  if(!sub) return toast('Choose a subject first.','error');
  const stages=sortAcademicStages(state.academicStages||[]);
  const stageOptions=[{value:'unassigned',label:'Not assigned'},...stages.map(stage=>({value:stage.id,label:stage.name}))];
  const countMode=existing ? chapterLectureCountMode(existing) : 'unknown';
  const totalValue=countMode==='known' ? existing?.totalLectures : (existing?.estimatedLectures ?? existing?.totalLectures ?? '');
  openModal({
    title:existing?'Edit chapter':'Add chapter', subtitle:`Inside ${sub.name}`,
    content:`${field('Chapter name','name',existing?.name||'','text',{required:true,placeholder:'e.g. Trigonometry'})}${field('Academic stage','academicStage',existing?.academicStage||'unassigned','select',{options:stageOptions,hint:stages.length?'Choose one of your own stages. Stage describes where the concept belongs in your learning path, independently of its exam mappings.':'You have not created any academic stages yet. Leave this unassigned for now or create your own stage below.'})}<div class="field-inline-action"><button type="button" class="text-button" data-action="manage-academic-stages">${icon('layers',13)} Manage / create stages</button></div>${field('Lecture-count approach','lectureCountMode',countMode,'select',{options:[{value:'known',label:'Known total'},{value:'unknown',label:'Unknown / rough estimate optional'},{value:'flexible',label:'Flexible / no fixed total'}]})}<div id="chapter-total-config">${field(countMode==='known'?'Confirmed total lectures':'Approximate lecture count (optional)','totalLectures',totalValue??'','number',{min:1,max:500,step:1,placeholder:'e.g. 40'})}</div><p class="field-hint" id="chapter-count-mode-help"></p><p class="field-hint">When a count is entered, XENLYF creates numbered lecture entries automatically. You can rename individual entries and change the total later. Existing lecture records are never deleted by lowering an estimate.</p>${(()=>{const candidates=state.chapters.filter(item=>item.id!==existing?.id&&item.subjectId===sub.id);return candidates.length?`<fieldset class="field multi-check-field"><legend>Prerequisite chapters (optional)</legend><div class="multi-check-list">${candidates.map(item=>`<label class="multi-check-option"><input type="checkbox" name="prerequisiteIds" value="${e(item.id)}" ${(existing?.prerequisiteIds||[]).includes(item.id)?'checked':''}><span>${e(item.name)}</span></label>`).join('')}</div><small class="field-hint">Choose chapters that should be understood before this one. Keep this list short and meaningful.</small></fieldset>`:''})()}${field('Important notes','notes',existing?.notes||'','textarea')}`,
    onSubmit:async fd=>{
      const name=val(fd,'name');if(!name)throw new Error('Add a chapter name.');
      const lectureCountMode=val(fd,'lectureCountMode')||'unknown';
      if(!['known','unknown','flexible'].includes(lectureCountMode))throw new Error('Choose a valid lecture-count approach.');
      const academicStage=val(fd,'academicStage')||'unassigned';
      if(academicStage!=='unassigned'&&!state.academicStages.some(stage=>stage.id===academicStage))throw new Error('Choose a stage that still exists.');
      const recorded=state.lectures.filter(l=>l.chapterId===existing?.id).length;
      const rawCount=val(fd,'totalLectures');
      let totalLectures=null;
      let estimatedLectures=null;
      let lastKnownTotal=existing?.lastKnownTotal??null;
      if(lectureCountMode==='known'){
        totalLectures=num(fd,'totalLectures',0);
        if(!Number.isInteger(totalLectures)||totalLectures<1||totalLectures>500)throw new Error('Enter a confirmed whole-number lecture total from 1 to 500.');
        if(existing&&totalLectures<recorded)throw new Error(`This chapter already contains ${recorded} lecture records. The confirmed total cannot be lower.`);
        lastKnownTotal=totalLectures;
      } else if(lectureCountMode==='unknown') {
        if(rawCount!==''){
          estimatedLectures=num(fd,'totalLectures',0);
          if(!Number.isInteger(estimatedLectures)||estimatedLectures<1||estimatedLectures>500)throw new Error('Enter a rough whole-number estimate from 1 to 500, or leave it blank.');
        }
        if(existing&&chapterLectureCountMode(existing)==='known') lastKnownTotal=existing.totalLectures;
      }
      const prerequisiteIds=[...new Set(fd.getAll('prerequisiteIds').map(String))];if(prerequisiteIds.includes(existing?.id))throw new Error('A chapter cannot be its own prerequisite.');const allowedPrerequisites=new Set(state.chapters.filter(item=>item.id!==existing?.id&&item.subjectId===sub.id).map(item=>item.id));if(prerequisiteIds.some(id=>!allowedPrerequisites.has(id)))throw new Error('Choose valid prerequisite chapters from this subject.');const reaches=(from,target,seen=new Set())=>{if(from===target)return true;if(seen.has(from))return false;seen.add(from);const node=state.chapters.find(item=>item.id===from);return (node?.prerequisiteIds||[]).some(next=>reaches(next,target,seen));};if(existing&&prerequisiteIds.some(id=>reaches(id,existing.id)))throw new Error('This prerequisite would create a circular dependency.');const values={name,academicStage,lectureCountMode,totalLectures,estimatedLectures,lastKnownTotal,prerequisiteIds,notes:val(fd,'notes')};
      let savedChapter;
      if(existing){Object.assign(existing,values);savedChapter=existing;}
      else {savedChapter={id:createId('ch'),subjectId:sub.id,...values,createdAt:new Date().toISOString()};state.chapters.push(savedChapter);}
      const targetEntries=lectureCountMode==='known'?totalLectures:lectureCountMode==='unknown'?estimatedLectures:0;
      const generated=ensureLecturePlaceholders(state,savedChapter,targetEntries||0);
      await persist();toast(`${existing?'Chapter updated.':'Chapter added.'}${generated?` ${generated} numbered lecture entr${generated===1?'y':'ies'} created.`:''}`);
    },
  });
  bindLectureCountMode('lectureCountMode','chapter-total-config','chapter-count-mode-help');
}

function manageAcademicStages() {
  const stages=sortAcademicStages(state.academicStages||[]);
  const rows=stages.length?stages.map((stage,index)=>`<div class="academic-stage-row" data-stage-row="${e(stage.id)}"><div class="academic-stage-main"><strong>${e(stage.name)}</strong><small>${state.chapters.filter(ch=>ch.academicStage===stage.id).length} chapter(s) assigned</small></div><div class="academic-stage-actions"><button type="button" class="icon-button academic-stage-move academic-stage-move-up" data-stage-reorder="up" data-stage-id="${e(stage.id)}" aria-label="Move ${e(stage.name)} up" title="Move up" ${index===0?'disabled':''}>${icon('chevron',13)}</button><button type="button" class="icon-button academic-stage-move academic-stage-move-down" data-stage-reorder="down" data-stage-id="${e(stage.id)}" aria-label="Move ${e(stage.name)} down" title="Move down" ${index===stages.length-1?'disabled':''}>${icon('chevron',13)}</button><button type="button" class="icon-button" data-action="edit-academic-stage:${e(stage.id)}" aria-label="Rename ${e(stage.name)}" title="Rename stage">${icon('edit',13)}</button><button type="button" class="icon-button" data-action="delete-academic-stage:${e(stage.id)}" aria-label="Delete ${e(stage.name)}" title="Delete stage">${icon('trash',13)}</button></div></div>`).join(''):'<div class="empty-state"><h3>No academic stages yet</h3><p>Create names that match your own learning journey. You can organise by school class, foundation level, course, term, or any sequence that makes sense to you.</p></div>';
  openModal({title:'Manage academic stages',subtitle:'Create your own learning progression. Use the arrows to change the order shown in chapter forms and the syllabus matrix.',wide:true,content:`<div class="reflection-box"><h3>Stages are yours to define</h3><p>There are no required presets. Add as many stages as you need, in the order you want. A chapter can be assigned to one stage. Exam membership remains a separate mapping.</p></div><div class="academic-stage-list">${rows}</div><button type="button" class="button button-primary" data-action="new-academic-stage">${icon('plus',14)} Add academic stage</button>`});
  // Bind reorder controls directly to the freshly rendered modal. This avoids
  // relying on the generic page action dispatcher for this small modal workflow.
  $('#overlay')?.querySelectorAll('[data-stage-reorder]').forEach(button=>{
    button.addEventListener('click',async event=>{
      event.preventDefault();
      event.stopPropagation();
      button.disabled=true;
      try {
        const result=reorderAcademicStages(state.academicStages,button.dataset.stageId,button.dataset.stageReorder);
        if(!result.moved){toast('This stage is already at that end of the list.','info');button.disabled=false;return;}
        state.academicStages=result.stages;
        await persist({rerender:false});
        manageAcademicStages();
        toast(`“${state.academicStages.find(stage=>stage.id===button.dataset.stageId)?.name||'Stage'}” moved ${button.dataset.stageReorder==='up'?'up':'down'}.`);
      } catch(error) {
        button.disabled=false;
        toast(error.message||'Could not reorder this stage.','error');
      }
    });
  });
}

function academicStageForm(existing=null) {
  const record=existing||{};
  openModal({title:existing?'Rename academic stage':'Create academic stage',subtitle:'Use a name that describes a meaningful step in your learning path.',content:`${field('Stage name','name',record.name||'','text',{required:true,placeholder:'e.g. Foundation, Class 9, Semester 1, Advanced'})}<p class="field-hint">You can use school classes, foundation levels, courses, terms or any structure that fits your preparation.</p>`,onSubmit:async fd=>{const name=val(fd,'name').slice(0,80);if(!name)throw new Error('Enter a stage name.');if(state.academicStages.some(stage=>stage.id!==record.id&&stage.name.toLocaleLowerCase()===name.toLocaleLowerCase()))throw new Error('A stage with that name already exists.');if(existing)existing.name=name;else state.academicStages.push({id:createId('stage'),name,order:state.academicStages.length,createdAt:new Date().toISOString()});await persist({rerender:false});toast(existing?'Academic stage renamed.':'Academic stage created.');closeModal();manageAcademicStages();return false;}});
}

function lectureForm(chapterId, existing = null) {
  const ch=chapter(chapterId||existing?.chapterId); if(!ch)return toast('Choose a chapter first.','error');
  openModal({title:existing?'Edit lecture':'Add lecture',subtitle:`${subject(ch.subjectId)?.name||'Subject'} · ${ch.name}`,content:`${field('Lecture title or number','title',existing?.title||'','text',{required:true,placeholder:'e.g. Lecture 01 — Limits'})}${field('Study notes','notes',existing?.notes||'','textarea')}`,onSubmit:async fd=>{const title=val(fd,'title');if(!title)throw new Error('Add a lecture title.');if(existing)Object.assign(existing,{title,notes:val(fd,'notes')});else state.lectures.push({id:createId('lec'),chapterId:ch.id,title,notes:val(fd,'notes'),status:'planned',createdAt:new Date().toISOString(),completedAt:null});await persist();toast(existing?'Lecture updated.':'Lecture added.');}});
}

function lecturePreparationForm(lectureId) {
  const l=lecture(lectureId);
  if(!l) return toast('Lecture not found.','error');
  if(l.status!=='completed') return toast('Mark the lecture complete before preparing it for review.','error');
  const questions=(l.activeRecallQuestions||[]).join('\n');
  const startedAt=Date.now();
  const previousReviewCount=state.reviews.filter(review=>review.lectureId===l.id).length;
  openModal({
    title:l.prepCompletedAt?'Review preparation checklist':'Prepare this lecture for review',
    subtitle:`${lectureLabel(l,state)} · finish these steps on the day you study the lecture. Reviews are not scheduled until this preparation is saved.`,
    wide:true,
    content:`${l.notes?`<details class="example-details lecture-source-notes"><summary>Open the original lecture notes to reread</summary><div class="example-body"><pre class="lecture-source-notes-content">${e(l.notes)}</pre></div></details>`:''}${field('I have reread my notes and consolidated the key ideas','notesReviewed',Boolean(l.notesReviewedAt),'checkbox')}${field('Consolidated notes / key ideas','consolidatedNotes',l.consolidatedNotes||'','textarea',{required:true,rows:5,placeholder:'Rewrite the core ideas in your own words. Include definitions, derivations, diagrams to revisit, and common mistakes.'})}${field('Active-recall questions (one per line)','activeRecallQuestions',questions,'textarea',{required:true,rows:6,placeholder:'What is the central idea?\nWhy does this method work?\nWhen would I use it?\nWhat are the common traps?'})}${field('Preparation time in minutes (optional override)','minutes','','number',{min:0,step:1,placeholder:'Leave blank to use time spent in this form'})}<p class="field-hint">Workflow: finish the lecture → reread and consolidate notes → write questions you can answer without looking → save. XENLYF then schedules the same-day and next-day retrieval checks. Existing review history is kept. The preparation time is recorded as Active recall in Study Time; enter a number only to override the elapsed form time.</p>`,
    submitLabel:l.prepCompletedAt?'Save preparation':'Complete preparation & schedule reviews',
    onSubmit:async fd=>{
      if(!checked(fd,'notesReviewed')) throw new Error('Confirm that you have reread and consolidated your notes.');
      const consolidatedNotes=val(fd,'consolidatedNotes');
      if(!consolidatedNotes) throw new Error('Add your consolidated notes or key ideas before scheduling reviews.');
      const activeRecallQuestions=val(fd,'activeRecallQuestions').split('\n').map(item=>item.trim()).filter(Boolean).slice(0,100);
      if(!activeRecallQuestions.length) throw new Error('Write at least one active-recall question, one per line.');
      let durationMs;
      const rawMinutes=val(fd,'minutes');
      if(rawMinutes!=='') durationMs=num(fd,'minutes',0)*60000;
      else durationMs=Date.now()-startedAt;
      if(durationMs>4*60*60*1000&&rawMinutes==='') throw new Error('This form was open for over four hours. Enter the actual focused preparation minutes to avoid recording idle time.');
      l.consolidatedNotes=consolidatedNotes.slice(0,20000);
      l.activeRecallQuestions=activeRecallQuestions;
      l.notesReviewedAt=new Date().toISOString();
      l.prepCompletedAt=todayKey();
      l.preparationStatus='ready';
      const tracked=recordLearningSession({lectureId:l.id,activity:'recall',durationMs,notes:'Same-day notes consolidation and active-recall question preparation',source:'lecture-preparation'});
      const created=previousReviewCount===0?createInitialReviewSequence(state,l,todayKey()):[];
      await persist();
      toast(`${l.activeRecallQuestions.length} active-recall question(s) saved.${created.length?` ${created.length} review(s) scheduled.`:' Existing review history was preserved.'}${tracked?' Preparation time added to Study Time.':''}`);
    },
  });
}

function learningResourceForm(existing = null, defaults = {}) {
  const linkedLecture = lecture(existing?.lectureId || defaults.lectureId);
  const linkedChapter = chapter(existing?.chapterId || defaults.chapterId || linkedLecture?.chapterId);
  const selectedSubject = existing?.subjectId || defaults.subjectId || linkedChapter?.subjectId || state.subjects[0]?.id || '';
  const chapterOptions = state.chapters.map(item => ({ id: item.id, name: `${subject(item.subjectId)?.name || 'Subject'} · ${item.name}` }));
  const lectureOptions = state.lectures.map(item => ({ id: item.id, name: lectureLabel(item, state) }));
  const typeOptions = [
    { value: 'article', label: 'Article / webpage' },
    { value: 'video', label: 'Video' },
    { value: 'pdf', label: 'PDF / document' },
    { value: 'course', label: 'Course / lesson' },
    { value: 'other', label: 'Other' },
  ];
  openModal({
    title: existing ? 'Edit learning resource' : 'Add learning resource',
    subtitle: 'Save a trusted source link against the relevant learning area. Only HTTP and HTTPS URLs are accepted.',
    content: `${field('Resource title','title',existing?.title||'','text',{required:true,placeholder:'e.g. Chapter 4 worked examples'})}${field('URL','url',existing?.url||'','url',{required:true,placeholder:'https://…'})}${field('Resource type','type',existing?.type||'article','select',{options:typeOptions})}${field('Subject','subjectId',selectedSubject,'select',{options:selectOptions(state.subjects),required:true})}${field('Chapter (optional)','chapterId',linkedChapter?.id||'','select',{options:selectOptions(chapterOptions)})}${field('Lecture (optional)','lectureId',linkedLecture?.id||'','select',{options:selectOptions(lectureOptions)})}${field('Notes (optional)','notes',existing?.notes||'','textarea',{placeholder:'Why this resource is useful, which section to read, or what to practise.'})}<p class="field-hint">A chapter or lecture link must belong to the selected subject. Resources are included in your JSON backup.</p>`,
    wide: true,
    onSubmit: async fd => {
      const title = val(fd, 'title').slice(0, 160);
      const subjectId = val(fd, 'subjectId');
      const chapterId = val(fd, 'chapterId');
      const lectureId = val(fd, 'lectureId');
      const selectedChapter = chapter(chapterId || lecture(lectureId)?.chapterId);
      const selectedLecture = lecture(lectureId);
      if (!title) throw new Error('Add a resource title.');
      if (!subject(subjectId)) throw new Error('Choose a valid subject.');
      if (selectedChapter && selectedChapter.subjectId !== subjectId) throw new Error('The chapter must belong to the selected subject.');
      if (selectedLecture && selectedLecture.chapterId !== selectedChapter?.id) throw new Error('The lecture must belong to the selected chapter.');
      let url;
      try {
        const parsed = new URL(val(fd, 'url'));
        if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('unsupported protocol');
        url = parsed.href;
      } catch {
        throw new Error('Enter a valid HTTP or HTTPS URL.');
      }
      const obj = {
        id: existing?.id || createId('res'), title, url,
        type: typeOptions.some(item => item.value === val(fd, 'type')) ? val(fd, 'type') : 'other',
        subjectId, chapterId: selectedChapter?.id || '', lectureId: selectedLecture?.id || '',
        notes: val(fd, 'notes').slice(0, 2000),
        createdAt: existing?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      if (existing) Object.assign(existing, obj); else state.learningResources.push(obj);
      await persist();
      toast(existing ? 'Learning resource updated.' : 'Learning resource saved.');
    },
  });
}

function lectureActions(id) {
  const l=lecture(id); if(!l)return;
  const recallCount=state.recalls.filter(r=>r.lectureId===id).length;
  const practiceCount=state.practices.filter(p=>p.lectureId===id).length;
  showModalActions(l.title,`${lectureLabel(l,state)} · ${l.status==='completed'?'Completed':'Not completed'} · ${(l.activeRecallQuestions||[]).length} prepared questions · ${recallCount} recall sessions · ${practiceCount} practice records`,[
    ...(l.status==='completed'?[{label:l.prepCompletedAt?'Edit notes & recall questions':'Prepare notes & recall questions',action:`prepare-lecture:${id}`}]:[]),
    {label:'Record active recall',action:`new-recall:${id}`},
    {label:'Record question practice',action:`new-practice-lecture:${id}`},
    {label:'Edit lecture',action:`edit-lecture:${id}`},
    {label:'View lecture history',action:`lecture-history:${id}`},
  ]);
}

function qualityOptions() {
  return [{value:'again',label:'Again · could not retrieve it'}, {value:'hard',label:'Hard · correct, but difficult or uncertain'}, {value:'good',label:'Good · correct with some effort'}, {value:'easy',label:'Easy · fluent and complete'}];
}

function titleQuality(q){return ({again:'Again',hard:'Hard',good:'Good',easy:'Easy',difficult:'Again',partial:'Hard',strong:'Good'})[q]||'Hard';}

function recordLearningSession({ lectureId, activity, durationMs, notes, source, reviewId = '' }) {
  const duration = Number(durationMs);
  if (!Number.isFinite(duration) || duration < 5000) return false;
  const l=lecture(lectureId);
  const ch=chapter(l?.chapterId);
  state.sessions.push({
    id:createId('sess'), date:todayKey(), durationMs:Math.round(duration),
    activity, subjectId:ch?.subjectId||'', chapterId:ch?.id||'', lectureId:l?.id||'',
    taskId:'', taskTitle:'', notes:String(notes||''), source, reviewId,
    createdAt:new Date().toISOString(),
  });
  return true;
}

function completeReviewRecord(review, {quality, remembered='', forgotten='', notes='', date=todayKey(), attempts=1}) {
  const normalized = normalizeReviewQuality(quality);
  review.completedAt = date;
  review.quality = normalized;
  review.notes = notes;
  const recall = { id:createId('rec'), lectureId:review.lectureId, date, quality:normalized, attempts, remembered, forgotten, nextNote:notes, createdAt:new Date().toISOString(), sourceReviewId:review.id };
  state.recalls.push(recall);
  const next = scheduleAfterReview(state, review, normalized, date);
  // A review scheduled as a Planner task is complete only after its retrieval
  // result is recorded, never from the task checkbox alone.
  state.tasks.filter(task => task.reviewId === review.id && !isTaskClosed(task)).forEach(task => { task.done = true; task.completedAt = date; });
  rebalanceAdaptiveReviews(state, date);
  return next;
}

function recallForm(lectureId) {
  const l=lecture(lectureId); if(!l)return toast('Lecture not found.','error');
  if(l.status!=='completed'||l.preparationStatus!=='ready') return toast('Complete the lecture, reread and consolidate its notes, and prepare active-recall questions before reviewing it.','error');
  openModal({title:'Record active recall',subtitle:`Retrieve first, then compare with your notes · ${l.title}`,content:`${dateInput()}${field('Recall quality','quality','good','select',{options:qualityOptions()})}${field('Attempts / sessions','attempts',1,'number',{min:1,step:1})}${field('Concepts remembered','remembered','','textarea',{placeholder:'What did you retrieve without looking?'})}${field('Concepts forgotten or misunderstood','forgotten','','textarea',{placeholder:'What needs attention?'})}${field('Next review note','nextNote','','textarea',{placeholder:'What should you test next time?'})}<p class="field-hint">New learning is checked the same day and the next day. After that, retrieval quality adjusts the interval. Later reviews are scheduled no later than the nearest exam for this subject.</p>`,onSubmit:async fd=>{
    const date=val(fd,'date')||todayKey();const quality=val(fd,'quality');const attempts=num(fd,'attempts',1);
    let pending=state.reviews.filter(r=>r.lectureId===l.id&&!r.completedAt&&r.dueDate<=date).sort((a,b)=>String(b.learningDate||'').localeCompare(String(a.learningDate||'')))[0];
    if(!pending){createInitialReviewSequence(state,l,date);pending=state.reviews.find(r=>r.lectureId===l.id&&!r.completedAt&&r.phase==='same-day'&&r.dueDate===date);}
    if(pending) completeReviewRecord(pending,{quality,remembered:val(fd,'remembered'),forgotten:val(fd,'forgotten'),notes:val(fd,'nextNote'),date,attempts});
    else state.recalls.push({id:createId('rec'),lectureId:l.id,date,quality:normalizeReviewQuality(quality),attempts,remembered:val(fd,'remembered'),forgotten:val(fd,'forgotten'),nextNote:val(fd,'nextNote'),createdAt:new Date().toISOString()});
    await persist();toast('Recall saved. Your next review has been scheduled from this retrieval result.');
  }});
}

function practiceForm({ lectureId = '', chapterId = '', existing = null, retryFromId = '' } = {}) {
  const retrySource = state.practices.find(item => item.id === retryFromId) || null;
  const linkedLecture = lecture(lectureId || existing?.lectureId || retrySource?.lectureId);
  const linkedChapter = chapter(existing?.chapterId || retrySource?.chapterId || chapterId || linkedLecture?.chapterId);
  const selectedSubject = existing?.subjectId || retrySource?.subjectId || linkedChapter?.subjectId || '';
  const categoryOptions = [
    { value: 'concept', label: 'Conceptual misunderstanding' },
    { value: 'calculation', label: 'Calculation / arithmetic error' },
    { value: 'formula', label: 'Forgotten formula or fact' },
    { value: 'method', label: 'Wrong method / approach' },
    { value: 'misread', label: 'Misread the question' },
    { value: 'careless', label: 'Careless execution' },
    { value: 'time', label: 'Time pressure' },
    { value: 'other', label: 'Other / not sure' },
  ];
  const chapterOptions = state.chapters.filter(item => !selectedSubject || item.subjectId === selectedSubject).map(item => ({ id: item.id, name: item.name }));
  const lectureOptions = state.lectures.filter(item => !linkedChapter || item.chapterId === linkedChapter.id).map(item => ({ id: item.id, name: lectureLabel(item, state) }));
  openModal({
    title: existing ? 'Edit question practice' : retrySource ? 'Record retry attempt' : 'Record question practice',
    subtitle: retrySource ? `New attempt linked to ${retrySource.setName || 'the earlier practice record'}. The original attempt will remain in your history.` : 'Record what you attempted, what you solved, and what needs another attempt.',
    wide: true,
    content: `${dateInput(existing?.date || todayKey())}${field('Subject','subjectId',selectedSubject,'select',{options:selectOptions(state.subjects),required:true})}${field('Chapter (optional)','chapterId',linkedChapter?.id||'','select',{options:selectOptions(chapterOptions)})}${field('Lecture (optional)','lectureId',linkedLecture?.id||'','select',{options:selectOptions(lectureOptions)})}${field('Practice set / source','setName',existing?.setName||retrySource?.setName||'','text',{placeholder:'e.g. Exercise 3, PYQ 2024, worksheet'})}<div class="form-grid">${field('Questions attempted','attempted',existing?.attempted??1,'number',{min:0,step:1,required:true})}${field('Questions solved','solved',existing?.solved??0,'number',{min:0,step:1,required:true})}${field('Questions remaining in this set','remaining',existing?.remaining??'','number',{min:0,step:1})}</div>${field('Main mistake / difficulty','mistakeCategory',existing?.mistakeCategory||retrySource?.mistakeCategory||'','select',{options:[{value:'',label:'No specific mistake / not classified'},...categoryOptions]})}${field('What went wrong?','mistakeNotes',existing?.mistakeNotes||'','textarea',{placeholder:'Describe the specific error or missing idea.'})}${field('Correction / next attempt plan','correction',existing?.correction||retrySource?.correction||'','textarea',{placeholder:'What will you do differently next time?'})}${field('Retry on (optional)','retryDate',existing?.retryDate||'','date')}${field('General notes','notes',existing?.notes||'','textarea')}${retrySource?`<input type="hidden" name="retryOf" value="${e(retrySource.id)}">`:''}`,
    onSubmit: async fd => {
      const subjectId = val(fd,'subjectId');
      const chapterId = val(fd,'chapterId');
      const lectureIdValue = val(fd,'lectureId');
      const ch = chapter(chapterId || lecture(lectureIdValue)?.chapterId);
      const lec = lecture(lectureIdValue);
      if (!subject(subjectId)) throw new Error('Choose a valid subject.');
      if (ch && ch.subjectId !== subjectId) throw new Error('The chapter does not belong to the selected subject.');
      if (lec && lec.chapterId !== ch?.id) throw new Error('The lecture does not belong to the selected chapter.');
      const attempted = num(fd,'attempted');
      const solved = num(fd,'solved');
      const remainingRaw = val(fd,'remaining');
      const remaining = remainingRaw === '' ? null : num(fd,'remaining');
      if (!Number.isInteger(attempted) || !Number.isInteger(solved) || (remaining !== null && !Number.isInteger(remaining))) throw new Error('Question counts must be whole numbers.');
      if (solved > attempted) throw new Error('Solved questions cannot exceed attempted questions.');
      const record = {
        id: existing?.id || createId('prac'), date: val(fd,'date') || todayKey(), subjectId,
        chapterId: ch?.id || '', lectureId: lec?.id || '', setName: val(fd,'setName'),
        attempted, solved, remaining, mistakeCategory: val(fd,'mistakeCategory'),
        mistakeNotes: val(fd,'mistakeNotes'), correction: val(fd,'correction'),
        retryDate: val(fd,'retryDate'), notes: val(fd,'notes'), retryOf: val(fd,'retryOf') || existing?.retryOf || '',
        createdAt: existing?.createdAt || new Date().toISOString(),
      };
      if (existing) Object.assign(existing, record); else state.practices.push(record);
      await persist();
      toast(existing ? 'Practice record updated.' : 'Question practice saved.');
    },
  });
}

function reviewCompleteForm(id) {
  const r=state.reviews.find(x=>x.id===id);if(!r)return;const l=lecture(r.lectureId);
  if(!l||l.status!=='completed'||l.preparationStatus!=='ready') return toast('Complete the lecture preparation checklist before reviewing it.','error');
  const startedAt=Date.now();
  const questions=(l?.activeRecallQuestions||[]).map((question,index)=>`<li>${e(question)}</li>`).join('');
  const questionMarkup=questions?`<details class="example-details" open><summary>Prepared active-recall questions · answer from memory first</summary><div class="example-body"><ol>${questions}</ol></div></details>`:'';
  openModal({title:'Complete active review',subtitle:`${l?.title||'Lecture'} · retrieve before you reopen notes`,wide:true,content:`${questionMarkup}${field('Recall quality','quality','good','select',{options:qualityOptions()})}${field('Concepts retrieved / answers to the prepared questions','remembered','','textarea',{placeholder:'Answer the questions from memory. What could you explain without looking?'})}${field('Concepts still unclear','forgotten','','textarea',{placeholder:'Which prepared questions could you not answer confidently?'})}${field('Next review note','notes','','textarea',{placeholder:'What should you test next time?'})}${field('Minutes spent (optional override)','minutes','','number',{min:0,step:1,placeholder:'Leave blank to use elapsed time in this review form'})}<p class="field-hint">The review is timed from when this form opens and saved automatically as a Revision session in Study Time when you submit. Enter minutes to override elapsed time if you were interrupted. Rate retrieval honestly: Again = could not retrieve; Hard = correct but difficult; Good = correct with normal effort; Easy = fluent and complete. After the same-day and next-day checks, FSRS-7 updates the memory estimate at a 90% target retrievability.</p>`,onSubmit:async fd=>{const quality=val(fd,'quality');const rawMinutes=val(fd,'minutes');const durationMs=rawMinutes!==''?num(fd,'minutes',0)*60000:Date.now()-startedAt;if(durationMs>4*60*60*1000&&rawMinutes==='')throw new Error('This form was open for over four hours. Enter the actual focused review minutes to avoid recording idle time.');const next=completeReviewRecord(r,{quality,remembered:val(fd,'remembered'),forgotten:val(fd,'forgotten'),notes:val(fd,'notes'),date:todayKey()});const tracked=recordLearningSession({lectureId:l?.id,activity:'revision',durationMs,notes:`Retrieval review · ${r.phase||'scheduled review'}`,source:'review',reviewId:r.id});await persist();toast(`${next?`Review saved. Next suggested review: ${formatDate(next.dueDate)}.`:'Review saved. No further review was scheduled beyond the exam date.'}${tracked?' Review time added to Study Time.':''}`);}});
}


function planReviewInPlanner(reviewId) {
  const review = state.reviews.find(item => item.id === reviewId && !item.completedAt);
  if (!review) return toast('This review is no longer active.', 'error');
  const existing = state.tasks.find(task => task.reviewId === reviewId && !task.done && !isTaskClosed(task));
  if (existing) return taskForm(existing);
  const date = review.dueDate < todayKey() ? todayKey() : review.dueDate;
  return taskForm(null, date, '', review);
}

function manualReviewForm() {
  const eligibleLectures=state.lectures.filter(item=>item.status==='completed'&&item.preparationStatus==='ready');
  if(!eligibleLectures.length)return toast('Complete the notes and active-recall preparation checkpoint for a lecture before scheduling its review.','error');
  const lectureOptions=eligibleLectures.map(item=>({id:item.id,name:lectureLabel(item,state)}));
  openModal({title:'Schedule a review',content:`${field('Lecture','lectureId',eligibleLectures[0].id,'select',{options:lectureOptions,required:true})}${field('Due date','dueDate',todayKey(),'date',{required:true})}${field('Reason','reason','Planned retrieval','text')}`,onSubmit:async fd=>{const dueDate=val(fd,'dueDate');const selected=lecture(val(fd,'lectureId'));if(!selected||selected.preparationStatus==='pending')throw new Error('Complete the lecture preparation checkpoint before scheduling this review.');state.reviews.push({id:createId('rev'),lectureId:selected.id,phase:'manual',learningDate:dueDate,targetDate:dueDate,dueDate,reason:val(fd,'reason'),intervalDays:2,completedAt:null,createdAt:new Date().toISOString()});await persist();toast('Review scheduled.');}});
}

function weeklyGoalForm(weekStart) {
  openModal({title:'Add a weekly outcome',subtitle:`Week starting ${formatDate(weekStart,{day:'numeric',month:'short',year:'numeric'})} · keep it to one clear result`,content:`${field('Outcome','title','','text',{required:true,placeholder:'What meaningful result should be true by week end?'})}${field('Why it matters / measure','description','','textarea')}`,onSubmit:async fd=>{const title=val(fd,'title');if(!title)throw new Error('Add a weekly outcome.');state.weeklyGoals.push({id:createId('wgoal'),weekStart,title,description:val(fd,'description'),done:false,createdAt:new Date().toISOString()});await persist();toast('Weekly outcome added.');}});
}

function taskForm(existing=null, dateOverride='', pillarOverride='', reviewOverride=null) {
  const t=existing;
  const oldFrequency=t?.recurrence?.frequency || (t?.recurring && t.recurring!=='none' ? t.recurring : 'none');
  const rule=t?.recurrence || {frequency:oldFrequency,interval:1,weekdays:[],until:'',maxOccurrences:0,occurrenceNumber:1};
  const weekdays=[{value:1,label:'Mon'},{value:2,label:'Tue'},{value:3,label:'Wed'},{value:4,label:'Thu'},{value:5,label:'Fri'},{value:6,label:'Sat'},{value:0,label:'Sun'}];
  const dayChecks=`<div class="field"><span>Repeat on these days (for selected days)</span><div class="weekday-checks">${weekdays.map(day=>`<label class="checkbox-field"><input type="checkbox" name="repeatWeekdays" value="${day.value}" ${rule.weekdays?.includes(day.value)?'checked':''}><span>${day.label}</span></label>`).join('')}</div></div>`;
  openModal({title:t?'Edit task':'Add a task',subtitle:'Give the action a date, a realistic time block, and an optional repeat rule.',wide:true,content:`${field('Task','title',t?.title||(reviewOverride?`Review: ${lecture(reviewOverride.lectureId)?.title||'Study item'}`:''),'text',{required:true,placeholder:'e.g. Solve 20 Mechanics problems'})}${field('Date','date',t?.date||dateOverride||todayKey(),'date',{required:true})}<div class="form-grid">${field('Priority','priority',t?.priority||'medium','select',{options:[{value:'high',label:'High'},{value:'medium',label:'Medium'},{value:'low',label:'Low'}]})}${field('Life pillar','pillar',t?.pillar||pillarOverride,'select',{options:[{value:'',label:'Not assigned'},{value:'rich',label:'Wealth'},{value:'muscular',label:'Strength'},{value:'intelligent',label:'Intelligence'}]})}</div><div class="form-grid">${field('Category','category',t?.category||(reviewOverride?'Review':''),'text',{placeholder:'e.g. Study, admin, training'})}${field('Start time (optional)','startTime',t?.startTime||'','time')}</div><section class="reflection-box"><h3>Learning link (optional)</h3><p class="field-hint">Connect this task to a subject, chapter or lecture. You can then start a linked study session directly from Planner.</p>${field('Subject','subjectId',t?.subjectId||chapter(reviewOverride?.lectureId?lecture(reviewOverride.lectureId)?.chapterId:'')?.subjectId||'','select',{options:selectOptions(state.subjects)})}${field('Chapter','chapterId',t?.chapterId||lecture(reviewOverride?.lectureId)?.chapterId||'','select',{options:selectOptions(state.chapters.map(item=>({id:item.id,name:`${subject(item.subjectId)?.name||'Subject'} · ${item.name}`})))})}${field('Lecture','lectureId',t?.lectureId||reviewOverride?.lectureId||'','select',{options:selectOptions(state.lectures.map(item=>({id:item.id,name:lectureLabel(item,state)})))})}${!reviewOverride&&!t?.reviewId?field('Completing this task also completes the linked lecture','completeLinkedLecture',t?.completeLinkedLecture===true,'checkbox',{hint:'Use only when this task represents finishing that lecture. Completing it opens the same-day notes-consolidation and active-recall question checkpoint; reviews are scheduled only after you finish that preparation.'}):''}</section>${reviewOverride?`<input type="hidden" name="reviewId" value="${e(reviewOverride.id)}"><div class="field-hint">This task is linked to a scheduled review. Completing the review with a retrieval rating will complete the Planner task too.</div>`:t?.reviewId?`<input type="hidden" name="reviewId" value="${e(t.reviewId)}">`:''}<div class="reflection-box task-timebox"><h3>Time block</h3><div class="form-grid">${field('End time','endTime',t?.endTime||'','time')}${field('Suggested block length','suggestDuration',60,'select',{options:[{value:30,label:'30 minutes'},{value:45,label:'45 minutes'},{value:60,label:'60 minutes'},{value:90,label:'90 minutes'},{value:120,label:'2 hours'},{value:150,label:'2.5 hours'},{value:180,label:'3 hours'}]})}</div><div class="header-actions" style="margin:5px 0 9px"><button type="button" class="button button-secondary button-small" data-action="suggest-task-time">${icon('clock',14)} Find next free slot</button></div><p class="field-hint">Choose a start and end time yourself, or use the suggestion to find the next free block between 07:00 and 22:00. The app checks existing tasks, rejects overlaps, and shows the duration in your weekly plan. Leave both times blank for flexible work.</p></div><section class="reflection-box task-recurrence"><h3>Repeat schedule</h3><p class="field-hint">Choose a repeat pattern. Open advanced options for intervals and stop conditions.</p>${field('Repeat','repeatFrequency',rule.frequency||'none','select',{options:[{value:'none',label:'Does not repeat'},{value:'daily',label:'Daily'},{value:'weekly',label:'Weekly'},{value:'weekdays',label:'Weekdays (Mon–Fri)'},{value:'custom',label:'Selected weekdays'},{value:'monthly',label:'Monthly'}]})}<details class="example-details advanced-repeat" ${rule.frequency==='custom'||rule.until||rule.maxOccurrences||Number(rule.interval)>1?'open':''}><summary>Advanced recurrence options</summary><div class="form-grid">${field('Repeat every N days / weeks / months','repeatInterval',rule.interval||1,'number',{min:1,max:52,step:1,hint:'Daily uses days; weekly patterns use weeks; monthly uses months.'})}${field('Maximum occurrences (0 = unlimited)','repeatMax',rule.maxOccurrences||0,'number',{min:0,max:500,step:1})}</div>${dayChecks}<div class="form-grid">${field('Stop on date (optional)','repeatUntil',rule.until||'','date') }<div class="field"><span>How the series advances</span><p class="field-hint">The next occurrence is created when you complete this one. Monthly repeats use the same day number, or the last day of shorter months.</p></div></div><p class="field-hint">Example: selected weekdays Mon/Wed/Fri, every 2 weeks, stop on 30 June, maximum 20 occurrences.</p></details></section>${field('Notes','notes',t?.notes||'','textarea')}`,onSubmit:async fd=>{
    const title=val(fd,'title');if(!title)throw new Error('Add a task title.');
    const date=val(fd,'date');const startTime=val(fd,'startTime');const endTime=val(fd,'endTime');const linkedSubjectId=val(fd,'subjectId');const linkedChapterId=val(fd,'chapterId');const linkedLectureId=val(fd,'lectureId');const linkedChapter=chapter(linkedChapterId||lecture(linkedLectureId)?.chapterId);if(linkedSubjectId&&linkedChapter&&linkedChapter.subjectId!==linkedSubjectId)throw new Error('The selected chapter does not belong to the selected subject.');if(linkedLectureId&&lecture(linkedLectureId)?.chapterId!==linkedChapter?.id)throw new Error('The selected lecture does not belong to the selected chapter.');
    if(Boolean(startTime)!==Boolean(endTime))throw new Error('Set both a start and end time, or leave both blank.');
    if(startTime&&endTime<=startTime)throw new Error('The end time must be later than the start time.');
    if(startTime){const conflict=taskTimeConflict({date,startTime,endTime},state.tasks,t?.id||'');if(conflict)throw new Error(`This block overlaps “${conflict.title}” (${conflict.startTime}–${conflict.endTime}). Choose another time.`);}
    const reviewId=val(fd,'reviewId');
    if(reviewId&&!state.reviews.some(item=>item.id===reviewId&&!item.completedAt))throw new Error('This review is no longer active. Remove the link or choose another task.');
    const frequency=val(fd,'repeatFrequency');const weekdaysPicked=fd.getAll('repeatWeekdays').map(Number);
    if(reviewId&&frequency!=='none')throw new Error('A task linked to one review cannot repeat. Create a separate task for a later review instead.');
    if(frequency==='custom'&&!weekdaysPicked.length)throw new Error('Choose at least one weekday for a selected-days repeat.');
    const until=val(fd,'repeatUntil');if(until&&until<date)throw new Error('The repeat end date cannot be before the first task date.');
    const obj={id:t?.id||createId('task'),title,date,priority:val(fd,'priority'),pillar:val(fd,'pillar'),category:val(fd,'category'),subjectId:linkedSubjectId||linkedChapter?.subjectId||'',chapterId:linkedChapter?.id||'',lectureId:linkedLectureId||'',completeLinkedLecture:Boolean(linkedLectureId && checked(fd,'completeLinkedLecture')),reviewId,startTime,endTime,recurring:frequency,recurrence:{frequency,interval:Math.max(1,Math.min(52,num(fd,'repeatInterval',1))),weekdays:weekdaysPicked,until,maxOccurrences:Math.max(0,Math.min(500,num(fd,'repeatMax',0))),occurrenceNumber:Math.max(1,Number(rule.occurrenceNumber)||1),anchorDay:Math.max(1,Math.min(31,Number(rule.anchorDay)||Number(date.slice(8,10))||1))},notes:val(fd,'notes'),done:t?.done||false,createdAt:t?.createdAt||new Date().toISOString()};
    if(t)Object.assign(t,obj);else state.tasks.push(obj);await persist();toast(t?'Task updated.':'Task added.');
  }});
}

async function prepareTaskStudy(id) {
  const task = state.tasks.find(item => item.id === id);
  if (!task) return;
  const linkedLecture = lecture(task.lectureId);
  const linkedChapter = chapter(task.chapterId || linkedLecture?.chapterId);
  state.timer = { ...state.timer, running: false, startedAt: null, elapsedBeforeStart: Number(state.timer.elapsedBeforeStart || 0), subjectId: task.subjectId || linkedChapter?.subjectId || '', chapterId: linkedChapter?.id || '', lectureId: linkedLecture?.id || '', taskId: task.id, taskTitle: task.title, activity: task.reviewId ? 'recall' : 'homework' };
  await navigate('study');
  toast('Study timer is ready with this task linked. Start when you begin.');
}

function parseDateSafe(value) {
  const [year, month, day] = String(value || '').split('-').map(Number);
  return year && month && day ? new Date(year, month - 1, day) : new Date();
}

function copyDisplayedWeekToNext() {
  const anchor = addDays(new Date(), Number(weekOffset || 0) * 7);
  const displayedWeekStart = startOfWeek(anchor);
  const sourceStart = todayKey(displayedWeekStart);
  const sourceEnd = todayKey(addDays(displayedWeekStart, 6));
  const nextStart = addDays(displayedWeekStart, 7);
  const nextEnd = todayKey(addDays(nextStart, 6));
  const plan = copyOneOffTasksToNextWeek(state.tasks, sourceStart, sourceEnd);
  if (!plan.sourceCount) return toast('There are no tasks in this week to copy.', 'error');
  if (!plan.copies.length && !plan.duplicates && !plan.recurringSkipped) return toast('There are no one-off tasks in this week to copy.', 'error');
  if (!plan.copies.length) return toast('No new tasks were copied. This week contains only recurring tasks or matching tasks already exist in the next week.');
  return confirmDialog({
    title: 'Repeat this week next week?',
    message: `Copy ${plan.copies.length + plan.duplicates} eligible one-off task(s) from ${formatDate(sourceStart)}–${formatDate(sourceEnd)} to ${formatDate(todayKey(nextStart))}–${formatDate(nextEnd)}. New copies start incomplete. ${plan.duplicates} matching task(s) already in the next week are skipped. ${plan.recurringSkipped} task(s) with an existing repeat rule are skipped to avoid duplicate series. Weekly outcomes are not copied; set new outcomes for the new week. Time blocks are preserved unless they conflict with an existing task, in which case the copied task becomes flexible.`,
    confirmLabel: 'Repeat week',
    onConfirm: async () => {
      state.tasks.push(...plan.copies);
      await persist();
      toast(`${plan.copies.length} task(s) copied to next week${plan.duplicates ? ` · ${plan.duplicates} duplicate(s) skipped` : ''}${plan.flexible ? ` · ${plan.flexible} made flexible due to conflicts` : ''}.`);
    },
  });
}

function recoveryTask(taskId) {
  return state.tasks.find(task => task.id === taskId && !task.done && !isTaskClosed(task) && !task.reviewId && task.date < todayKey());
}

function recoveryRescheduleTask(taskId) {
  const task = recoveryTask(taskId);
  if (!task) return toast('This task is no longer in the recovery queue.', 'error');
  const suggestion = suggestRecoveryDate(state, task.id);
  const suggestedDate = suggestion?.date || todayKey();
  const suggestedBlockConflict = taskTimeConflict({ date: suggestedDate, startTime: task.startTime, endTime: task.endTime }, state.tasks, task.id);
  const suggestedStart = suggestedBlockConflict ? '' : (task.startTime || '');
  const suggestedEnd = suggestedBlockConflict ? '' : (task.endTime || '');
  const workloadHint = suggestion
    ? ` Suggested lighter date: ${formatDate(suggestion.date)} (${suggestion.commitments} open commitment${suggestion.commitments === 1 ? '' : 's'}: ${suggestion.taskCount} Planner task(s), ${suggestion.unplannedReviewCount} unplanned review(s), ${suggestion.blockedMinutes} time-blocked minutes). This is only a suggestion; nothing moves until you confirm.`
    : ' Choose a date you can genuinely protect.';
  const blockHint = suggestedBlockConflict ? ' The old time block conflicts on the suggested day, so its times were cleared. You can enter another free block.' : '';
  openModal({
    title: 'Reschedule missed task',
    subtitle: 'Choose a date you can realistically protect. The original missed date stays in the record.',
    content: `${field('New date','date',suggestedDate,'date',{required:true})}<div class="form-grid">${field('Start time (optional)','startTime',suggestedStart,'time')}${field('End time (optional)','endTime',suggestedEnd,'time')}</div><p class="field-hint">Leave both times blank for flexible work. A new date must be today or later. Existing time blocks are checked for conflicts.${workloadHint}${blockHint}</p>`,
    onSubmit: async fd => {
      const date = val(fd, 'date');
      const startTime = val(fd, 'startTime');
      const endTime = val(fd, 'endTime');
      if (!date || date < todayKey()) throw new Error('Choose today or a future date.');
      if (Boolean(startTime) !== Boolean(endTime)) throw new Error('Set both start and end times, or leave both blank.');
      if (startTime && endTime <= startTime) throw new Error('The end time must be later than the start time.');
      const conflict = taskTimeConflict({ date, startTime, endTime }, state.tasks, task.id);
      if (conflict) throw new Error(`This time overlaps “${conflict.title}”. Choose another time or leave the block flexible.`);
      const missedDate = task.date;
      task.originalMissedDate ||= missedDate;
      task.lastMissedDate = missedDate;
      task.recoveryRescheduleCount = Math.max(0, Number(task.recoveryRescheduleCount) || 0) + 1;
      task.lastRecoveredAt = new Date().toISOString();
      task.recoveryStatus = 'rescheduled';
      task.date = date;
      task.startTime = startTime;
      task.endTime = endTime;
      await persist();
      toast(`Task rescheduled for ${formatDate(date)}. It remains incomplete until you do it.`);
    },
  });
}

function recoverySplitTask(taskId) {
  const task = recoveryTask(taskId);
  if (!task) return toast('This task is no longer in the recovery queue.', 'error');
  openModal({
    title: 'Break task into smaller steps',
    subtitle: 'The original task will stay in your records as the parent; the new steps will be added as separate tasks.',
    content: `${field('Smaller steps (one per line)','subtasks','','textarea',{required:true,placeholder:'Open the chapter and list the subtopics\nSolve five basic questions\nCheck answers and record mistakes'})}${field('Date for the new steps','date',todayKey(),'date',{required:true})}<p class="field-hint">Enter 2–10 concrete actions. Keep each one small enough to start without another planning session. New steps are flexible tasks without copied time blocks or repeat rules.</p>`,
    onSubmit: async fd => {
      const lines = val(fd, 'subtasks').split('\n').map(line => line.trim()).filter(Boolean);
      const date = val(fd, 'date');
      if (lines.length < 2) throw new Error('Enter at least two smaller steps, one per line.');
      if (lines.length > 10) throw new Error('Keep the breakdown to 10 steps or fewer.');
      if (!date || date < todayKey()) throw new Error('Choose today or a future date.');
      const missedDate = task.date;
      const created = lines.map(title => ({
        ...task,
        id: createId('task'), title, date, done: false, completedAt: null,
        reviewId: '', startTime: '', endTime: '', completeLinkedLecture: false,
        recurring: 'none', recurrence: { frequency: 'none', interval: 1, weekdays: [], until: '', maxOccurrences: 0, occurrenceNumber: 1, anchorDay: Number(date.slice(8, 10)) || 1 },
        recoveryStatus: '', recoveryRescheduleCount: 0, lastMissedDate: '', lastRecoveredAt: '', parentTaskId: task.id, originalMissedDate: missedDate,
        notes: [task.notes, `Smaller step created from: ${task.title}`].filter(Boolean).join('\n'),
        createdAt: new Date().toISOString(),
      }));
      task.originalMissedDate ||= missedDate;
      task.recoveryStatus = 'split';
      task.splitAt = new Date().toISOString();
      task.splitIntoIds = created.map(item => item.id);
      task.lastRecoveredAt = task.splitAt;
      state.tasks.push(...created);
      await persist();
      toast(`${created.length} smaller tasks created. The original task was retained as their parent record.`);
    },
  });
}

function recoverySkipTask(taskId) {
  const task = recoveryTask(taskId);
  if (!task) return toast('This task is no longer in the recovery queue.', 'error');
  openModal({
    title: 'Intentionally skip this task?',
    subtitle: 'This archives it from active planning without deleting its history or marking it complete.',
    content: `${field('Why are you skipping it?','reason','','textarea',{required:true,placeholder:'No longer relevant, replaced by another action, or not worth doing now.'})}`,
    submitLabel: 'Skip and archive',
    onSubmit: async fd => {
      const reason = val(fd, 'reason');
      if (!reason) throw new Error('Record a short reason before archiving this task.');
      task.originalMissedDate ||= task.date;
      task.recoveryStatus = 'skipped';
      task.skipReason = reason;
      task.skippedAt = new Date().toISOString();
      task.lastRecoveredAt = task.skippedAt;
      await persist();
      toast('Task intentionally skipped and retained in your recovery history.');
    },
  });
}

function recoveryDeferReview(reviewId) {
  const review = state.reviews.find(item => item.id === reviewId && !item.completedAt);
  if (!review) return toast('This review is no longer active.', 'error');
  const tomorrowDate = todayKey(addDays(new Date(), 1));
  const examDate = nearestExamDateForLecture(state, review.lectureId, todayKey());
  const lastReviewDate = examDate ? todayKey(addDays(parseDate(examDate), -1)) : '';
  const reviewWindowDays = examDate
    ? Math.max(1, Math.floor((parseDate(lastReviewDate) - parseDate(tomorrowDate)) / 86400000) + 1)
    : 7;
  const workloadSuggestion = suggestRecoveryDate(state, '', tomorrowDate, reviewWindowDays);
  const defaultDate = workloadSuggestion?.date || tomorrowDate;
  if (examDate && lastReviewDate <= todayKey()) return toast(`This review must be completed today before the exam on ${formatDate(examDate)}. Use Review now.`, 'error');
  const examHint = examDate ? ` The next exam is ${formatDate(examDate)}, so schedule no later than ${formatDate(lastReviewDate)}.` : '';
  const workloadHint = workloadSuggestion
    ? ` Suggested lighter date: ${formatDate(workloadSuggestion.date)} (${workloadSuggestion.commitments} open commitment(s), including ${workloadSuggestion.taskCount} Planner task(s) and ${workloadSuggestion.unplannedReviewCount} unplanned review(s), with ${workloadSuggestion.blockedMinutes} time-blocked minutes). This is advisory; change it to any valid date.`
    : ' Choose a date you can protect.';
  openModal({
    title: 'Reschedule missed review',
    subtitle: 'Deferring changes the due date; it does not count as recall. The next FSRS interval is calculated after you actually complete the review.',
    content: `${field('New review date','date',defaultDate,'date',{required:true})}${field('Reason / context (optional)','reason',review.deferReason||'','textarea',{placeholder:'e.g. Today is already full; protect a 20-minute block tomorrow.'})}<p class="field-hint">Choose tomorrow or a later date. You can also leave the review overdue and use Review now whenever you are ready.${workloadHint}${examHint}</p>`,
    onSubmit: async fd => {
      const date = val(fd, 'date');
      if (!date || date <= todayKey()) throw new Error('Choose tomorrow or a later date, or use Review now to complete it today.');
      if (examDate && date > lastReviewDate) {
        throw new Error(`This review must happen before the upcoming exam. The latest allowed review date is ${formatDate(lastReviewDate)}.`);
      }
      const previousDate = review.dueDate;
      review.originalDueDate ||= previousDate;
      review.lastDeferredFrom = previousDate;
      review.deferCount = Math.max(0, Number(review.deferCount) || 0) + 1;
      review.deferredAt = new Date().toISOString();
      review.deferReason = val(fd, 'reason');
      review.targetDate = date;
      review.dueDate = date;
      rescheduleLinkedReviewTasks(state.tasks, review.id, date);
      await persist();
      toast(`Review moved to ${formatDate(date)}. It is still incomplete.`);
    },
  });
}

async function toggleTask(id) {
  const t = state.tasks.find(x => x.id === id);
  if (!t) return;
  if (t.reviewId) {
    const linkedReview = state.reviews.find(review => review.id === t.reviewId);
    if (linkedReview && !linkedReview.completedAt) {
      return toast('Complete the linked retrieval and record its quality to finish this task.', 'error');
    }
    t.done = Boolean(linkedReview?.completedAt);
    await persist();
    return;
  }
  t.done = !t.done;
  let prepareLectureId = '';
  if (t.done && t.completeLinkedLecture && t.lectureId) {
    const linkedLecture = lecture(t.lectureId);
    if (linkedLecture && linkedLecture.status !== 'completed') {
      linkedLecture.status = 'completed';
      linkedLecture.completedAt = todayKey();
      if (!linkedLecture.prepCompletedAt) {
        linkedLecture.preparationStatus = 'pending';
        prepareLectureId = linkedLecture.id;
      }
    }
  }
  if (t.done) {
    const nextDate = nextTaskDate(t, todayKey());
    if (nextDate) {
      const nextTask = { ...t, id: createId('task'), date: nextDate, done: false, completedAt: null, createdAt: new Date().toISOString(), recurrence: { ...t.recurrence, occurrenceNumber: (Number(t.recurrence?.occurrenceNumber) || 1) + 1 } };
      const duplicate = state.tasks.some(other => other.title === t.title && other.date === nextDate && other.startTime === t.startTime && other.pillar === t.pillar && !other.done);
      if (!duplicate) {
        const clash = taskTimeConflict(nextTask, state.tasks);
        if (clash) { nextTask.startTime = ''; nextTask.endTime = ''; nextTask.notes = [nextTask.notes, `Time block cleared because this occurrence overlapped “${clash.title}”. Set a new time before starting.`].filter(Boolean).join('\n'); toast(`Next repeat was created without a time block because it overlaps “${clash.title}”.`, 'error'); }
        state.tasks.push(nextTask);
      }
    }
  }
  await persist();
  toast(t.done ? 'Task completed.' : 'Task reopened.');
  if(prepareLectureId) lecturePreparationForm(prepareLectureId);
}

function chapterExamMappingForm(chapterId, examId) {
  const ch = chapter(chapterId);
  const ex = state.exams.find(item => item.id === examId);
  if (!ch || !ex) return toast('The selected chapter or exam no longer exists.', 'error');
  if (!examSubjectIds(ex).includes(ch.subjectId)) return toast('This exam does not include the chapter’s subject.', 'error');
  const existing = state.chapterExamMappings.find(item => item.chapterId === ch.id && item.examId === ex.id);
  const subjectName = subject(ch.subjectId)?.name || 'Subject';
  const coverage = Number(existing?.coverage ?? 0);
  openModal({
    title: existing ? 'Update exam-specific chapter progress' : 'Map chapter to examination',
    subtitle: `${subjectName} · ${ch.name} · ${ex.name}`,
    content: `<div class="reflection-box" style="margin-bottom:13px"><h3>One chapter, one learning record</h3><p>This connection records how much of this chapter’s required scope you have prepared for this examination. It does not change the chapter’s lecture completion or progress for any other exam.</p></div>${field('Preparation coverage for this exam (%)','coverage',coverage,'number',{required:true,min:0,max:100,step:1,hint:'0% = not started · 1–99% = in progress · 100% = this chapter’s exam-specific scope covered.'})}${field('What remains / exam-specific notes','notes',existing?.notes||'','textarea',{placeholder:'e.g. Complete this exam’s past questions; revise exceptions and diagrams.'})}${existing?`<div class="mapping-unlink-row"><span class="field-hint">Remove this chapter from this examination without deleting the chapter itself.</span><button type="button" class="button button-danger button-small" data-action="unlink-chapter-exam:${ch.id}:${ex.id}">Unlink from exam</button></div>`:''}`,
    submitLabel: existing ? 'Save progress' : 'Add chapter to exam',
    onSubmit: async fd => {
      const raw = val(fd, 'coverage');
      const nextCoverage = Number(raw);
      if (raw === '' || !Number.isFinite(nextCoverage) || nextCoverage < 0 || nextCoverage > 100) {
        throw new Error('Enter a chapter-specific preparation percentage from 0 to 100.');
      }
      const notes = val(fd, 'notes');
      if (existing) Object.assign(existing, { coverage: nextCoverage, notes, updatedAt: new Date().toISOString() });
      else state.chapterExamMappings.push({ id: createId('cem'), chapterId: ch.id, examId: ex.id, coverage: nextCoverage, notes, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
      await persist();
      toast(existing ? 'Exam-specific chapter progress updated.' : 'Chapter linked to examination.');
    },
  });
}

function examForm(existing=null) {
  const selected = existing ? examSubjectIds(existing) : [];
  openModal({title:existing?'Edit exam':'Add exam',subtitle:'Create one exam record and select the learning areas you want to track within it.',wide:true,content:`${field('Exam name','name',existing?.name||'','text',{required:true,placeholder:'e.g. Semester 1 Examination'})}${subjectCheckboxes(selected,existing?.subjectCoverage||{})}${field('Exam date','date',existing?.date||todayKey(),'date',{required:true})}${field('Syllabus / milestones','notes',existing?.notes||'','textarea')}`,onSubmit:async fd=>{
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
    // Remove chapter links only when their exam no longer includes that chapter's subject.
    state.chapterExamMappings = state.chapterExamMappings.filter(mapping => {
      if (mapping.examId !== obj.id) return true;
      const linkedChapter = chapter(mapping.chapterId);
      return Boolean(linkedChapter && subjectIds.includes(linkedChapter.subjectId));
    });
    rebalanceAdaptiveReviews(state);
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

function updateStudySessionLinkFields(wrapper, changed = '') {
  const subjectSelect = wrapper?.querySelector('[name="subjectId"]');
  const chapterSelect = wrapper?.querySelector('[name="chapterId"]');
  const lectureSelect = wrapper?.querySelector('[name="lectureId"]');
  if (!subjectSelect || !chapterSelect || !lectureSelect) return;

  let subjectId = subjectSelect.value;
  let chapterId = chapterSelect.value;
  let lectureId = lectureSelect.value;

  if (changed === 'subject' && !subjectId) {
    // An unassigned session cannot keep a chapter or lecture relationship.
    chapterId = '';
    lectureId = '';
  } else if (changed === 'chapter') {
    if (!chapterId) lectureId = '';
    else subjectId = chapter(chapterId)?.subjectId || subjectId;
  } else if (changed === 'lecture' && lectureId) {
    const selectedLecture = lecture(lectureId);
    const parentChapter = chapter(selectedLecture?.chapterId);
    if (parentChapter) {
      subjectId = parentChapter.subjectId;
      chapterId = parentChapter.id;
    }
  }

  const choices = studyLinkOptions(state, subjectId, chapterId);
  subjectSelect.value = choices.subjectId;
  const chapterLabel = item => `${subject(item.subjectId)?.name || 'Subject'} · ${item.name}`;
  const setOptions = (select, items, selected, placeholder, getLabel) => {
    const fragment = document.createDocumentFragment();
    const empty = document.createElement('option');
    empty.value = '';
    empty.textContent = placeholder;
    fragment.append(empty);
    for (const item of items) {
      const option = document.createElement('option');
      option.value = item.id;
      option.textContent = getLabel(item);
      fragment.append(option);
    }
    select.replaceChildren(fragment);
    select.value = items.some(item => item.id === selected) ? selected : '';
  };
  setOptions(chapterSelect, choices.chapters, choices.chapterId, 'Not linked', chapterLabel);
  const validLectureId = choices.lectures.some(item => item.id === lectureId) ? lectureId : '';
  setOptions(lectureSelect, choices.lectures, validLectureId, 'Not linked', item => lectureLabel(item, state));
}

function sessionForm() {
  const chapterChoices=state.chapters.map(x=>({id:x.id,name:`${subject(x.subjectId)?.name||'Subject'} · ${x.name}`}));
  const lectureChoices=state.lectures.map(x=>({id:x.id,name:lectureLabel(x,state)}));
  const subjectField = subjectsSelect().replace('<select id="field-subjectId"', '<select id="field-subjectId" data-study-link="subject"');
  const chapterField = field('Chapter (optional)','chapterId','','select',{options:selectOptions(chapterChoices,'id','name','Not linked')}).replace('<select id="field-chapterId"', '<select id="field-chapterId" data-study-link="chapter"');
  const lectureField = field('Lecture (optional)','lectureId','','select',{options:selectOptions(lectureChoices,'id','name','Not linked')}).replace('<select id="field-lectureId"', '<select id="field-lectureId" data-study-link="lecture"');
  openModal({title:'Add study session',subtitle:'Manual entries are useful for study time completed away from the timer.',content:`${dateInput()}<div class="form-grid">${field('Duration (minutes)','minutes',30,'number',{min:1,step:1,required:true})}${field('Activity','activity','general','select',{options:[{value:'lecture',label:'Watching lectures'},{value:'recall',label:'Active recall'},{value:'homework',label:'Homework questions'},{value:'extra',label:'Extra/reference questions'},{value:'revision',label:'Revision'},{value:'general',label:'General study'}]})}</div><div id="study-session-link-fields" class="form-grid">${subjectField}${chapterField}${lectureField}</div>${field('Planner task (optional)','taskId','','select',{options:selectOptions(state.tasks.map(task=>({id:task.id,name:`${task.date} · ${task.title}`})))})}${field('Notes','notes','','textarea')}`,onSubmit:async fd=>{const minutes=num(fd,'minutes',30);if(!minutes)throw new Error('Enter a duration greater than zero.');const taskId=val(fd,'taskId');const linkedTask=state.tasks.find(task=>task.id===taskId);const subjectId=val(fd,'subjectId')||linkedTask?.subjectId||'';const lectureId=val(fd,'lectureId')||linkedTask?.lectureId||'';const linkedLecture=lecture(lectureId);const chapterId=val(fd,'chapterId')||linkedTask?.chapterId||linkedLecture?.chapterId||'';const linkedChapter=chapter(chapterId||linkedLecture?.chapterId);if(lectureId&&chapterId&&linkedLecture?.chapterId!==chapterId)throw new Error('Selected lecture does not belong to the selected chapter.');if(subjectId&&linkedChapter&&linkedChapter.subjectId!==subjectId)throw new Error('Selected chapter does not belong to the selected subject.');if(linkedTask&&((linkedTask.subjectId&&subjectId&&linkedTask.subjectId!==subjectId)||(linkedTask.chapterId&&chapterId&&linkedTask.chapterId!==chapterId)||(linkedTask.lectureId&&lectureId&&linkedTask.lectureId!==lectureId)))throw new Error('The study session links conflict with the selected Planner task.');state.sessions.push({id:createId('sess'),date:val(fd,'date'),durationMs:minutes*60000,activity:val(fd,'activity'),subjectId:subjectId||linkedChapter?.subjectId||'',chapterId:linkedChapter?.id||'',lectureId:lectureId||'',taskId:linkedTask?.id||'',taskTitle:linkedTask?.title||'',notes:val(fd,'notes'),source:'manual',createdAt:new Date().toISOString()});await persist();toast('Study session saved.');}});
}

async function startTimer() {
  const subjectId=$('#timer-subject')?.value??state.timer.subjectId??'';
  const chapterId=$('#timer-chapter')?.value??state.timer.chapterId??'';
  const lectureId=$('#timer-lecture')?.value??state.timer.lectureId??'';
  const linkedLecture=lecture(lectureId);const linkedChapter=chapter(chapterId||linkedLecture?.chapterId);
  if(lectureId&&chapterId&&linkedLecture?.chapterId!==chapterId)throw new Error('Selected lecture does not belong to the selected chapter.');
  if(subjectId&&linkedChapter&&linkedChapter.subjectId!==subjectId)throw new Error('Selected chapter does not belong to the selected subject.');
  const activity=$('#timer-activity')?.value||state.timer.activity||'general';
  const today=todayKey();const dayBase=state.timer.startedDate===today?Number(state.timer.elapsedAtDayStart??state.timer.elapsedBeforeStart??0):Number(state.timer.elapsedBeforeStart||0);
  const resumedTimer = closeTimerBreak(state.timer, Date.now());
  state.timer={...resumedTimer,subjectId:subjectId||linkedChapter?.subjectId||'',chapterId:linkedChapter?.id||'',lectureId,activity,running:true,startedAt:Date.now(),startedDate:today,elapsedAtDayStart:dayBase};
  await persist();startTimerLoop();toast('Timer started.');
}
async function pauseTimer() {
  state.timer.elapsedBeforeStart=currentTimerMs(state);state.timer.running=false;state.timer.startedAt=null;state.timer.breakStartedAt=Date.now();
  await persist();startTimerLoop();toast('Timer paused. Break started.');
}
async function stopTimer() {
  const ms=currentTimerMs(state);const t=state.timer;const date=t.startedDate||todayKey();
  const finalizedTimer=closeTimerBreak(t, Date.now());
  if(ms>0)state.sessions.push({id:createId('sess'),date,durationMs:ms,breakDurationMs:finalizedTimer.breakDurationMs||0,breaks:finalizedTimer.breaks||[],activity:t.activity||'general',subjectId:t.subjectId||'',chapterId:t.chapterId||'',lectureId:t.lectureId||'',taskId:t.taskId||'',taskTitle:t.taskTitle||'',notes:'',source:'timer',createdAt:new Date().toISOString()});
  state.timer={running:false,startedAt:null,elapsedBeforeStart:0,breakStartedAt:null,breaks:[],breakDurationMs:0,subjectId:t.subjectId||'',chapterId:t.chapterId||'',lectureId:t.lectureId||'',taskId:'',taskTitle:'',activity:t.activity||'general'};
  clearInterval(timerInterval);await persist();toast(ms>0?`Session saved · ${formatDuration(ms)} focused${finalizedTimer.breakDurationMs?` · ${formatDuration(finalizedTimer.breakDurationMs)} away`:''}.`:'No focused time to save.');
}
async function discardTimer() {
  const t=state.timer;
  state.timer={running:false,startedAt:null,elapsedBeforeStart:0,breakStartedAt:null,breaks:[],breakDurationMs:0,subjectId:t.subjectId||'',chapterId:t.chapterId||'',lectureId:t.lectureId||'',taskId:'',taskTitle:'',activity:t.activity||'general'};
  clearInterval(timerInterval);await persist();toast('Timer and its break history cleared.');
}
function startTimerLoop() {
  clearInterval(timerInterval);timerInterval=setInterval(updateTimerDisplay,1000);
}
function updateTimerDisplay() {
  const timer=state?.timer||{};
  const ms=currentTimerMs(state);const total=Math.floor(ms/1000),h=Math.floor(total/3600),m=Math.floor(total%3600/60),ss=total%60;
  const node=$('#timer-display');if(node)node.textContent=[h,m,ss].map(n=>String(n).padStart(2,'0')).join(':');
  const currentBreakMs=currentTimerBreakMs(timer);
  const breakNode=$('#timer-break-display');
  if(breakNode){breakNode.hidden=!timer.breakStartedAt;breakNode.textContent=`Current break · ${formatDuration(currentBreakMs)}`;}
  const completedBreaks=Array.isArray(timer.breaks)?timer.breaks.length:0;
  const totalBreakMs=Math.max(0,Number(timer.breakDurationMs)||0)+currentBreakMs;
  const summaryNode=$('#timer-break-summary');
  if(summaryNode){summaryNode.hidden=completedBreaks===0&&!timer.breakStartedAt;summaryNode.textContent=`${completedBreaks+(timer.breakStartedAt?1:0)} break${completedBreaks+(timer.breakStartedAt?1:0)===1?'':'s'} · Total away ${formatDuration(totalBreakMs)}`;}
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
  openModal({title:'Record a data drop',subtitle:'Capture an observation from any part of life. One factual sentence is enough; add details only when useful.',wide:true,content:`${dateInput()}${field('Area (optional)','category','other','select',{options:[{value:'other',label:'General / other'},{value:'work-study',label:'Work or study'},{value:'routine',label:'Routine / habits'},{value:'mood',label:'Mood / energy'},{value:'relationships',label:'Relationships / social'},{value:'health',label:'Health / physical state'},{value:'money',label:'Money / practical matters'},{value:'environment',label:'Environment / interruptions'}]})}${field('What did I notice?','what','','textarea',{required:true,placeholder:'Describe what happened without deciding what it means yet.'})}${field('Context / situation','context','','textarea',{placeholder:'What was happening around that moment?'})}${field('Possible trigger','trigger','','textarea',{placeholder:'What happened immediately before, if anything?'})}${field('My response','response','','textarea',{placeholder:'What did I do, say, think or avoid next?'})}${field('Effect / outcome','effect','','textarea',{placeholder:'What happened afterwards? What was affected?'})}${field('Possible pattern (optional)','pattern','','textarea',{placeholder:'A tentative pattern to keep observing. It is not a conclusion yet.'})}<details class="example-details" open><summary>Examples of general data drops</summary><div class="example-body"><strong>Action</strong><p>“I intended to do something, but I did not follow through.”</p><strong>Feeling</strong><p>“I noticed a change in my mood. I am not sure what contributed to it yet.”</p><strong>Decision</strong><p>“I delayed a decision and chose another activity instead.”</p><strong>Interaction</strong><p>“A conversation affected my mood after it ended.”</p><p>These are deliberately broad starting points. Add the specific facts you remember, but do not force an explanation or fill every field.</p></div></details>`,onSubmit:async fd=>{const what=val(fd,'what');if(!what)throw new Error('Describe what you noticed.');state.observations.push({id:createId('obs'),date:val(fd,'date'),category:val(fd,'category')||'other',what,context:val(fd,'context'),trigger:val(fd,'trigger'),response:val(fd,'response'),effect:val(fd,'effect'),pattern:val(fd,'pattern'),createdAt:new Date().toISOString()});await persist();toast('Data drop saved.');}});
}

function problemForm(existing=null) {
  const p=existing||{};
  const content=`<details class="example-details" open><summary>Worked example 1: I keep quitting work after starting</summary><div class="example-body"><strong>What is happening?</strong><p>I make a plan, begin with good intentions, then stop after a short period and avoid returning to the task. This has happened several times, not just once.</p><strong>Trigger / need</strong><p>The task may feel too large, unclear, uncomfortable or unrewarding at the start. Stopping may provide immediate relief. These are hypotheses to test, not facts to assume.</p><strong>Pattern and long-term cost</strong><p>For the next week, record when I stop, what happened just before it, how long I worked, and whether I returned. If the pattern continues, unfinished work accumulates and confidence in the plan may fall.</p><strong>Preventive change</strong><p>Define a clear first action before the work block. Reduce the starting commitment to a realistic 10–15 minute entry task, with the full task broken into smaller steps.</p><strong>Contingency</strong><p>If I notice myself preparing to quit, pause for two minutes, name the obstacle, then choose one: make the next step smaller, ask for help, take a planned break, or reschedule deliberately. If I stop anyway, set a specific restart time instead of declaring the day lost.</p><strong>How to evaluate it</strong><p>Track how often I start, how often I return after an interruption, and whether the smaller entry step helps. Adjust the system from evidence rather than demanding more intensity.</p></div></details><details class="example-details"><summary>Worked example 2: I feel unhappy / dissatisfied</summary><div class="example-body"><strong>Start with the observation, not an explanation</strong><p>“I have been feeling dissatisfied on many days lately.” That describes a state; it does not yet explain why it is happening.</p><strong>Investigate the pattern</strong><p>Note when the feeling appears, what happened that day, which parts of life were involved, what I expected, what was missing, and whether the feeling changes with rest, activity, company or progress.</p><strong>Separate control from influence</strong><p>List what I can change directly, what I can influence over time, and what is currently outside my control. Avoid assuming one achievement, amount of money or relationship change will automatically solve every part of the problem.</p><strong>Choose one practical experiment</strong><p>For the next seven days, schedule one meaningful activity, one small action toward an important goal, and one restorative or social activity. Record whether any of these change the pattern. Keep the experiment modest and review the evidence.</p><strong>When to seek support</strong><p>If low mood or loss of interest is persistent, worsening, or interfering with daily life, consider speaking with someone you trust or a qualified mental-health professional. A journal is not a substitute for support.</p></div></details><details class="example-details"><summary>Worked example 3: I keep delaying an important action</summary><div class="example-body"><strong>Observation</strong><p>I repeatedly postpone a task even though I say it matters. I spend time organising around it, but do not take the first meaningful step.</p><strong>Questions to test</strong><p>Is the next step unclear? Am I worried about the result? Is the task too large? Is there a genuine competing priority? Am I missing information or energy?</p><strong>System repair</strong><p>Write the smallest visible next action, decide when and where it will happen, remove one avoidable obstacle, and use a short start period. If the task is no longer important, consciously remove it rather than carrying it as guilt.</p></div></details>${field('Problem / case title','title',p.title||'','text',{required:true})}<div class="form-grid">${field('Nature of problem','nature',p.nature||'Behavioural','select',{options:['Behavioural','Emotional','Academic','Financial','Relationship','Health / routine','External constraint','Other'].map(v=>({value:v,label:v}))})}${field('Emotional impact (%)','impact',p.impact??'','number',{min:0,max:100,step:1})}</div>${field('Control','control',p.control||'Within my control','select',{options:[{value:'Within my control',label:'Within my control'},{value:'Partly within my control',label:'Partly within my control'},{value:'External constraint',label:'Mostly external'}]})}
    <div class="reflection-box" style="margin-bottom:13px"><h3>Observe the pattern</h3>${field('What behaviour or situation needs attention?','wrongBehavior',p.wrongBehavior||'','textarea',{placeholder:'Describe the action, reaction or situation without judging yourself.'})}${field('What triggers it?','trigger',p.trigger||'','textarea')}${field('Is this a daily or repeated pattern?','dailyPattern',p.dailyPattern||'','textarea')}${field('What is the need / root?','root',p.root||'','textarea')}${field('Similarities with past experiences','similarities',p.similarities||'','textarea')}</div>
    <div class="reflection-box" style="margin-bottom:13px"><h3>Consider the consequences</h3>${field('What should change to avoid the trigger?','avoidTrigger',p.avoidTrigger||'','textarea')}${field('What will I do when the behaviour starts?','whenStarts',p.whenStarts||'','textarea')}${field('What could this affect over time?','longTermCost',p.longTermCost||'','textarea',{placeholder:'Consider time, trust, health, relationships, opportunities or confidence—only what is relevant.'})}</div>
    <div class="reflection-box"><h3>Repair the system</h3>${field('What should I do instead?','alternative',p.alternative||'','textarea')}${field('How will that benefit me?','benefit',p.benefit||'','textarea')}${field('What can I control or change?','whatControl',p.whatControl||'','textarea')}${field('Emotional coping strategy','strategy',p.strategy||'','textarea')}${field('Next specific action / contingency','nextStep',p.nextStep||'','textarea',{placeholder:'What can be changed tomorrow?'})}<div class="form-grid">${field('Does the solution work long-term?','solutionLongTerm',p.solutionLongTerm||'needs-review','select',{options:[{value:'yes',label:'Yes'},{value:'no',label:'No'},{value:'needs-review',label:'Needs review'}]})}${field('Can I apply it tomorrow?','solutionTomorrow',p.solutionTomorrow||'needs-review','select',{options:[{value:'yes',label:'Yes'},{value:'no',label:'No'},{value:'needs-review',label:'Needs review'}]})}</div>${field('Does it offer long-term satisfaction?','solutionSatisfaction',p.solutionSatisfaction||'needs-review','select',{options:[{value:'yes',label:'Yes'},{value:'no',label:'No'},{value:'needs-review',label:'Needs review'}]})}</div>`;
  openModal({title:existing?'Edit investigation':'Investigate a problem',subtitle:'Investigate a repeated behaviour or difficult situation. Use only the fields that help explain this case; separate evidence from assumptions.',content,wide:true,onSubmit:async fd=>{const title=val(fd,'title');if(!title)throw new Error('Name the problem.');const obj={id:p.id||createId('problem'),title,nature:val(fd,'nature'),impact:val(fd,'impact'),control:val(fd,'control'),wrongBehavior:val(fd,'wrongBehavior'),trigger:val(fd,'trigger'),dailyPattern:val(fd,'dailyPattern'),root:val(fd,'root'),similarities:val(fd,'similarities'),avoidTrigger:val(fd,'avoidTrigger'),whenStarts:val(fd,'whenStarts'),longTermCost:val(fd,'longTermCost'),alternative:val(fd,'alternative'),benefit:val(fd,'benefit'),whatControl:val(fd,'whatControl'),strategy:val(fd,'strategy'),nextStep:val(fd,'nextStep'),solutionLongTerm:val(fd,'solutionLongTerm'),solutionTomorrow:val(fd,'solutionTomorrow'),solutionSatisfaction:val(fd,'solutionSatisfaction'),createdAt:p.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()};if(existing)Object.assign(existing,obj);else state.problems.push(obj);await persist();toast(existing?'Investigation updated.':'Investigation saved.');}});
}

function goalForm(pillarId, existing=null) {
  const g=existing||{};
  openModal({title:existing?'Edit long-term goal':'Add a long-term goal',subtitle:'Choose a measurable outcome and define milestones you can act on.',content:`<details class="example-details"><summary>Example: measurable long-term goal</summary><div class="example-body"><strong>Goal</strong><p>Publish three useful portfolio projects by 30 June.</p><strong>Why it matters</strong><p>Build proof of skill that can support better work opportunities.</p><strong>Measurement</strong><p>Current value: 0 · Target: 3 · Unit: projects.</p><strong>Milestones</strong><p>Choose a customer problem; build the first version; test with five people; publish the case study.</p></div></details>${field('Goal','title',g.title||'','text',{required:true})}${field('Description / why it matters','description',g.description||'','textarea')}${field('Pillar','pillar',g.pillar||pillarId,'select',{options:[{value:'rich',label:'Wealth'},{value:'muscular',label:'Strength'},{value:'intelligent',label:'Intelligence'}]})}${field('Target date','targetDate',g.targetDate||'','date')}<div class="form-grid">${field('Current value','currentValue',g.currentValue??'','number',{min:0,step:'any'})}${field('Target value','targetValue',g.targetValue??'','number',{min:0,step:'any'})}</div>${field('Unit','unit',g.unit||'','text',{placeholder:'e.g. ₹, kg, books, hours'})}${field('Milestones (one per line)','milestones',Array.isArray(g.milestones)?g.milestones.map(m=>m.text).join('\n'):'','textarea',{placeholder:'First checkpoint\nSecond checkpoint'})}`,onSubmit:async fd=>{const title=val(fd,'title');if(!title)throw new Error('Add a goal title.');const lines=val(fd,'milestones').split('\n').map(x=>x.trim()).filter(Boolean);const old=Array.isArray(g.milestones)?g.milestones:[];const milestones=lines.map(text=>({text,done:old.find(x=>x.text===text)?.done||false}));const obj={id:g.id||createId('goal'),title,description:val(fd,'description'),pillar:val(fd,'pillar'),targetDate:val(fd,'targetDate'),currentValue:val(fd,'currentValue'),targetValue:val(fd,'targetValue'),unit:val(fd,'unit'),milestones,createdAt:g.createdAt||new Date().toISOString()};if(existing)Object.assign(existing,obj);else state.goals.push(obj);await persist();toast(existing?'Goal updated.':'Goal created.');}});
}

function profileForm() {
  openModal({title:'Profile settings',subtitle:'Only used to personalise this local workspace.',content:`${field('Name','name',state.profile.name||'','text',{placeholder:'Your name'})}${field('Purpose / anchor','purpose',state.profile.purpose||'','textarea',{placeholder:'What is the long-term direction behind your work?'})}${field('When I mess up script','messUpScript',state.profile.messUpScript||'','textarea',{placeholder:'A direct, practical script for your common failure patterns.'})}`,onSubmit:async fd=>{state.profile.name=val(fd,'name');state.profile.purpose=val(fd,'purpose');state.profile.messUpScript=val(fd,'messUpScript');await persist();toast('Profile updated.');}});
}


function lectureHistory(id) {
  const l=lecture(id);if(!l)return;const recalls=state.recalls.filter(r=>r.lectureId===id).sort((a,b)=>b.date.localeCompare(a.date));const reviews=state.reviews.filter(r=>r.lectureId===id).sort((a,b)=>(b.completedAt||b.dueDate).localeCompare(a.completedAt||a.dueDate));const practice=state.practices.filter(p=>p.lectureId===id);
  const rows=recalls.map(r=>`<div class="reflection-item"><strong>${formatDate(r.date)} · ${e(titleQuality(r.quality))} recall</strong><p>${e(r.remembered||'No remembered concepts logged.')}</p>${r.forgotten?`<p>Needs work: ${e(r.forgotten)}</p>`:''}${r.nextNote?`<p>Next: ${e(r.nextNote)}</p>`:''}</div>`).join('');
  openModal({title:`History · ${l.title}`,subtitle:`${lectureLabel(l,state)}`,wide:true,content:`<div class="grid grid-2"><div class="metric"><div class="panel-kicker">Recall sessions</div><div class="metric-value">${recalls.length}</div></div><div class="metric"><div class="panel-kicker">Practice records</div><div class="metric-value">${practice.length}</div></div></div><div class="section-row"><h2>Recall history</h2></div>${rows||'<p class="page-subtitle">No recall sessions recorded yet.</p>'}<div class="section-row"><h2>Review history</h2></div>${reviews.map(r=>`<div class="review-line"><strong>${e(r.reason||'Review')}</strong><span class="tag ${r.completedAt?'green':'gold'}">${r.completedAt?`Completed ${formatDate(r.completedAt)}`:`Due ${formatDate(r.dueDate)}`}</span></div>`).join('')||'<p class="page-subtitle">No reviews scheduled.</p>'}`});
}

function searchWorkspace(query) {
  const q = String(query || '').trim();
  if (!q) return;
  const results = searchWorkspaceRecords(state, q, 50);
  openModal({
    title: `Search · ${q}`,
    subtitle: `${results.length} result${results.length === 1 ? '' : 's'} across your local workspace`,
    content: results.length
      ? `<div class="search-results-list">${results.map(result => `<button type="button" class="search-result-button" data-action="${e(result.action)}" aria-label="Open ${e(result.type)}: ${e(result.name)}. ${e(result.detail)}"><span class="search-result-copy"><strong>${e(result.name)}</strong><small>${e(result.detail)}</small></span><span class="tag">${e(result.type)}</span></button>`).join('')}</div>`
      : `<div class="empty-state"><div class="empty-mark">${icon('search',23)}</div><h3>No matching records</h3><p>Try Learning records, reviews, practice, study sessions, Planner tasks, exams, goals, reflections, routines or investigations. Search also checks saved notes and descriptions.</p></div>`,
    wide: true,
  });
}

function formatBackupSize(bytes) {
  const value = Math.max(0, Number(bytes) || 0);
  if (value < 1024) return `${value.toLocaleString()} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let amount = value / 1024;
  let unit = units[0];
  for (let index = 1; amount >= 1024 && index < units.length; index++) {
    amount /= 1024;
    unit = units[index];
  }
  return `${amount.toFixed(amount >= 100 ? 0 : amount >= 10 ? 1 : 2)} ${unit}`;
}

function setBackupStatus(message, isError = false) {
  const status = $('#backup-status');
  if (!status) return;
  status.hidden = !message;
  status.textContent = message || '';
  status.classList.toggle('is-error', Boolean(isError));
}

async function downloadBackup() {
  const fileName = `xenlyf-backup-${todayKey()}.json`;
  const encoder = new TextEncoder();
  let bytesWritten = 0;
  let lastStatusAt = 0;
  const updateProgress = () => {
    if (bytesWritten - lastStatusAt >= 4 * 1024 * 1024) {
      setBackupStatus(`Preparing backup… ${formatBackupSize(bytesWritten)} written.`);
      lastStatusAt = bytesWritten;
    }
  };

  // File System Access writes each serialized chunk to disk as it is produced.
  // The picker is invoked before the first await to preserve the browser gesture.
  if (typeof window.showSaveFilePicker === 'function') {
    let handle;
    try {
      setBackupStatus('Choose where to save your backup. The file will be written in chunks.');
      handle = await window.showSaveFilePicker({
        suggestedName: fileName,
        types: [{ description: 'XENLYF JSON backup', accept: { 'application/json': ['.json'] } }],
      });
    } catch (error) {
      if (error?.name === 'AbortError') {
        setBackupStatus('Backup export cancelled. Your workspace was not changed.');
        return;
      }
      setBackupStatus(`Could not open the save destination: ${error.message || error}`, true);
      toast('Backup export could not start.', 'error');
      return;
    }

    let writable;
    try {
      writable = await handle.createWritable();
      setBackupStatus('Writing backup directly to the selected file…');
      for (const chunk of jsonStringChunks(state)) {
        const bytes = encoder.encode(chunk);
        await writable.write(bytes);
        bytesWritten += bytes.byteLength;
        updateProgress();
      }
      await writable.close();
      setBackupStatus(`Backup saved successfully (${formatBackupSize(bytesWritten)}).`);
      toast(`Backup saved (${formatBackupSize(bytesWritten)}).`);
    } catch (error) {
      try { await writable?.abort(error); } catch { /* The write may already be closed. */ }
      setBackupStatus(`Backup could not be completed: ${error.message || error}. Your workspace was not changed.`, true);
      toast('Backup export failed. Your workspace remains unchanged.', 'error');
    }
    return;
  }

  // Compatibility fallback for browsers without a direct-to-file API. It keeps
  // JSON serialization chunked instead of constructing one giant JSON string.
  // Blob creation is still browser-managed and may need memory proportional to
  // the backup size on these browsers.
  try {
    setBackupStatus('This browser cannot stream directly to a file. Preparing a chunked download in browser-managed memory…');
    const parts = [];
    for (const chunk of jsonStringChunks(state)) {
      parts.push(chunk);
      bytesWritten += encoder.encode(chunk).byteLength;
      const previousStatusAt = lastStatusAt;
      updateProgress();
      if (lastStatusAt !== previousStatusAt) await new Promise(resolve => requestAnimationFrame(resolve));
    }
    const blob = new Blob(parts, { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.append(link);
    try { link.click(); }
    finally { link.remove(); }
    // Retain the URL for browser download handling, especially on slower devices.
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    setBackupStatus(`Backup download started (${formatBackupSize(blob.size)}).`);
    toast(`Backup download started (${formatBackupSize(blob.size)}).`);
  } catch (error) {
    setBackupStatus(`Backup could not be prepared: ${error.message || error}. Your workspace was not changed.`, true);
    toast('Backup export failed. Your workspace remains unchanged.', 'error');
  }
}
async function copyBackup() {
  try {
    if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
      const blob = new Blob(jsonStringChunks(state), { type: 'text/plain' });
      await navigator.clipboard.write([new ClipboardItem({ 'text/plain': blob })]);
      toast('Backup JSON copied.');
      return;
    }
    const text = [...jsonStringChunks(state)].join('');
    await navigator.clipboard.writeText(text);
    toast('Backup JSON copied.');
  } catch (error) {
    toast(`Clipboard backup is unavailable for this browser or workspace size. Use Download JSON backup instead. ${error.message || ''}`.trim(), 'error');
  }
}
function importBackup() { $('#import-file')?.click(); }

function validateBackupInWorker(file) {
  if (typeof Worker === 'undefined') {
    return readAndNormalizeBackup(file, progress => {
      const messages = {
        reading: `Reading backup (${formatBackupSize(file.size)})…`,
        parsing: 'Reading complete. Parsing JSON…',
        validating: 'Checking workspace records and relationships…',
      };
      setBackupStatus(messages[progress.stage] || 'Validating backup…');
    });
  }

  return new Promise((resolve, reject) => {
    let worker;
    try { worker = new Worker(new URL('./backup-worker.js', import.meta.url), { type: 'module' }); }
    catch (error) { reject(new Error(`The background import worker could not start: ${error.message || error}`)); return; }
    const finish = () => worker.terminate();
    worker.onmessage = event => {
      const message = event.data || {};
      if (message.type === 'progress') {
        const copy = {
          reading: `Reading backup (${formatBackupSize(file.size)}) in the background…`,
          parsing: 'Reading complete. Parsing JSON in the background…',
          validating: 'Checking records and cross-references in the background…',
        };
        setBackupStatus(copy[message.stage] || 'Validating backup…');
        return;
      }
      finish();
      if (message.type === 'success') resolve(message.result);
      else reject(new Error(message.message || 'The backup could not be validated.'));
    };
    worker.onerror = event => {
      finish();
      reject(new Error(event.message || 'The background import worker failed. The existing workspace was not changed.'));
    };
    worker.onmessageerror = () => {
      finish();
      reject(new Error('The validated backup could not be transferred from the import worker. The existing workspace was not changed.'));
    };
    try { worker.postMessage({ file }); }
    catch (error) { finish(); reject(new Error(`The backup could not be sent to the import worker: ${error.message || error}`)); }
  });
}

function countBackupRecords(imported) {
  return Object.values(imported).reduce((total, value) => total + (Array.isArray(value) ? value.length : 0), 0);
}

async function handleImport(file) {
  if (!file) return;
  try {
    if (!Number.isFinite(Number(file.size)) || Number(file.size) <= 0) {
      throw new Error('The selected backup is empty or its size could not be read.');
    }
    setBackupStatus(`Preparing to read ${formatBackupSize(file.size)}. Your current workspace will not be changed during validation.`);
    const result = await validateBackupInWorker(file);
    const imported = result.state;
    const recordCount = result.recordCount ?? countBackupRecords(imported);
    const collectionSummary = result.collectionSummary || '';
    setBackupStatus(`Backup validated: ${recordCount.toLocaleString()} records (${formatBackupSize(file.size)}). Review the replacement details before continuing.`);
    confirmDialog({
      title: 'Replace local workspace?',
      message: `The ${formatBackupSize(file.size)} backup passed JSON and workspace validation and contains ${recordCount.toLocaleString()} saved records${collectionSummary ? ` (${collectionSummary})` : ''}. Import replaces all current XENLYF records and settings in this browser. The existing workspace stays active unless the imported data is successfully saved. Export the current workspace separately if you need to keep both copies.`,
      confirmLabel: 'Validate & restore', destructive: true,
      onConfirm: async () => {
        const restored = { ...imported, ui: { ...imported.ui, activePage: 'today' } };
        setBackupStatus('Saving the validated workspace… The current workspace remains active until this save commits.');
        // Commit the replacement before swapping the in-memory state. An
        // IndexedDB quota/transaction/conflict failure therefore leaves the
        // currently loaded workspace untouched.
        let saveResult;
        try {
          saveResult = await commitBackupAfterSave(restored, nextState => {
            saveQueue = saveQueue.catch(() => {}).then(() => saveState(nextState));
            return saveQueue;
          }, nextState => {
            state = nextState;
            page = 'today';
          });
        } catch (error) {
          setBackupStatus(`Restore was not committed: ${error.message || error}. The current workspace remains active.`, true);
          throw error;
        }
        setFormatPreferences(state.settings);
        render();
        if (saveResult?.storage === 'localStorage') {
          toast('Backup restored using browser fallback storage. Export another copy and verify browser storage availability.', 'error');
        } else {
          toast(`Backup restored successfully (${formatBackupSize(file.size)}).`);
        }
      },
    });
  } catch (error) {
    setBackupStatus(`Import rejected: ${error.message || error}. Your current workspace was not changed.`, true);
    toast(`Import rejected: ${error.message || error}`, 'error');
  } finally {
    const picker = $('#import-file');
    if (picker) picker.value = '';
  }
}
function toggleMilestone(goalId,index) {
  const g=state.goals.find(x=>x.id===goalId);if(!g||!g.milestones?.[index])return;g.milestones[index].done=!g.milestones[index].done;persist();
}

async function handleAction(action) {
  if(!action)return;
  if(action==='open-notifications') return notificationCenter();
  if(action==='notification-read-all') {
    const readAt = new Date().toISOString();
    state.settings.notificationInbox = (state.settings.notificationInbox || []).map(item => ({ ...item, readAt: item.readAt || readAt }));
    await persist({ rerender: false }); updateNotificationBell(); return notificationCenter();
  }
  if(action==='notification-clear-all') {
    return confirmDialog({ title: 'Clear notification history?', message: 'This removes saved in-app notification history from this device. It does not change tasks, reviews or reminder preferences.', confirmLabel: 'Clear history', destructive: true, onConfirm: async () => { state.settings.notificationInbox = []; await persist({ rerender: false }); updateNotificationBell(); toast('Notification history cleared.'); } });
  }
  if(action.startsWith('notification-read:')) {
    const id = action.slice('notification-read:'.length);
    const item = (state.settings.notificationInbox || []).find(record => record.id === id);
    if (item && !item.readAt) { item.readAt = new Date().toISOString(); await persist({ rerender: false }); updateNotificationBell(); }
    return notificationCenter();
  }
  if(action.startsWith('notification-open:')) {
    const id = action.slice('notification-open:'.length);
    const item = (state.settings.notificationInbox || []).find(record => record.id === id);
    if (!item) return notificationCenter();
    item.readAt ||= new Date().toISOString();
    const destination = NOTIFICATION_PAGES.has(item.page) ? item.page : 'today';
    await persist({ rerender: false }); updateNotificationBell(); closeModal(); return navigate(destination);
  }
  if(action==='test-notification') {
    const granted = await requestNotificationPermission();
    if (!granted) return;
    const shown = await showSystemNotification('XENLYF · Test notification', 'Notifications are working on this device.', `xenlyf-test-${Date.now()}`, 'settings');
    toast(shown ? 'Test notification sent. Check your browser or device notification area.' : 'The browser could not display the test notification. In-app notifications remain available.', shown ? 'success' : 'error');
    return;
  }
  if(action==='toggle-menu') { toggleSidebar(); return; }
  if(action==='close-menu') { setMenuOpen(false); return; }
  if(action==='start-onboarding') { state.ui.onboardingDismissed=false;state.ui.onboardingStarted=true;await persist({rerender:false});return renderOnboardingStep(state.ui.onboardingStep||0); }
  if(action==='onboarding-back') { const step=Math.max(0,(Number(state.ui.onboardingStep)||0)-1);state.ui.onboardingStep=step;await persist({rerender:false});return renderOnboardingStep(step); }
  if(action==='onboarding-skip-step') { const step=Math.min(ONBOARDING_STEPS.length-1,(Number(state.ui.onboardingStep)||0)+1);state.ui.onboardingStep=step;await persist({rerender:false});return renderOnboardingStep(step); }
  if(action==='onboarding-skip') { state.ui.onboardingDismissed=true;state.ui.onboardingStarted=false;state.ui.onboardingStep=0;await persist({rerender:false});closeModal();toast('Setup skipped. You can start the guided setup again from Guide & help.');return; }
  if(action==='new-subject') return subjectForm();
  if(action.startsWith('edit-subject:')) return subjectForm(subject(action.split(':')[1]));
  if (action.startsWith('delete-subject:')) {
    const id = action.split(':')[1];
    const item = subject(id);
    if (!item) return;
    return confirmDialog({
      title: 'Delete subject and its learning records?',
      message: `This removes ${item.name}, its chapters and lectures, subject-specific test results, and its link to any multi-subject exams. Exams with other subjects will remain. Existing Planner tasks and saved study sessions will be kept, but their links to this subject will be removed. Export a backup first if you need to keep these records.`,
      confirmLabel: 'Delete subject', destructive: true,
      onConfirm: async () => {
        const chapterIds = state.chapters.filter(x => x.subjectId === id).map(x => x.id);
        const lectureIds = state.lectures.filter(x => chapterIds.includes(x.chapterId)).map(x => x.id);
        const reviewIds = state.reviews.filter(x => lectureIds.includes(x.lectureId)).map(x => x.id);
        state.subjects = state.subjects.filter(x => x.id !== id);
        state.chapters = state.chapters.filter(x => !chapterIds.includes(x.id));
        state.chapterExamMappings = state.chapterExamMappings.filter(x => !chapterIds.includes(x.chapterId));
        state.lectures = state.lectures.filter(x => !lectureIds.includes(x.id));
        state.recalls = state.recalls.filter(x => !lectureIds.includes(x.lectureId));
        state.reviews = state.reviews.filter(x => !lectureIds.includes(x.lectureId));
        state.practices = state.practices.filter(x => x.subjectId !== id && !lectureIds.includes(x.lectureId));
        detachDeletedLearningLinks(state, { subjectId: id, chapterIds, lectureIds, reviewIds });
        const examRecords = detachSubjectFromExams(id, state.exams, state.testResults);
        state.exams = examRecords.exams;
        state.testResults = examRecords.testResults;
        await persist();
        toast('Subject deleted. Existing tasks and study-time history were preserved without stale learning links.');
      },
    });
  }
  if (action.startsWith('delete-chapter:')) {
    const id = action.split(':')[1];
    const item = chapter(id);
    if (!item) return;
    return confirmDialog({
      title: 'Delete chapter?',
      message: `This removes ${item.name}, its lectures, and all associated recall, review, and question-practice records. Existing tasks and saved study sessions will be kept, but links to this chapter and its lectures will be removed.`,
      confirmLabel: 'Delete chapter', destructive: true,
      onConfirm: async () => {
        const lectureIds = state.lectures.filter(x => x.chapterId === id).map(x => x.id);
        const reviewIds = state.reviews.filter(x => lectureIds.includes(x.lectureId)).map(x => x.id);
        state.chapters = state.chapters.filter(x => x.id !== id);
        state.chapterExamMappings = state.chapterExamMappings.filter(x => x.chapterId !== id);
        state.lectures = state.lectures.filter(x => x.chapterId !== id);
        state.recalls = state.recalls.filter(x => !lectureIds.includes(x.lectureId));
        state.reviews = state.reviews.filter(x => !lectureIds.includes(x.lectureId));
        state.practices = state.practices.filter(x => x.chapterId !== id && !lectureIds.includes(x.lectureId));
        detachDeletedLearningLinks(state, { chapterIds: [id], lectureIds, reviewIds });
        await persist();
        toast('Chapter deleted. Existing tasks and study-time history were preserved without stale chapter links.');
      },
    });
  }
  if (action.startsWith('delete-lecture:')) {
    const id = action.split(':')[1];
    const item = lecture(id);
    if (!item) return;
    return confirmDialog({
      title: 'Delete lecture?',
      message: `This removes ${item.title} and its recall, review, and question-practice history. Existing Planner tasks and saved study sessions will be kept, but lecture and linked-review references will be removed.`,
      confirmLabel: 'Delete lecture', destructive: true,
      onConfirm: async () => {
        const reviewIds = state.reviews.filter(x => x.lectureId === id).map(x => x.id);
        state.lectures = state.lectures.filter(x => x.id !== id);
        state.recalls = state.recalls.filter(x => x.lectureId !== id);
        state.reviews = state.reviews.filter(x => x.lectureId !== id);
        state.practices = state.practices.filter(x => x.lectureId !== id);
        detachDeletedLearningLinks(state, { lectureIds: [id], reviewIds });
        await persist();
        toast('Lecture deleted. Existing tasks and study-time history were preserved without stale lecture links.');
      },
    });
  }
  if(action.startsWith('new-chapter:')) return chapterForm(action.split(':')[1]);
  if(action.startsWith('edit-chapter:')) {const ch=chapter(action.split(':')[1]);return chapterForm(ch?.subjectId,ch);}
  if(action==='manage-academic-stages') return manageAcademicStages();
  if(action==='new-academic-stage') return academicStageForm();
  if(action.startsWith('edit-academic-stage:')) return academicStageForm(state.academicStages.find(stage=>stage.id===action.split(':')[1]));
  if(action.startsWith('delete-academic-stage:')) {
    const id=action.split(':')[1];const stage=state.academicStages.find(item=>item.id===id);if(!stage)return;
    const assigned=state.chapters.filter(ch=>ch.academicStage===id).length;
    return confirmDialog({title:'Delete academic stage?',message:`Delete “${stage.name}”? ${assigned} chapter(s) use this stage. Their learning records will remain, and those chapters will become Stage not set.`,confirmLabel:'Delete stage',destructive:true,onConfirm:async()=>{state.chapters.forEach(ch=>{if(ch.academicStage===id)ch.academicStage='unassigned';});state.academicStages=state.academicStages.filter(item=>item.id!==id);if(state.ui?.matrixFilters?.stage===id)state.ui.matrixFilters.stage='all';state.academicStages.forEach((item,index)=>item.order=index);await persist();toast('Stage deleted. Assigned chapters were left unassigned.');}});
  }
  if(action.startsWith('new-lecture:')) return lectureForm(action.split(':')[1]);
  if(action.startsWith('edit-lecture:')) return lectureForm(lecture(action.split(':')[1])?.chapterId,lecture(action.split(':')[1]));
  if(action.startsWith('lecture-menu:')) return lectureActions(action.split(':')[1]);
  if(action.startsWith('lecture-history:')) return lectureHistory(action.split(':')[1]);
  if(action.startsWith('prepare-lecture:')) return lecturePreparationForm(action.split(':')[1]);
  if(action.startsWith('toggle-lecture:')) {const l=lecture(action.split(':')[1]);if(l){if(l.status==='completed'){l.status='planned';l.completedAt=null;await persist();toast('Lecture reopened. Existing preparation and review history were kept.');}else{l.status='completed';l.completedAt=todayKey();if(!l.prepCompletedAt)l.preparationStatus='pending';await persist();if(l.preparationStatus==='pending')lecturePreparationForm(l.id);else toast('Lecture marked complete. Existing preparation remains available.');}}return;}
  if(action.startsWith('new-recall:')) return recallForm(action.split(':')[1]);
  if(action.startsWith('new-practice-lecture:')) return practiceForm({lectureId:action.split(':')[1]});
  if(action.startsWith('new-practice-chapter:')) return practiceForm({chapterId:action.split(':')[1]});
  if(action==='new-practice') return practiceForm();
  if(action.startsWith('edit-practice:')) return practiceForm({existing:state.practices.find(item=>item.id===action.split(':')[1])});
  if(action==='new-learning-resource') return learningResourceForm();
  if(action.startsWith('edit-learning-resource:')) return learningResourceForm(state.learningResources.find(item=>item.id===action.split(':')[1]));
  if(action.startsWith('delete-learning-resource:')) {const id=action.split(':')[1];const item=state.learningResources.find(resource=>resource.id===id);if(!item)return;return confirmDialog({title:'Delete learning resource?',message:`Remove “${item.title}” from your Learning workspace? The external source itself will not be changed.`,confirmLabel:'Delete resource',destructive:true,onConfirm:async()=>{state.learningResources=state.learningResources.filter(resource=>resource.id!==id);await persist();toast('Learning resource removed.');}});}
  if(action.startsWith('delete-practice:')) {const id=action.split(':')[1];return confirmDialog({title:'Delete practice record?',message:'Remove this question-practice record and its mistake classification?',confirmLabel:'Delete record',destructive:true,onConfirm:async()=>{state.practices=state.practices.filter(item=>item.id!==id);await persist();}});}
  if(action==='suggest-task-time') {const date=$('#field-date')?.value;const duration=Number($('#field-suggestDuration')?.value)||60;const slot=suggestNextTimeSlot(date,state.tasks,duration);if(!slot)return toast('No free slot of that length remains between 07:00 and 22:00. Try another day or a shorter block.','error');$('#field-startTime').value=slot.startTime;$('#field-endTime').value=slot.endTime;toast(`Suggested ${slot.startTime}–${slot.endTime}. You can still adjust it.`);return;}
  if(action==='new-task') return taskForm();
  if(action.startsWith('recovery-reschedule-task:')) return recoveryRescheduleTask(action.split(':')[1]);
  if(action.startsWith('recovery-split-task:')) return recoverySplitTask(action.split(':')[1]);
  if(action.startsWith('recovery-skip-task:')) return recoverySkipTask(action.split(':')[1]);
  if(action.startsWith('recovery-defer-review:')) return recoveryDeferReview(action.split(':')[1]);
  if(action.startsWith('new-task-date:')) return taskForm(null,action.split(':')[1]);
  if(action.startsWith('new-pillar-task:')) return taskForm(null,'',action.split(':')[1]);
  if(action.startsWith('edit-task:')) return taskForm(state.tasks.find(x=>x.id===action.split(':')[1]));
  if(action.startsWith('start-task-study:')) return prepareTaskStudy(action.split(':')[1]);
  if(action.startsWith('delete-task:')) {const id=action.split(':')[1];const task=state.tasks.find(x=>x.id===id);return confirmDialog({title:'Delete task?',message:`Remove “${task?.title||'this task'}” from your planner?`,confirmLabel:'Delete task',destructive:true,onConfirm:async()=>{state.tasks=state.tasks.filter(x=>x.id!==id);await persist();}});}
  if(action==='week-prev'){weekOffset--;render();return;}
  if(action==='week-next'){weekOffset++;render();return;}
  if(action==='copy-week-to-next') return copyDisplayedWeekToNext();
  if(action==='matrix-more'){state.ui.matrixFilters.limit=Math.min(300,(Number(state.ui.matrixFilters.limit)||30)+30);await persist();return;}
  if(action.startsWith('new-weekly-goal:'))return weeklyGoalForm(action.split(':')[1]);
  if(action.startsWith('toggle-weekly-goal:')){const g=state.weeklyGoals.find(x=>x.id===action.split(':')[1]);if(g){g.done=!g.done;await persist();}return;}
  if(action.startsWith('delete-weekly-goal:')){const id=action.split(':')[1];return confirmDialog({title:'Delete weekly outcome?',message:'Remove this outcome from the selected week?',confirmLabel:'Delete outcome',destructive:true,onConfirm:async()=>{state.weeklyGoals=state.weeklyGoals.filter(x=>x.id!==id);await persist();}});}
  if(action.startsWith('toggle-task:')) return toggleTask(action.split(':')[1]);
  if(action.startsWith('focus-task:')) {await navigate('planner');return;}
  if(action.startsWith('focus-lecture:')) {await navigate('learning');return lectureActions(action.split(':')[1]);}
  if(action.startsWith('complete-review:')) return reviewCompleteForm(action.split(':')[1]);
  if(action.startsWith('plan-review:')) return planReviewInPlanner(action.split(':')[1]);
  if(action.startsWith('retry-practice:')) return practiceForm({retryFromId:action.split(':')[1]});
  if(action==='new-review') return manualReviewForm();
  if(action.startsWith('map-chapter-exam:')) {const [,chapterId,examId]=action.split(':');return chapterExamMappingForm(chapterId,examId);}
  if(action.startsWith('unlink-chapter-exam:')) {const [,chapterId,examId]=action.split(':');const ch=chapter(chapterId);const ex=state.exams.find(item=>item.id===examId);if(!ch||!ex)return;return confirmDialog({title:'Unlink chapter from exam?',message:`Remove ${ch.name} from ${ex.name}? The canonical chapter, lectures, recalls and other exam links will remain unchanged.`,confirmLabel:'Unlink chapter',destructive:true,onConfirm:async()=>{state.chapterExamMappings=state.chapterExamMappings.filter(item=>!(item.chapterId===chapterId&&item.examId===examId));await persist();toast('Chapter unlinked from this exam.');}});}
  if(action==='new-exam') return examForm();
  if(action.startsWith('edit-exam:')) return examForm(state.exams.find(x=>x.id===action.split(':')[1]));
  if(action.startsWith('new-test:')) return testResultForm(action.split(':')[1]);
  if(action.startsWith('view-tests:')) {const id=action.split(':')[1];const ex=state.exams.find(x=>x.id===id);const list=state.testResults.filter(x=>x.examId===id).sort((a,b)=>b.date.localeCompare(a.date));return openModal({title:`Test history · ${ex?.name||'Exam'}`,wide:true,content:list.map(t=>`<div class="reflection-item"><strong>${e(t.name)} · ${t.percentage}% (${t.score}/${t.maxMarks})</strong><small class="field-hint">${e(subject(t.subjectId)?.name||'Subject not assigned')} · ${formatDate(t.date)}</small><p>${e(t.notes||'')}</p>${t.improvements?`<p>Improve: ${e(t.improvements)}</p>`:''}</div>`).join('')||'<p>No test results yet.</p>'});}
  if(action.startsWith('delete-exam:')) {const id=action.split(':')[1];const ex=state.exams.find(x=>x.id===id);return confirmDialog({title:'Delete exam?',message:`This removes ${ex?.name||'the exam'} and its practice test records.`,confirmLabel:'Delete exam',destructive:true,onConfirm:async()=>{state.exams=state.exams.filter(x=>x.id!==id);state.testResults=state.testResults.filter(x=>x.examId!==id);state.chapterExamMappings=state.chapterExamMappings.filter(x=>x.examId!==id);await persist();}});}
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
  if(action==='open-guide') {closeModal();return navigate('guide');}
  if(action==='open-help-menu') return openModal({title:'Help contents',subtitle:'Pick a topic to open it in Guide & help.',content:`<div class="toc-grid">${guideTocMarkup()}</div>`,cancelLabel:'Close'});
  if(action.startsWith('guide-jump:')) {const id=action.split(':')[1];closeModal();await navigate('guide');setTimeout(()=>document.getElementById(id)?.scrollIntoView({behavior:'smooth',block:'start'}),60);return;}
  if(action==='mark-principle') {const today=todayKey();const exists=state.principleLogs.some(x=>x.date===today);if(!exists)state.principleLogs.push({id:createId('plog'),date:today,principleIndex:new Date().getDate()%7,applied:true});await persist();toast('Principle marked as applied.');return;}
  if(action.startsWith('theme:')) {state.settings.theme=action.split(':')[1];await persist();toast('Theme updated.');return;}
  if(action==='calendar-prev') {calendarMonth=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()-1,1);render();return;}
  if(action==='calendar-next') {calendarMonth=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+1,1);render();return;}
  if(action==='review-unfinished') return navigate('recovery');
  if(action==='export-json') return downloadBackup();
  if(action==='copy-backup') return copyBackup();
  if(action==='import-json') return importBackup();
  if(action==='ui-reset') return confirmDialog({title:'Reset interface preferences?',message:'This resets appearance, date/time display, study targets, notification preferences and review capacity only. Your learning records, tasks, goals, and reflections remain untouched.',confirmLabel:'Reset interface',onConfirm:async()=>{state.settings={...defaultState().settings};await persist();updateLiveClock();toast('Interface preferences reset.');}});
  if(action==='factory-reset') return confirmDialog({title:'Delete all XENLYF data?',message:'This permanently deletes all records stored by XENLYF in this browser, including learning records, sessions, tasks, goals, and reflections. Export a backup first if you may need it.',confirmLabel:'Delete everything',destructive:true,onConfirm:async()=>{await clearState();state=defaultState();page='today';await persist();updateLiveClock();toast('Workspace reset.');}});
  if(action.startsWith('search-subject:') || action.startsWith('search-learning:')) {closeModal();await navigate('learning');return;}
  if(action.startsWith('search-stage:')) {closeModal();await navigate('learning');manageAcademicStages();return;}
  if(action.startsWith('search-lecture:')) {const id=action.split(':')[1];closeModal();await navigate('learning');return lectureActions(id);}
  if(action.startsWith('search-learning-resource:')) {const id=action.split(':')[1];const resource=state.learningResources.find(item=>item.id===id);closeModal();await navigate('learning');if(resource) return learningResourceForm(resource);return;}
  if(action.startsWith('search-task:')) {const t=state.tasks.find(x=>x.id===action.split(':')[1]);closeModal();return taskForm(t);}
  if(action.startsWith('search-goal:')) {const goal=state.goals.find(item=>item.id===action.split(':')[1]);closeModal();await navigate('command');if(goal)goalForm('',goal);return;}
  if(action.startsWith('search-exam:')) {const exam=state.exams.find(item=>item.id===action.split(':')[1]);closeModal();await navigate('learning');if(exam)examForm(exam);return;}
  if(action.startsWith('search-weekly-goal:')) {closeModal();await navigate('planner');return;}
  if(action.startsWith('search-habit:') || action.startsWith('search-vision:') || action.startsWith('search-reflection:')) {closeModal();await navigate('ritual');return;}
  if(action.startsWith('search-observation:') || action.startsWith('search-problem:')) {closeModal();await navigate('problems');return;}
  if(action.startsWith('search-review:')) {
    const id=action.split(':')[1];const review=state.reviews.find(item=>item.id===id);closeModal();if(!review)return;
    await navigate('reviews');if(!review.completedAt)return reviewCompleteForm(id);if(review.lectureId)return lectureHistory(review.lectureId);return;
  }
  if(action.startsWith('search-recall:')) {
    const id=action.split(':')[1];const record=state.recalls.find(item=>item.id===id);closeModal();await navigate('learning');if(record?.lectureId)return lectureHistory(record.lectureId);return;
  }
  if(action.startsWith('search-practice:')) {
    const id=action.split(':')[1];const record=state.practices.find(item=>item.id===id);closeModal();if(!record)return;
    const linkedChapter=chapter(record.chapterId);const linkedLecture=lecture(record.lectureId);
    return openModal({title:`Practice record · ${record.setName||'Question practice'}`,subtitle:[subject(record.subjectId||linkedChapter?.subjectId)?.name,linkedChapter?.name,linkedLecture?.title,record.date?formatDate(record.date):''].filter(Boolean).join(' · '),wide:true,content:`<div class="grid grid-2"><div class="metric"><div class="panel-kicker">Attempted</div><div class="metric-value">${Number(record.attempted)||0}</div></div><div class="metric"><div class="panel-kicker">Solved</div><div class="metric-value">${Number(record.solved)||0}</div></div></div><div class="reflection-item"><strong>Mistake category</strong><p>${e(record.mistakeCategory||'Not classified')}</p><strong>What went wrong</strong><p>${e(record.mistakeNotes||'Not recorded')}</p><strong>Correction</strong><p>${e(record.correction||'Not recorded')}</p>${record.source?`<strong>Source</strong><p>${e(record.source)}</p>`:''}${record.notes?`<strong>Notes</strong><p>${e(record.notes)}</p>`:''}${record.retryDate?`<strong>Retry date</strong><p>${formatDate(record.retryDate)}</p>`:''}</div>`});
  }
  if(action.startsWith('search-session:')) {closeModal();await navigate('study');return;}
  if(action.startsWith('search-test-result:')) {
    const id=action.split(':')[1];const result=state.testResults.find(item=>item.id===id);const exam=state.exams.find(item=>item.id===result?.examId);closeModal();await navigate('learning');if(exam)return handleAction(`view-tests:${exam.id}`);return;
  }
}

document.addEventListener('input', event => {
  if (event.target?.id !== 'learning-library-search-input') return;
  learningSearchTerm = String(event.target.value || '');
  applyLearningLibraryFilter();
});

document.addEventListener('toggle', event => {
  const item = event.target;
  if (learningSearchTerm || !item || item.tagName !== 'DETAILS') return;
  if (item.matches('[data-learning-subject-panel]')) {
    const id = item.dataset.learningSubjectPanel;
    if (item.open) learningExpandedSubjects.add(id);
    else learningExpandedSubjects.delete(id);
  } else if (item.matches('[data-learning-chapter]')) {
    const id = item.dataset.learningChapter;
    if (item.open) learningExpandedChapters.add(id);
    else learningExpandedChapters.delete(id);
  }
}, true);

document.addEventListener('click', async event => {
  const bulk = event.target.closest('[data-learning-bulk]');
  if (bulk) {
    event.preventDefault();
    const expand = bulk.dataset.learningBulk === 'expand';
    learningSearchTerm = '';
    const search = $('#learning-library-search-input');
    if (search) search.value = '';
    const library = $('#learning-library');
    const subjectPanels = $$('[data-learning-subject-panel]', library || document);
    const chapterPanels = $$('[data-learning-chapter]', library || document);
    learningExpandedSubjects.clear();
    learningExpandedChapters.clear();
    subjectPanels.forEach(item => { item.open = expand; if (expand) learningExpandedSubjects.add(item.dataset.learningSubjectPanel); });
    chapterPanels.forEach(item => { item.open = expand; if (expand) learningExpandedChapters.add(item.dataset.learningChapter); });
    applyLearningLibraryFilter();
    return;
  }
  const nav=event.target.closest('[data-page]');if(nav){event.preventDefault();await navigate(nav.dataset.page);return;}
  const action=event.target.closest('[data-action]');if(action){if(action.dataset.action.startsWith('toggle-milestone:'))return;event.preventDefault();try{await handleAction(action.dataset.action);}catch(error){console.error(error);if(!error.xenlyfSaveNotified)toast(error.message||'Action failed.','error');}}
});

document.addEventListener('submit', async event => {
  if(event.target.id==='script-form'){event.preventDefault();state.profile.messUpScript=String(new FormData(event.target).get('messUpScript')||'').trim();await persist();toast('Your script was saved.');}
  if(event.target.id==='ritual-form'){
    event.preventDefault();const fd=new FormData(event.target);const date=todayKey();let r=state.reflections.find(x=>x.date===date);const obj={date,purpose:val(fd,'purpose'),intention:val(fd,'intention'),priority1:val(fd,'priority1'),priority2:val(fd,'priority2'),priority3:val(fd,'priority3'),evening:val(fd,'evening'),lesson:val(fd,'lesson'),principleReflection:val(fd,'principleReflection'),improvement:val(fd,'improvement'),updatedAt:new Date().toISOString()};if(r)Object.assign(r,obj);else state.reflections.push({id:createId('reflection'),...obj});if(obj.purpose)state.profile.purpose=obj.purpose;await persist();toast('Daily ritual saved.');
  }
});

document.addEventListener('change', async event => {
  const target=event.target;
  if(target.matches('[data-matrix-filter]')) {
    const key = target.dataset.matrixFilter;
    state.ui.matrixFilters ||= { mode:'exam', examId:'', subjectId:'', stage:'all', mappingStatus:'all', query:'', compareExamIds:[], limit:30 };
    state.ui.matrixFilters[key] = target.value;
    state.ui.matrixFilters.limit = 30;
    if(key === 'mode' && target.value === 'compare' && !state.ui.matrixFilters.compareExamIds.length) {
      state.ui.matrixFilters.compareExamIds = state.exams.slice(0,2).map(item => item.id);
    }
    await persist();
    return;
  }
  if(target.matches('[data-matrix-compare]')) {
    state.ui.matrixFilters ||= { mode:'exam', examId:'', subjectId:'', stage:'all', mappingStatus:'all', query:'', compareExamIds:[], limit:30 };
    const selected = new Set(state.ui.matrixFilters.compareExamIds || []);
    if(target.checked) {
      if(selected.size >= 3) { target.checked = false; return toast('Compare up to three examinations at a time.', 'error'); }
      selected.add(target.value);
    } else selected.delete(target.value);
    state.ui.matrixFilters.compareExamIds = [...selected];
    state.ui.matrixFilters.limit = 30;
    await persist();
    return;
  }
  if(target.matches('[data-setting]')){
    const key = target.dataset.setting;
    let next = target.type === 'checkbox' ? target.checked : target.value;
    if(['reminders','reviewNotifications','plannerDigestNotifications'].includes(key) && next && (!('Notification' in window) || Notification.permission !== 'granted')){
      toast('This preference also saves notices in the in-app inbox. Use “Send test” when you want to request or verify system-notification permission.', 'info');
    }
    if(key==='reminderLead'){
      if(next==='custom'){const box=$('#reminder-custom');if(box){box.hidden=false;box.focus();}return;}
      state.settings.reminderLeadMinutes=Number(next);await persist();toast('Reminder lead time saved.');return;
    }
    if(key==='dailyStudyGoalMinutes' || key==='weeklyStudyGoalMinutes'){
      const max=key==='dailyStudyGoalMinutes'?1440:10080;
      const value=String(next).trim()===''?0:Number(next);
      if(!Number.isInteger(value)||value<0||value>max){target.focus();toast(`Enter a whole number from 0 to ${max} minutes. Use 0 to disable this target.`,'error');return;}
      next=value;
    }
    if(['dateFormat','timeFormat','weekStartsOn'].includes(key)){
      const allowed={dateFormat:['system','dmy','mdy','iso'],timeFormat:['system','12h','24h'],weekStartsOn:['monday','sunday']};
      if(!allowed[key].includes(String(next)))return toast('Choose a valid display preference.','error');
    }
    state.settings[key]=next;
    await persist();
    if(['dateFormat','timeFormat','weekStartsOn'].includes(key)){setFormatPreferences(state.settings);updateLiveClock();render();}
    toast('Preference saved.');return;
  }
  if(target.id==='reminder-custom'){
    const n=Math.round(Number(target.value));
    if(!(n>=1&&n<=180)){toast('Enter a whole number of minutes from 1 to 180.','error');return;}
    state.settings.reminderLeadMinutes=n;await persist();toast('Reminder lead time saved.');return;
  }
  if(target.matches('[data-study-link]') && target.closest('#study-session-link-fields')){
    updateStudySessionLinkFields(target.closest('#study-session-link-fields'), target.dataset.studyLink || '');
    return;
  }
  if(target.id==='timer-subject'){state.timer.taskId='';state.timer.taskTitle='';state.timer.subjectId=target.value;const selectedChapter=chapter(state.timer.chapterId);const selectedLecture=lecture(state.timer.lectureId);if((selectedChapter&&selectedChapter.subjectId!==target.value)||(selectedLecture&&chapter(selectedLecture.chapterId)?.subjectId!==target.value)){state.timer.chapterId='';state.timer.lectureId='';}await persist();return;}
  if(target.id==='timer-chapter'){state.timer.taskId='';state.timer.taskTitle='';state.timer.chapterId=target.value;const selectedChapter=chapter(target.value);if(selectedChapter){state.timer.subjectId=selectedChapter.subjectId;const selectedLecture=lecture(state.timer.lectureId);if(selectedLecture&&selectedLecture.chapterId!==target.value)state.timer.lectureId='';}else if(!target.value){state.timer.lectureId='';}await persist();return;}
  if(target.id==='timer-lecture'){state.timer.taskId='';state.timer.taskTitle='';state.timer.lectureId=target.value;const selectedLecture=lecture(target.value);if(selectedLecture){state.timer.chapterId=selectedLecture.chapterId;state.timer.subjectId=chapter(selectedLecture.chapterId)?.subjectId||state.timer.subjectId;}await persist();return;}
  if(target.id==='timer-activity'){state.timer.activity=target.value;await persist({rerender:false});return;}
  if(target.id==='review-capacity'){state.settings.reviewDailyCapacity=Math.max(5,Math.min(60,Number(target.value)||22));rebalanceAdaptiveReviews(state);await persist();toast('Review queue capacity updated.');return;}
  if(target.id==='import-file'&&target.files?.[0])return handleImport(target.files[0]);
  if(target.matches('[data-action^="toggle-milestone:"]')){const [gid,index]=target.dataset.action.split(':').slice(1);const g=state.goals.find(x=>x.id===gid);if(g?.milestones?.[Number(index)]){g.milestones[Number(index)].done=target.checked;await persist();}return;}
});

let navigationShortcutPending = false;
let navigationShortcutTimer = 0;
const navigationShortcuts = { t:'today', l:'learning', s:'study', r:'reviews', p:'planner', c:'recovery', v:'ritual', m:'command', h:'guide', x:'settings' };
document.addEventListener('keydown', event => {
  const target = event.target;
  const isEditing = Boolean(target?.matches?.('input, textarea, select, [contenteditable="true"]'));
  const modalOpen = Boolean($('#overlay .modal'));
  if(event.key==='Escape'&&menuOpen){setMenuOpen(false);return;}
  if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'&&!modalOpen){event.preventDefault();$('#global-search')?.focus();return;}
  if(event.key==='/'&&!isEditing&&!modalOpen&&!event.altKey&&!event.ctrlKey&&!event.metaKey){event.preventDefault();$('#global-search')?.focus();return;}
  if(event.key==='Enter'&&target?.id==='global-search'){event.preventDefault();searchWorkspace(target.value);return;}
  if(isEditing||modalOpen||event.ctrlKey||event.metaKey||event.altKey) {navigationShortcutPending=false;clearTimeout(navigationShortcutTimer);return;}
  if(navigationShortcutPending){
    navigationShortcutPending=false;clearTimeout(navigationShortcutTimer);
    const destination=navigationShortcuts[event.key.toLowerCase()];
    if(destination){event.preventDefault();navigate(destination);}
    else if(event.key.length===1) { const status=$('#shortcut-status'); if(status) status.textContent='Shortcut not recognized. Press G then T, L, S, R, P, C, V, M, H or X.'; }
    return;
  }
  if(event.key.toLowerCase()==='g'&&!event.shiftKey){navigationShortcutPending=true;const status=$('#shortcut-status');if(status)status.textContent='Navigation shortcut: press T for Today, L for Learning, S for Study, R for Reviews, P for Planner, C for Recovery, V for Ritual, M for Command Centre, H for Guide, or X for Settings.';clearTimeout(navigationShortcutTimer);navigationShortcutTimer=setTimeout(()=>{navigationShortcutPending=false;},1200);}
});


const ONBOARDING_STEPS = [
  { title: 'Welcome', subtitle: 'A minute or less.' },
  { title: 'About you', subtitle: 'Optional.' },
  { title: 'Subjects', subtitle: 'What do you study?' },
  { title: 'Stages', subtitle: 'Optional.' },
  { title: 'First chapter', subtitle: 'Optional.' },
  { title: 'All set', subtitle: '' },
];

function onboardingProgress(step) {
  const pct = Math.round(((step + 1) / ONBOARDING_STEPS.length) * 100);
  return `<div class="onboarding-progress" aria-label="Setup step ${step + 1} of ${ONBOARDING_STEPS.length}"><div class="onboarding-progress-meta"><strong>Step ${step + 1} of ${ONBOARDING_STEPS.length}</strong><span>${pct}%</span></div><div class="progress-track"><span class="progress-fill" style="width:${pct}%"></span></div><div class="onboarding-step-labels">${ONBOARDING_STEPS.map((item, index) => `<span class="${index === step ? 'current' : index < step ? 'complete' : ''}">${['Welcome','Profile','Subjects','Stages','Chapter','Finish'][index]}</span>`).join('')}</div></div>`;
}

function onboardingFooter(step, { optional = false } = {}) {
  return `<div class="onboarding-navrow">${step > 0 ? `<button class="button button-quiet button-small" type="button" data-action="onboarding-back">${icon('arrow',13)} Back</button>` : '<span></span>'}<span class="field-hint">Progress is saved.</span></div>${optional ? `<button class="text-button onboarding-skip-step" type="button" data-action="onboarding-skip-step">Skip</button>` : ''}<div class="onboarding-exit-row"><button class="text-button" type="button" data-action="onboarding-skip">Skip setup</button></div>`;
}

function renderOnboardingStep(step = Number(state.ui.onboardingStep) || 0) {
  const current = Math.max(0, Math.min(ONBOARDING_STEPS.length - 1, Number(step) || 0));
  state.ui.onboardingStarted = true;
  state.ui.onboardingStep = current;
  const steps = ONBOARDING_STEPS;
  let body = '';
  let optional = false;

  if (current === 0) {
    body = `<div class="onboarding-welcome"><div class="onboarding-welcome-mark">${icon('compass',28)}</div><h3>Let’s set up your workspace.</h3><p>It takes about a minute. You can skip anything and change it later.</p></div>`;
  }

  if (current === 1) {
    body = `${field('Your name','onboardName',state.profile.name||'','text',{placeholder:'Optional'})}${field('Theme','onboardTheme',state.settings.theme||'system','select',{options:[{value:'system',label:'System default'},{value:'light',label:'Light'},{value:'dark',label:'Dark'},{value:'dracula',label:'Dracula'},{value:'catppuccin',label:'Catppuccin'},{value:'amoled',label:'AMOLED'}]})}`;
  }

  if (current === 2) {
    const starterSubjects = state.subjects.length ? state.subjects.map(item => item.name).join('\n') : 'Physics\nChemistry\nMathematics\nBiology\nEnglish';
    body = `${field('Subjects — one per line','onboardSubjects',starterSubjects,'textarea',{rows:6,placeholder:'Mathematics\nPhysics'})}<p class="field-hint">Edit this list freely.</p>`;
  }

  if (current === 3) {
    optional = true;
    const stages = sortAcademicStages(state.academicStages || []).map(item => item.name).join('\n');
    body = `${field('Stages — one per line','onboardStages',stages,'textarea',{rows:5,placeholder:'e.g. Foundation\nAdvanced'})}<p class="field-hint">Name them however you like, or skip.</p>`;
  }

  if (current === 4) {
    optional = true;
    const subjectOptions = selectOptions(state.subjects);
    const stageOptions = [{value:'unassigned',label:'Stage not set'},...sortAcademicStages(state.academicStages || []).map(item => ({value:item.id,label:item.name}))];
    body = state.subjects.length
      ? `${field('Subject','onboardChapterSubject',state.subjects[0].id,'select',{options:subjectOptions})}${field('Chapter name','onboardChapterName','','text',{placeholder:'e.g. Algebra basics'})}${field('Academic stage','onboardChapterStage','unassigned','select',{options:stageOptions})}${field('Lectures','onboardChapterCountMode','unknown','select',{options:[{value:'known',label:'Known total'},{value:'unknown',label:'Unknown for now'},{value:'flexible',label:'Flexible / no fixed total'}]})}<div id="onboard-chapter-total-config">${field('Total lectures','onboardChapterLectures','','number',{min:1,step:1,placeholder:'e.g. 12'})}</div><p class="field-hint" id="onboard-chapter-count-help"></p>`
      : `<p>Add a subject first, or skip this step.</p>`;
  }

  if (current === 5) {
    body = `<div class="onboarding-finish"><div class="onboarding-finish-mark">${icon('check',26)}</div><h3>You’re ready.</h3><p>${state.subjects.length} subject${state.subjects.length === 1 ? '' : 's'}, ${state.academicStages.length} stage${state.academicStages.length === 1 ? '' : 's'}, ${state.chapters.length} chapter${state.chapters.length === 1 ? '' : 's'}. Add exams and tasks whenever you like.</p></div>`;
  }

  const submitLabel = current === 0 ? 'Start' : current === steps.length - 1 ? 'Done' : 'Continue';
  openModal({
    title: steps[current].title,
    subtitle: steps[current].subtitle,
    content: `${onboardingProgress(current)}<div class="onboarding-step-body">${body}</div>${onboardingFooter(current,{optional})}`,
    submitLabel,
    cancelLabel: 'Close',
    wide: false,
    onSubmit: async fd => {
      if (current === 1) {
        state.profile.name = val(fd,'onboardName');
        state.settings.theme = val(fd,'onboardTheme') || 'system';
        applyTheme();
      }
      if (current === 2) {
        const names = String(fd.get('onboardSubjects') || '').split(/[\n,;]/).map(item => item.trim().slice(0,80)).filter(Boolean);
        const unique = [...new Map(names.map(name => [name.toLocaleLowerCase(), name])).values()];
        for (const name of unique) {
          if (!state.subjects.some(item => item.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
            state.subjects.push({id:createId('sub'),name,description:'',color:'green',createdAt:new Date().toISOString()});
          }
        }
      }
      if (current === 3) {
        const names = String(fd.get('onboardStages') || '').split(/[\n,;]/).map(item => item.trim().slice(0,80)).filter(Boolean);
        const unique = [...new Map(names.map(name => [name.toLocaleLowerCase(), name])).values()];
        for (const name of unique) {
          if (!state.academicStages.some(item => item.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
            state.academicStages.push({id:createId('stage'),name,order:state.academicStages.length,createdAt:new Date().toISOString()});
          }
        }
      }
      if (current === 4) {
        const name = val(fd,'onboardChapterName');
        if (name) {
          const subjectId = val(fd,'onboardChapterSubject');
          if (!state.subjects.some(item => item.id === subjectId)) throw new Error('Choose an existing subject for this chapter.');
          const stageId = val(fd,'onboardChapterStage') || 'unassigned';
          if (stageId !== 'unassigned' && !state.academicStages.some(item => item.id === stageId)) throw new Error('Choose an academic stage that still exists.');
          if (state.chapters.some(item => item.subjectId === subjectId && item.name.toLocaleLowerCase() === name.toLocaleLowerCase())) throw new Error('That chapter already exists under this subject.');
          const lectureCountMode = val(fd,'onboardChapterCountMode') || 'unknown';
          if (!['known','unknown','flexible'].includes(lectureCountMode)) throw new Error('Choose a valid lecture-count approach.');
          let totalLectures = null;
          let estimatedLectures = null;
          const rawLectureCount = val(fd,'onboardChapterLectures');
          if (lectureCountMode === 'known') {
            totalLectures = num(fd,'onboardChapterLectures',0);
            if (!Number.isInteger(totalLectures) || totalLectures < 1 || totalLectures > 500) throw new Error('Enter a confirmed whole-number total from 1 to 500, or choose Unknown for now / Flexible.');
          } else if (lectureCountMode === 'unknown' && rawLectureCount !== '') {
            estimatedLectures = num(fd,'onboardChapterLectures',0);
            if (!Number.isInteger(estimatedLectures) || estimatedLectures < 1 || estimatedLectures > 500) throw new Error('Enter a rough whole-number estimate from 1 to 500, or leave it blank.');
          }
          const createdChapter={id:createId('ch'),subjectId,name,academicStage:stageId,lectureCountMode,totalLectures,estimatedLectures,lastKnownTotal:totalLectures,notes:'',createdAt:new Date().toISOString()};
          state.chapters.push(createdChapter);
          const targetCount=lectureCountMode==='known'?totalLectures:lectureCountMode==='unknown'?estimatedLectures:0;
          ensureLecturePlaceholders(state,createdChapter,targetCount||0);
        }
      }
      if (current === steps.length - 1) {
        state.ui.onboardingDismissed = true;
        state.ui.onboardingStarted = false;
        state.ui.onboardingStep = 0;
        await persist({rerender:false});
        closeModal();
        await navigate('today');
        toast('Setup complete.');
        return false;
      }
      state.ui.onboardingStarted = true;
      state.ui.onboardingStep = current + 1;
      await persist({rerender:false});
      renderOnboardingStep(current + 1);
      return false;
    },
  });
  if (current === 4 && state.subjects.length) {
    bindLectureCountMode('onboardChapterCountMode','onboard-chapter-total-config','onboard-chapter-count-help');
  }
}

let reminderTimer = 0;
let notificationCheckRunning = false;
let notificationWakeListenersBound = false;
const NOTIFICATION_PAGES = new Set(['today','learning','study','reviews','planner','recovery','ritual','command','problems','settings','guide']);

function updateNotificationBell() {
  const button = $('[data-action="open-notifications"]');
  if (!button) return;
  const unread = (state?.settings?.notificationInbox || []).filter(item => !item.readAt).length;
  button.setAttribute('aria-label', `Notifications${unread ? `, ${unread} unread` : ''}`);
  const existing = button.querySelector('.notification-count');
  if (unread) {
    const badge = existing || document.createElement('span');
    badge.className = 'notification-count';
    badge.setAttribute('aria-hidden', 'true');
    badge.textContent = String(Math.min(99, unread));
    if (!existing) button.append(badge);
  } else existing?.remove();
}

function notificationCenter() {
  const items = state.settings.notificationInbox || [];
  const unread = items.filter(item => !item.readAt).length;
  const rows = items.length ? items.map(item => {
    const stamp = new Date(item.createdAt);
    const when = Number.isFinite(stamp.getTime()) ? `${formatDate(todayKey(stamp))} · ${formatTime(`${String(stamp.getHours()).padStart(2,'0')}:${String(stamp.getMinutes()).padStart(2,'0')}`)}` : 'Saved notification';
    const pageName = ({ today:'Today', learning:'Learning', study:'Study time', reviews:'Reviews', planner:'Planner', recovery:'Recovery', ritual:'Ritual & vision', command:'Command centre', problems:'Problem solving' })[item.page] || 'Open workspace';
    return `<article class="notification-item ${item.readAt ? '' : 'unread'}"><div><h3>${e(item.title)}${item.readAt ? '' : ' · New'}</h3><p>${e(item.body)}</p><small>${e(when)} · ${e(pageName)}</small></div><div class="notification-item-actions"><button class="button button-secondary button-small" data-action="notification-open:${e(item.id)}">Open</button>${item.readAt ? '' : `<button class="text-button" data-action="notification-read:${e(item.id)}">Mark read</button>`}</div></article>`;
  }).reverse().join('') : '<div class="empty-state"><div class="empty-mark">' + icon('bell',22) + '</div><h3>You’re all caught up</h3><p>Task reminders, Planner briefings and due-review summaries will appear here when relevant.</p></div>';
  return openModal({
    title: 'Notification centre',
    subtitle: unread ? `${unread} unread · ${items.length} saved on this device` : `${items.length} saved notification(s) · All read`,
    wide: true,
    content: `${items.length ? `<div class="notification-toolbar"><span class="field-hint">Recent notifications are kept on this device (up to 60).</span><div class="notification-item-actions"><button class="text-button" data-action="notification-read-all" ${unread ? '' : 'disabled'}>Mark all read</button><button class="text-button" data-action="notification-clear-all">Clear history</button></div></div>` : ''}<div class="notification-list">${rows}</div>`,
    cancelLabel: 'Close',
  });
}

async function showSystemNotification(title, body, tag, page = 'today') {
  if (!('Notification' in window) || Notification.permission !== 'granted' || window.isSecureContext === false) return false;
  const options = {
    body,
    icon: './assets/icons/icon-192.png',
    badge: './assets/icons/favicon.svg',
    tag: String(tag || `xenlyf-${Date.now()}`),
    renotify: false,
    timestamp: Date.now(),
    data: { page: NOTIFICATION_PAGES.has(page) ? page : 'today' },
  };
  try {
    const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
    if (reg?.showNotification) { await reg.showNotification(title, options); return true; }
    const notification = new Notification(title, options);
    notification.onclick = () => {
      window.focus();
      if (NOTIFICATION_PAGES.has(page)) navigate(page);
      notification.close();
    };
    return true;
  } catch (error) { console.warn('Could not show notification:', error); return false; }
}

async function addInAppNotification({ type = 'system', title, body, page = 'today', tag = '' }) {
  const item = {
    id: createId('notice'), type, title: String(title || 'XENLYF notification').slice(0,160),
    body: String(body || '').slice(0,600), page: NOTIFICATION_PAGES.has(page) ? page : 'today',
    createdAt: new Date().toISOString(), readAt: '',
  };
  state.settings.notificationInbox = [...(state.settings.notificationInbox || []), item].slice(-60);
  await persist({ rerender: false });
  updateNotificationBell();
  const shown = await showSystemNotification(item.title, item.body, tag || `xenlyf-${item.id}`, item.page);
  if (!shown && !document.hidden) toast(item.body, 'info');
  return item;
}

// Timed task reminders are per-task, while the daily summaries group related work
// to avoid flooding the student with one notification for every overdue item.
async function checkTaskReminders() {
  if (!state?.settings?.reminders) return;
  const due = dueTaskReminders(state);
  if (!due.length) return;
  const today = todayKey();
  const keys = new Set((state.settings.remindedTasks || []).filter(k => k.split('|')[1] >= today));
  for (const { task, minutesLeft, key } of due) {
    if (keys.has(key)) continue;
    keys.add(key);
    state.settings.remindedTasks = [...keys].slice(-1000);
    // Persist the de-duplication key before surfacing the reminder. A slow system
    // notification or a tab wake-up therefore cannot emit the same task twice.
    await persist({ rerender: false });
    const body = `${task.title} starts at ${formatTime(task.startTime)} (in ${minutesLeft} min).`;
    await addInAppNotification({ type: 'task', title: 'Task starting soon', body, page: 'planner', tag: `xenlyf-task-${task.id}-${task.date}-${task.startTime}` });
  }
}

async function checkReviewNotification() {
  if (!state?.settings?.reviewNotifications) return;
  const today = todayKey();
  if (state.settings.reviewNoticeDate === today) return;
  const due = dueReviews(state);
  if (!due.length) return;
  const overdue = due.filter(review => review.dueDate < today).length;
  const body = `${due.length} review${due.length === 1 ? '' : 's'} due${overdue ? `, including ${overdue} overdue` : ''}. Open Reviews to retrieve and record recall.`;
  state.settings.reviewNoticeDate = today;
  await addInAppNotification({ type: 'reviews', title: 'Reviews due', body, page: 'reviews', tag: `xenlyf-reviews-${today}` });
}

async function checkPlannerDigestNotification() {
  if (!state?.settings?.plannerDigestNotifications) return;
  const today = todayKey();
  if (state.settings.plannerDigestDate === today) return;
  const active = (state.tasks || []).filter(task => !task.done && !isTaskClosed(task) && task.date && task.date <= today);
  const overdue = active.filter(task => task.date < today).length;
  const dueToday = active.filter(task => task.date === today).length;
  if (!overdue && !dueToday) return;
  const body = `${overdue} overdue task${overdue===1?'':'s'} and ${dueToday} due today. Open Planner to choose what to reschedule, complete or intentionally skip.`;
  state.settings.plannerDigestDate = today;
  await addInAppNotification({ type: 'planner-digest', title: 'Your Planner briefing', body, page: overdue ? 'recovery' : 'planner', tag: `xenlyf-planner-${today}` });
}

async function runNotificationChecks() {
  if (notificationCheckRunning || !state) return;
  notificationCheckRunning = true;
  try {
    await checkTaskReminders();
    await checkPlannerDigestNotification();
    await checkReviewNotification();
  } catch (error) {
    console.warn('Notification check failed:', error);
  } finally { notificationCheckRunning = false; }
}

function startTaskReminderLoop() {
  clearInterval(reminderTimer);
  const check = () => { void runNotificationChecks(); };
  reminderTimer = setInterval(check, 20000);
  if (!notificationWakeListenersBound) {
    const wake = () => { if (!document.hidden) check(); };
    document.addEventListener('visibilitychange', wake);
    window.addEventListener('focus', wake);
    window.addEventListener('online', wake);
    notificationWakeListenersBound = true;
  }
  check();
}

async function requestNotificationPermission() {
  if (!('Notification' in window) || window.isSecureContext === false) {
    toast('System notifications need a supported browser and a secure HTTPS or localhost origin. The in-app notification centre still works.', 'error');
    return false;
  }
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') {
    toast('Notifications are blocked by this browser. Allow them in site permissions, then try again.', 'error');
    return false;
  }
  try {
    const permission = await Notification.requestPermission();
    if (permission === 'granted') return true;
    toast('Browser notification permission was not granted. In-app notifications remain available.', 'error');
  } catch (error) { toast(`Could not request notification permission: ${error.message || error}`, 'error'); }
  return false;
}

async function init() {
  state=await loadState();setFormatPreferences(state.settings);
  // Idempotently backfill numbered lecture records for previously configured totals/estimates.
  let generatedPlaceholders=0;
  for(const chapterRecord of state.chapters){
    const target=chapterRecord.lectureCountMode==='known'?Number(chapterRecord.totalLectures||0):chapterRecord.lectureCountMode==='unknown'?Number(chapterRecord.estimatedLectures||0):0;
    generatedPlaceholders+=ensureLecturePlaceholders(state,chapterRecord,target);
  }
  if(generatedPlaceholders) console.info(`Created ${generatedPlaceholders} missing numbered lecture entries from saved chapter counts/estimates.`);
  const requestedPage = new URLSearchParams(location.search).get('xenlyf-page');
  page = NOTIFICATION_PAGES.has(requestedPage) ? requestedPage : 'today';
  state.ui.activePage=page;rebalanceAdaptiveReviews(state);
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', event => {
    const message = event.data || {};
    if (message.type === 'XENLYF_NAVIGATE' && NOTIFICATION_PAGES.has(message.page)) { closeModal(); void navigate(message.page); }
  });
  const systemThemeQuery = window.matchMedia?.('(prefers-color-scheme: dark)');
  const refreshSystemTheme = () => { if (state.settings.theme === 'system') applyTheme(); };
  if (typeof systemThemeQuery?.addEventListener === 'function') systemThemeQuery.addEventListener('change', refreshSystemTheme);
  else systemThemeQuery?.addListener?.(refreshSystemTheme);
  if(state.timer?.running){state.timer.elapsedBeforeStart=currentTimerMs(state);state.timer.running=false;state.timer.startedAt=null;state.timer.breakStartedAt=Date.now();}
  document.body.innerHTML=renderShell(state,page);
  syncViewportLayout();
  render();
  startLiveClock();
  setMenuOpen(mobileSidebarLayout() ? false : desktopSidebarOpen);
  if(state.timer?.running||state.timer?.breakStartedAt)startTimerLoop();
  startTaskReminderLoop();
  // Save any normalised state and make sure the first visit has a durable database entry.
  await persist({rerender:false});
  // Step-by-step onboarding. The latest completed step is saved, so closing and
  // reopening the app resumes the wizard without discarding completed setup.
  if(!state.ui.onboardingDismissed && (!state.subjects.length || state.ui.onboardingStarted)) {
    renderOnboardingStep(state.ui.onboardingStep || 0);
  }
}

function startServiceWorkerUpdates() {
  if (!('serviceWorker' in navigator) || !(location.protocol === 'https:' || location.hostname === 'localhost')) return;

  let hadController = Boolean(navigator.serviceWorker.controller);
  let reloadStarted = false;
  let checking = false;
  let lastCheckAt = 0;

  const reloadOnce = target => {
    if (reloadStarted) return;
    const key = `xenlyf-reload-${String(target || 'new-worker').replace(/[^a-zA-Z0-9_-]/g, '_')}`;
    try {
      if (sessionStorage.getItem(key) === 'done') return;
      sessionStorage.setItem(key, 'done');
    } catch { /* The in-memory guard still prevents a same-document reload loop. */ }
    reloadStarted = true;
    location.reload();
  };

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    const controller = navigator.serviceWorker.controller;
    if (hadController && controller) {
      let workerVersion = controller.scriptURL;
      try { workerVersion = new URL(controller.scriptURL).searchParams.get('v') || controller.scriptURL; } catch { /* Keep script URL fallback. */ }
      reloadOnce(`worker-${workerVersion}`);
    }
    hadController = Boolean(controller);
  });

  navigator.serviceWorker.addEventListener('message', event => {
    const message = event.data || {};
    if (message.type === 'XENLYF_VERSION' && message.version && message.version !== APP_VERSION) {
      reloadOnce(`version-${message.version}`);
    }
  });

  const checkForUpdate = async ({ force = false } = {}) => {
    const now = Date.now();
    if (checking || document.visibilityState !== 'visible' || (!force && now - lastCheckAt < 15000)) return;
    checking = true;
    lastCheckAt = now;
    try {
      // The query changes with every release to defeat stale CDN/browser entries for sw.js.
      const registration = await navigator.serviceWorker.register(`./sw.js?v=${encodeURIComponent(APP_VERSION)}`, { updateViaCache: 'none' });
      await registration.update();
      if (registration.waiting) registration.waiting.postMessage({ type: 'SKIP_WAITING' });
    } catch (error) {
      console.warn('XENLYF update check failed:', error);
    } finally {
      checking = false;
    }
  };

  // Run before loading state and rendering so the update lifecycle is listening as early as possible.
  void checkForUpdate({ force: true });
  window.addEventListener('pageshow', () => void checkForUpdate());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void checkForUpdate();
  });
}

startServiceWorkerUpdates();
init().catch(error=>{console.error(error);document.body.innerHTML=`<main style="padding:30px;font:14px system-ui"><h1>XENLYF could not start</h1><p>${e(error.message)}</p><p>Try opening the app in a modern browser with local storage enabled.</p></main>`;});
