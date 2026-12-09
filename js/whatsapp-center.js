/* W1 WhatsApp notification center */
(() => {
 const esc=v=>String(v??"").replace(/[&<>'"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c]));
 const date=v=>{const d=new Date(v);return !v||isNaN(d)? "—":d.toLocaleString("ar-SA",{timeZone:"Asia/Riyadh",dateStyle:"short",timeStyle:"short"});};
 const status=v=>v==="accepted"?"قبول من المزود":v==="failed"?"فشل":v||"—";
 function open(){
  const root=document.getElementById("content");if(!root)return;
  root.innerHTML=`<section class="wa-center">
   <div class="wa-heading"><div><span class="wa-eyebrow">إدارة التواصل</span><h1><i class="fa-brands fa-whatsapp"></i> مركز إرسال التنبيهات</h1><p>إدارة تذكيرات التقارير الأسبوعية عبر واتساب.</p></div><span class="wa-connection" id="waConnection"><i></i> جارٍ الاتصال</span></div>
   <div class="wa-notice"><i class="fa-solid fa-shield-halved"></i><div><strong>الإرسال التلقائي متوقف افتراضيًا</strong><span>لن تعمل الجدولة إلا بعد تفعيلها وحفظها. الإرسال اليدوي يحتاج تأكيدًا صريحًا.</span></div></div>
   <div class="wa-stats">
    <article class="wa-stat"><span class="wa-stat-icon purple"><i class="fa-solid fa-user-clock"></i></span><div><small>موظفون لم يرفعوا</small><strong id="waPending">—</strong><em id="waWeek">الأسبوع الحالي</em></div></article>
    <article class="wa-stat"><span class="wa-stat-icon green"><i class="fa-solid fa-paper-plane"></i></span><div><small>قبول المزود اليوم</small><strong id="waAccepted">—</strong><em>ليس تأكيدًا للتسليم</em></div></article>
    <article class="wa-stat"><span class="wa-stat-icon red"><i class="fa-solid fa-circle-exclamation"></i></span><div><small>رسائل فشلت اليوم</small><strong id="waFailed">—</strong><em>قابلة لإعادة المحاولة</em></div></article>
    <article class="wa-stat"><span class="wa-stat-icon blue"><i class="fa-regular fa-clock"></i></span><div><small>حالة الجدولة</small><strong id="waState">متوقفة</strong><em>Asia/Riyadh</em></div></article>
   </div>

   <nav class="wa-tabs" aria-label="أقسام مركز واتساب">
    <button type="button" class="wa-tab active" data-wa-tab="reminders"><i class="fa-regular fa-bell"></i><span>التذكيرات</span><small>تذكير الموظفين ورؤساء الأقسام</small></button>
    <button type="button" class="wa-tab" data-wa-tab="accountability"><i class="fa-solid fa-clipboard-question"></i><span>مساءلة الموظفين</span><small>طلب توضيح عدم رفع التقرير</small></button>
    <button type="button" class="wa-tab" data-wa-tab="history"><i class="fa-solid fa-clock-rotate-left"></i><span>سجل الإرسال</span><small>متابعة نتائج الرسائل</small></button>
   </nav>
   <div class="wa-tab-panel active" data-wa-panel="reminders">
   <section class="wa-panel wa-manager-control"><div class="wa-panel-head"><div><span>تذكير رؤساء الأقسام</span><h2>تذكير رؤساء الأقسام</h2></div><i class="fa-solid fa-user-tie"></i></div><div class="wa-manager-control-body"><div><strong>موعد الإرسال: الخميس، 7:00 مساءً</strong><p>القالب: weekly_report01 — يتضمن عدد وأسماء الموظفين المتأخرين (حتى 6 أسماء). التجربة الحالية لكل قسم فقط.</p><small id="waManagerState">جارٍ قراءة الحالة...</small></div><div class="wa-manager-actions"><button id="waManagerSend" class="wa-btn wa-btn-send" type="button">إرسال تذكير الآن</button><button id="waManagerToggle" class="wa-btn wa-btn-muted" type="button" disabled>تحميل الحالة...</button></div></div></section>

   </div>
   <div class="wa-tab-panel" data-wa-panel="accountability">
   <section class="wa-panel wa-accountability"><div class="wa-panel-head"><div><span>مساءلة الموظفين</span><h2>إرسال طلب توضيح عدم رفع التقرير</h2></div><i class="fa-solid fa-clipboard-question"></i></div>
    <p class="wa-muted">القالب: weekly_report_missing_explanation — يرسل اسم الموظف والقسم. لا يظهر في القائمة إلا من لم يرفع التقرير ولديه رقم واتساب صالح.</p>
    <div class="wa-accountability-settings"><label>يوم الإرسال الأسبوعي<select id="waAccDay"><option value="SUN">الأحد</option><option value="MON">الإثنين</option><option value="TUE">الثلاثاء</option><option value="WED">الأربعاء</option><option value="THU">الخميس</option><option value="FRI">الجمعة</option><option value="SAT">السبت</option></select></label><label>وقت الإرسال<input id="waAccTime" type="time" value="10:00"></label><label class="wa-enable-row"><input type="checkbox" id="waAccEnabled"><span><b>تفعيل المساءلة الأسبوعية</b><small>إرسال تلقائي في اليوم والوقت المحددين.</small></span></label><button id="waAccSave" class="wa-btn wa-btn-muted">حفظ إعدادات المساءلة</button></div>
    <div class="wa-accountability-list-head"><strong>الموظفون المستحقون للمساءلة <span id="waAccCount">0</span></strong><div><button type="button" id="waAccSelectAll" class="wa-btn wa-btn-muted">تحديد الكل</button><button type="button" id="waAccRefresh" class="wa-btn wa-btn-muted">تحديث</button></div></div>
    <div id="waAccEmployees" class="wa-acc-employees"><div class="wa-empty">جارٍ تحميل الموظفين...</div></div>
    <div class="wa-accountability-footer"><span id="waAccHint">حدد الموظفين المراد مساءلتهم.</span><button id="waAccSend" class="wa-btn wa-btn-send"><i class="fa-brands fa-whatsapp"></i> إرسال المساءلة للمحدد</button></div>
   </section>
   </div>
   <div class="wa-tab-panel" data-wa-panel="history">
   <section class="wa-panel wa-logs"><div class="wa-panel-head"><div><span>جدولة التذكيرات</span><h2>مواعيد الإرسال</h2></div><i class="fa-regular fa-calendar-check"></i></div>
    <p class="wa-muted">يُستهدف الموظفون النشطون الذين لم يرفعوا تقرير الأسبوع الحالي فقط.</p>
    <div class="wa-reminder-row"><div class="wa-reminder-number">01</div><div class="wa-reminder-info"><strong>التذكير الأول — رسالة أولى</strong><small>القالب: weekly_report_reminder202612</small></div><label class="wa-time-field">الوقت<input id="waT1" type="time" value="10:00"></label></div>
    <div class="wa-reminder-row"><div class="wa-reminder-number">02</div><div class="wa-reminder-info"><strong>التذكير الثاني — عاجل</strong><small>القالب: weekly_report_reminder2026121</small></div><label class="wa-time-field">الوقت<input id="waT2" type="time" value="16:00"></label></div>
    <div class="wa-reminder-row"><div class="wa-reminder-number">03</div><div class="wa-reminder-info"><strong>التذكير الثالث — عاجل</strong><small>القالب: weekly_report_reminder2026121</small></div><label class="wa-time-field">الوقت<input id="waT3" type="time" value="19:00"></label></div>
    <label class="wa-enable-row"><input type="checkbox" id="waEnabled"><span><b>تفعيل الإرسال التلقائي</b><small>إنشاء مواعيد تشغيل يومية بالأوقات المحددة.</small></span></label>
    <div class="wa-panel-foot"><span><i class="fa-solid fa-clock"></i> توقيت السعودية</span><button id="waSave" class="wa-btn wa-btn-muted">حفظ الجدولة</button></div>
   </section><section class="wa-panel wa-send-panel"><div class="wa-panel-head"><div><span>إجراء يدوي</span><h2>إرسال التنبيهات</h2></div><i class="fa-solid fa-paper-plane"></i></div><div class="wa-send-illustration"><i class="fa-brands fa-whatsapp"></i></div><h3>تذكير الموظفين المتأخرين</h3><label class="wa-template-field">قالب الرسالة<select id="waTemplate"><option value="weekly_report_reminder202612">التذكير الأول — رسالة أولى</option><option value="weekly_report_reminder2026121">التذكير الثاني — تذكير عاجل</option></select></label><p>يعيد الخادم فحص التقرير ورقم الجوال لحظة الإرسال، ويستبعد من رفع تقريره.</p><button id="waSend" class="wa-btn wa-btn-send"><i class="fa-solid fa-paper-plane"></i> إرسال الآن</button><button id="waRetry" class="wa-btn wa-btn-muted">إعادة محاولة الفاشل</button><small class="wa-disabled-note">القوالب المتاحة: weekly_report_reminder202612 و weekly_report_reminder2026121</small></section></div>
   <div class="wa-layout"><section class="wa-panel wa-schedule"><div class="wa-panel-head"><div><span>جدولة التذكيرات</span><h2>مواعيد الإرسال</h2></div><i class="fa-regular fa-calendar-check"></i></div>
    <p class="wa-muted">يُستهدف الموظفون النشطون الذين لم يرفعوا تقرير الأسبوع الحالي فقط.</p>
    <div class="wa-reminder-row"><div class="wa-reminder-number">01</div><div class="wa-reminder-info"><strong>التذكير الأول — رسالة أولى</strong><small>القالب: weekly_report_reminder202612</small></div><label class="wa-time-field">الوقت<input id="waT1" type="time" value="10:00"></label></div>
    <div class="wa-reminder-row"><div class="wa-reminder-number">02</div><div class="wa-reminder-info"><strong>التذكير الثاني — عاجل</strong><small>القالب: weekly_report_reminder2026121</small></div><label class="wa-time-field">الوقت<input id="waT2" type="time" value="16:00"></label></div>
    <div class="wa-reminder-row"><div class="wa-reminder-number">03</div><div class="wa-reminder-info"><strong>التذكير الثالث — عاجل</strong><small>القالب: weekly_report_reminder2026121</small></div><label class="wa-time-field">الوقت<input id="waT3" type="time" value="19:00"></label></div>
    <label class="wa-enable-row"><input type="checkbox" id="waEnabled"><span><b>تفعيل الإرسال التلقائي</b><small>إنشاء مواعيد تشغيل يومية بالأوقات المحددة.</small></span></label>
    <div class="wa-panel-foot"><span><i class="fa-solid fa-clock"></i> توقيت السعودية</span><button id="waSave" class="wa-btn wa-btn-muted">حفظ الجدولة</button></div>
   </section><section class="wa-panel wa-send-panel"><div class="wa-panel-head"><div><span>إجراء يدوي</span><h2>إرسال التنبيهات</h2></div><i class="fa-solid fa-paper-plane"></i></div><div class="wa-send-illustration"><i class="fa-brands fa-whatsapp"></i></div><h3>تذكير الموظفين المتأخرين</h3><label class="wa-template-field">قالب الرسالة<select id="waTemplate"><option value="weekly_report_reminder202612">التذكير الأول — رسالة أولى</option><option value="weekly_report_reminder2026121">التذكير الثاني — تذكير عاجل</option></select></label><p>يعيد الخادم فحص التقرير ورقم الجوال لحظة الإرسال، ويستبعد من رفع تقريره.</p><button id="waSend" class="wa-btn wa-btn-send"><i class="fa-solid fa-paper-plane"></i> إرسال الآن</button><button id="waRetry" class="wa-btn wa-btn-muted">إعادة محاولة الفاشل</button><small class="wa-disabled-note">القوالب المتاحة: weekly_report_reminder202612 و weekly_report_reminder2026121</small></section></div>
   <section class="wa-panel wa-logs"><div class="wa-panel-head"><div><span>سجل العمليات</span><h2>سجل إرسال التنبيهات</h2></div><i class="fa-solid fa-list-check"></i></div><div class="wa-log-filters"><input id="waSearch" type="search" placeholder="بحث باسم الموظف أو القسم"><select id="waFilter"><option value="">كل الحالات</option><option value="accepted">قبول من المزود</option><option value="failed">فشل</option></select><button id="waRefresh" class="wa-btn wa-btn-muted">تحديث السجل</button></div><div id="waLogRows" class="wa-empty">جارٍ تحميل السجل...</div></section>
   </div>
  </section>`;
  document.querySelectorAll("[data-wa-tab]").forEach(btn=>btn.addEventListener("click",()=>switchTab(btn.dataset.waTab)));
  document.getElementById("waSave").onclick=save;
  document.getElementById("waManagerToggle").onclick=toggleManagerReminder;
  document.getElementById("waManagerSend").onclick=sendManagerReminderNow;
  document.getElementById("waAccSave").onclick=saveAccountability;
  document.getElementById("waAccSend").onclick=sendAccountability;
  document.getElementById("waAccRefresh").onclick=loadAccountability;
  document.getElementById("waAccSelectAll").onclick=toggleAllAccountability;
  document.getElementById("waSend").onclick=send;
  document.getElementById("waRetry").onclick=retry;
  document.getElementById("waRefresh").onclick=load;
  ["waSearch","waFilter"].forEach(id=>document.getElementById(id).addEventListener(id==="waSearch"?"input":"change",()=>render(window.waData?.logs||[])));
  load();
 }


 function switchTab(name){
  document.querySelectorAll(".wa-tab").forEach(x=>x.classList.toggle("active",x.dataset.waTab===name));
  document.querySelectorAll(".wa-tab-panel").forEach(x=>x.classList.toggle("active",x.dataset.waPanel===name));
 }
 function modal({title="تأكيد العملية",message="",icon="fa-calendar-check",confirmText="تأكيد",cancelText="إلغاء",hideCancel=false}){
  return new Promise(resolve=>{
   const old=document.getElementById("waDialog");if(old)old.remove();
   const el=document.createElement("div");el.id="waDialog";el.className="wa-dialog-backdrop";
   el.innerHTML=`<section class="wa-dialog" role="dialog" aria-modal="true" aria-labelledby="waDialogTitle">
    <button type="button" class="wa-dialog-close" aria-label="إغلاق"><i class="fa-solid fa-xmark"></i></button>
    <div class="wa-dialog-icon"><i class="fa-solid ${icon}"></i></div>
    <h3 id="waDialogTitle">${esc(title)}</h3><p>${esc(message)}</p>
    <div class="wa-dialog-actions">${hideCancel?"":'<button type="button" class="wa-dialog-cancel">'+esc(cancelText)+'</button>'}<button type="button" class="wa-dialog-confirm">${esc(confirmText)}</button></div>
   </section>`;
   document.body.appendChild(el);
   const finish=v=>{el.remove();resolve(v);};
   el.querySelector(".wa-dialog-close").onclick=()=>finish(false);
   el.querySelector(".wa-dialog-cancel")?.addEventListener("click",()=>finish(false));
   el.querySelector(".wa-dialog-confirm").onclick=()=>finish(true);
   el.addEventListener("click",e=>{if(e.target===el)finish(false);});
  });
 }
 function msg(t){if(typeof showSuccess==="function")showSuccess(t,"مركز التنبيهات");else modal({title:"تم بنجاح",message:t,icon:"fa-circle-check",confirmText:"حسنًا",hideCancel:true});}

 async function load(){
  try{
   const r=await api("getWhatsAppCenter");if(!r.success)throw Error(r.message||"تعذر تحميل المركز");window.waData=r;
   document.getElementById("waConnection").innerHTML="<i></i> متصل بالخادم";document.getElementById("waConnection").classList.add("is-online");
   document.getElementById("waPending").textContent=r.pendingCount??0;document.getElementById("waWeek").textContent=r.week||"الأسبوع الحالي";
   document.getElementById("waAccepted").textContent=r.acceptedToday??0;document.getElementById("waFailed").textContent=r.failedToday??0;
   const s=r.settings||{};document.getElementById("waTemplate").value=s.templateName||"weekly_report_reminder202612";[1,2,3].forEach(n=>document.getElementById("waT"+n).value=s["time"+n]||["10:00","16:00","19:00"][n-1]);
   document.getElementById("waEnabled").checked=String(s.enabled)==="true";document.getElementById("waState").textContent=String(s.enabled)==="true"?"مفعّلة":"متوقفة";
   const managerOn=!!r.managerReminderEnabled;const managerButton=document.getElementById("waManagerToggle");managerButton.disabled=false;managerButton.dataset.enabled=String(managerOn);managerButton.textContent=managerOn?"إيقاف التذكير":"تشغيل التذكير";managerButton.classList.toggle("wa-manager-on",managerOn);
   document.getElementById("waManagerState").textContent=managerOn?"التذكير مفعّل — سيتم الإرسال يوم الخميس الساعة 7 مساءً":"التذكير متوقف — لن يتم إرسال رسائل لرؤساء الأقسام";render(r.logs||[]);loadAccountability();
  }catch(e){document.getElementById("waConnection").textContent="تعذر الاتصال";document.getElementById("waLogRows").textContent=e.message;}
 }
 function render(rows){
  const q=(document.getElementById("waSearch")?.value||"").toLowerCase(),f=document.getElementById("waFilter")?.value||"";
  const a=rows.filter(x=>(!f||x.status===f)&&(!q||String(x.employeeName+" "+x.department).toLowerCase().includes(q)));
  const root=document.getElementById("waLogRows");if(!a.length){root.className="wa-empty";root.textContent="لا توجد عمليات إرسال مطابقة";return;}
  root.className="wa-table-wrap";root.innerHTML=`<table class="wa-table"><thead><tr><th>الموظف</th><th>القسم</th><th>الجوال</th><th>وقت المحاولة</th><th>الحالة</th><th>المصدر</th></tr></thead><tbody>${a.map(x=>`<tr><td>${esc(x.employeeName)}</td><td>${esc(x.department)}</td><td dir="ltr">${esc(x.phone)}</td><td>${esc(date(x.createdAt))}</td><td><span class="wa-status ${x.status==="accepted"?"accepted":"failed"}">${status(x.status)}</span></td><td>${x.source==="scheduled"?"تلقائي":x.source==="retry"?"إعادة محاولة":"يدوي"}</td></tr>`).join("")}</tbody></table>`;
 }
 async function save(){
  const enabled=document.getElementById("waEnabled").checked;
  if(enabled&&!await modal({title:"تأكيد تفعيل الجدولة",message:"سيتم إرسال رسائل واتساب تلقائيًا يوميًا في المواعيد المحددة للموظفين المتأخرين عن رفع التقرير. هل توافق على التفعيل؟",icon:"fa-calendar-check",confirmText:"تأكيد التفعيل"}))return;
  const b=document.getElementById("waSave");b.disabled=true;
  try{const r=await api("saveWhatsAppSettings",{enabled,templateName:document.getElementById("waTemplate").value,time1:document.getElementById("waT1").value,time2:document.getElementById("waT2").value,time3:document.getElementById("waT3").value});if(!r.success)throw Error(r.message);msg(r.message);await load();}catch(e){await modal({title:"تعذر إتمام العملية",message:e.message,icon:"fa-circle-exclamation",confirmText:"حسنًا",hideCancel:true});}finally{b.disabled=false;}
 }



 async function loadAccountability(){
  const root=document.getElementById("waAccEmployees");if(!root)return;
  try{
   const r=await api("getAccountabilityCenter");if(!r.success)throw Error(r.message||"تعذر تحميل قائمة المساءلة");
   window.waAccData=r;const s=r.settings||{};
   document.getElementById("waAccDay").value=s.day||"FRI";document.getElementById("waAccTime").value=s.time||"10:00";document.getElementById("waAccEnabled").checked=String(s.enabled)==="true";
   document.getElementById("waAccCount").textContent=(r.pendingEmployees||[]).length;
   if(!r.pendingEmployees?.length){root.className="wa-empty";root.textContent="لا يوجد موظفون مستحقون للمساءلة حاليًا.";return;}
   root.className="wa-acc-employees";root.innerHTML=r.pendingEmployees.map(e=>`<label class="wa-acc-employee"><input type="checkbox" class="waAccEmp" value="${esc(e.id)}" ${e.hasPhone?"":"disabled"}><span><b>${esc(e.name)}</b><small>${esc(e.department)} · ${e.hasPhone?esc(e.phone):"لا يوجد رقم واتساب صالح"}</small></span>${e.hasPhone?"":'<em>غير متاح</em>'}</label>`).join("");
   document.querySelectorAll(".waAccEmp").forEach(x=>x.addEventListener("change",updateAccHint));updateAccHint();renderAccountabilityLogs(r.logs||[]);
  }catch(e){root.className="wa-empty";root.textContent=e.message;}
 }
 function renderAccountabilityLogs(rows){
  const root=document.getElementById("waAccLogs");if(!root)return;
  if(!rows.length){root.className="wa-empty";root.textContent="لا توجد مساءلات مسجلة حتى الآن.";return;}
  root.className="wa-table-wrap";root.innerHTML=`<table class="wa-table"><thead><tr><th>الموظف</th><th>القسم</th><th>التاريخ</th><th>الحالة</th><th>المصدر</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${esc(x.employeeName)}</td><td>${esc(x.department)}</td><td>${esc(date(x.createdAt))}</td><td><span class="wa-status ${x.status==="accepted"?"accepted":"failed"}">${status(x.status)}</span></td><td>${x.source==="scheduled"?"مجدول":"يدوي"}</td></tr>`).join("")}</tbody></table>`;
 }
 function selectedAccountabilityIds(){return [...document.querySelectorAll(".waAccEmp:checked")].map(x=>x.value);}
 function updateAccHint(){const n=selectedAccountabilityIds().length;const el=document.getElementById("waAccHint");if(el)el.textContent=n?"تم تحديد "+n+" موظفًا للمساءلة.":"حدد الموظفين المراد مساءلتهم.";}
 function toggleAllAccountability(){const boxes=[...document.querySelectorAll(".waAccEmp:not(:disabled)")];const all=boxes.length&&boxes.every(x=>x.checked);boxes.forEach(x=>x.checked=!all);updateAccHint();}
 async function saveAccountability(){
  const enabled=document.getElementById("waAccEnabled").checked;
  if(enabled&&!await modal({title:"تأكيد تفعيل المساءلة الأسبوعية",message:"سيتم إرسال قالب طلب توضيح عدم رفع التقرير تلقائيًا في اليوم والوقت المحددين، للموظفين الذين ما زالوا لم يرفعوا التقرير. هل توافق؟",icon:"fa-calendar-check",confirmText:"تفعيل الجدولة"}))return;
  const b=document.getElementById("waAccSave");b.disabled=true;
  try{const r=await api("saveAccountabilitySettings",{day:document.getElementById("waAccDay").value,time:document.getElementById("waAccTime").value,enabled});if(!r.success)throw Error(r.message||"تعذر حفظ الإعدادات");msg(r.message);await loadAccountability();}
  catch(e){await modal({title:"تعذر حفظ الإعدادات",message:e.message,icon:"fa-circle-exclamation",confirmText:"حسنًا",hideCancel:true});}finally{b.disabled=false;}
 }
 async function sendAccountability(){
  const ids=selectedAccountabilityIds();if(!ids.length){await modal({title:"لم يتم تحديد موظفين",message:"حدد موظفًا واحدًا على الأقل من القائمة.",icon:"fa-circle-info",confirmText:"حسنًا",hideCancel:true});return;}
  if(!await modal({title:"تأكيد إرسال المساءلة",message:"سيتم إرسال القالب weekly_report_missing_explanation إلى "+ids.length+" موظفًا محددًا فقط. لا يمكن تكرار المساءلة للموظف نفسه عن التقرير الحالي بعد قبول المزود. هل تريد المتابعة؟",icon:"fa-paper-plane",confirmText:"إرسال المساءلة"}))return;
  const b=document.getElementById("waAccSend");b.disabled=true;
  try{const r=await api("sendAccountability",{employeeIds:ids});if(!r.success)throw Error(r.message||"تعذر الإرسال");await modal({title:"نتيجة الإرسال",message:r.message+" المقبولة: "+(r.sent||0)+"، الفاشلة: "+(r.failed||0)+"، المستبعدة: "+(r.skipped||0)+".",icon:"fa-circle-check",confirmText:"حسنًا",hideCancel:true});await loadAccountability();}
  catch(e){await modal({title:"تعذر إرسال المساءلة",message:e.message,icon:"fa-circle-exclamation",confirmText:"حسنًا",hideCancel:true});}finally{b.disabled=false;}
 }

 async function sendManagerReminderNow(){
  const ok=await modal({title:"تأكيد الإرسال المباشر",message:"سيتم إرسال قالب weekly_report01 الآن إلى رؤساء جميع الأقسام الذين لديهم موظفون لم يرفعوا التقرير الأسبوعي. سيتم إرسال بيانات كل قسم إلى رئيسه فقط. هل تريد المتابعة؟",icon:"fa-paper-plane",confirmText:"إرسال الآن"});
  if(!ok)return;
  const b=document.getElementById("waManagerSend");b.disabled=true;
  try{const r=await api("sendManagerWhatsAppReminders",{});if(!r.success)throw Error(r.message||"تعذر تنفيذ الإرسال");await modal({title:"نتيجة الإرسال المباشر",message:r.message+" عدد الرسائل المقبولة: "+(r.sent??0)+"، الفاشلة: "+(r.failed??0)+"، المستبعدة: "+(r.skipped??0)+".",icon:"fa-circle-check",confirmText:"حسنًا",hideCancel:true});await load();}
  catch(e){await modal({title:"تعذر الإرسال",message:e.message,icon:"fa-circle-exclamation",confirmText:"حسنًا",hideCancel:true});}
  finally{b.disabled=false;}
 }
 async function toggleManagerReminder(){
  const b=document.getElementById("waManagerToggle");const enabled=b.dataset.enabled!=="true";
  const ok=await modal({title:enabled?"تأكيد تشغيل تذكير رؤساء الأقسام":"تأكيد إيقاف تذكير رئيس القسم",message:enabled?"سيتم إرسال تذكير واتساب إلى رؤساء الأقسام كل يوم خميس الساعة 7 مساءً، متضمنًا أسماء الموظفين المتأخرين. لن تُرسل رسالة الآن. هل تريد التشغيل؟":"سيتم إيقاف موعد تذكير رؤساء الأقسام، ولن تُرسل رسائل تلقائية حتى تعيد تشغيله. هل تريد الإيقاف؟",icon:enabled?"fa-calendar-check":"fa-pause-circle",confirmText:enabled?"تشغيل التذكير":"إيقاف التذكير"});
  if(!ok)return;b.disabled=true;
  try{const r=await api("setManagerReminderEnabled",{enabled});if(!r.success)throw Error(r.message||"تعذر تحديث حالة التذكير");await modal({title:"تم تحديث الإعداد",message:r.message,icon:"fa-circle-check",confirmText:"حسنًا",hideCancel:true});await load();}
  catch(e){await modal({title:"تعذر تحديث التذكير",message:e.message,icon:"fa-circle-exclamation",confirmText:"حسنًا",hideCancel:true});}
  finally{b.disabled=false;}
 }
 async function send(){
  if(!await modal({title:"تأكيد الإرسال اليدوي",message:"سيتم إرسال قالب واتساب الآن إلى الموظفين النشطين الذين لم يرفعوا تقرير الأسبوع الحالي ولديهم رقم جوال صالح. هل تريد المتابعة؟",icon:"fa-paper-plane",confirmText:"إرسال الآن"}))return;
  const b=document.getElementById("waSend");b.disabled=true;
  try{const r=await api("sendWhatsAppReminders",{templateName:document.getElementById("waTemplate").value});if(!r.success)throw Error(r.message);msg(r.message);await load();}catch(e){await modal({title:"تعذر إتمام العملية",message:e.message,icon:"fa-circle-exclamation",confirmText:"حسنًا",hideCancel:true});}finally{b.disabled=false;}
 }
 async function retry(){
  if(!await modal({title:"إعادة محاولة الإرسال",message:"سيتم إعادة محاولة إرسال الرسائل الفاشلة المؤهلة فقط. هل تريد المتابعة؟",icon:"fa-rotate",confirmText:"إعادة المحاولة"}))return;
  const b=document.getElementById("waRetry");b.disabled=true;
  try{const r=await api("retryWhatsAppFailed");if(!r.success)throw Error(r.message);msg(r.message);await load();}catch(e){await modal({title:"تعذر إتمام العملية",message:e.message,icon:"fa-circle-exclamation",confirmText:"حسنًا",hideCancel:true});}finally{b.disabled=false;}
 }
 document.addEventListener("click",e=>{const c=e.target.closest('.menu-card[data-page="whatsapp"]');if(!c)return;document.querySelectorAll(".menu-card").forEach(x=>x.classList.remove("active"));c.classList.add("active");open();});
 window.openWhatsAppCenter=open;
})();