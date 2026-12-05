/* مركز إرسال التنبيهات - واجهة أولية */
(() => {
  function openCenter() {
    const content = document.getElementById("content");
    if (!content) return;
    content.innerHTML = `
      <section class="wa-center">
        <div class="wa-heading">
          <div>
            <span class="wa-eyebrow">إدارة التواصل</span>
            <h1><i class="fa-brands fa-whatsapp"></i> مركز إرسال التنبيهات</h1>
            <p>إدارة تذكيرات التقارير الأسبوعية عبر واتساب ومتابعة حالة الإرسال.</p>
          </div>
          <span class="wa-connection"><i></i> بانتظار ربط الإرسال</span>
        </div>

        <div class="wa-notice">
          <i class="fa-solid fa-shield-halved"></i>
          <div><strong>الإرسال غير مفعّل حاليًا</strong><span>هذه واجهة المركز فقط. لن تُرسل أي رسائل حتى استكمال ربط الخادم والتحقق من صلاحيات المدير العام.</span></div>
        </div>

        <div class="wa-stats">
          <article class="wa-stat"><span class="wa-stat-icon purple"><i class="fa-solid fa-user-clock"></i></span><div><small>موظفون لم يرفعوا</small><strong>—</strong><em>سيظهر العدد بعد الربط</em></div></article>
          <article class="wa-stat"><span class="wa-stat-icon green"><i class="fa-solid fa-paper-plane"></i></span><div><small>رسائل تم قبولها</small><strong>—</strong><em>لا توجد بيانات إرسال بعد</em></div></article>
          <article class="wa-stat"><span class="wa-stat-icon red"><i class="fa-solid fa-circle-exclamation"></i></span><div><small>رسائل فشلت</small><strong>—</strong><em>لا توجد بيانات إرسال بعد</em></div></article>
          <article class="wa-stat"><span class="wa-stat-icon blue"><i class="fa-regular fa-clock"></i></span><div><small>موعد التذكير القادم</small><strong>—</strong><em>لم تتم جدولة أي مواعيد</em></div></article>
        </div>

        <div class="wa-layout">
          <section class="wa-panel wa-schedule">
            <div class="wa-panel-head"><div><span>جدولة التذكيرات</span><h2>مواعيد إرسال التنبيهات</h2></div><i class="fa-regular fa-calendar-check"></i></div>
            <p class="wa-muted">حدد المواعيد المناسبة للتذكير بالموظفين الذين لم يرفعوا تقرير الأسبوع الحالي.</p>
            <div class="wa-reminder-row"><div class="wa-reminder-number">01</div><div class="wa-reminder-info"><strong>التذكير الأول</strong><small>التنبيه الأساسي</small></div><label class="wa-time-field">الوقت<input type="time" value="10:00" disabled></label><span class="wa-state">غير مجدول</span></div>
            <div class="wa-reminder-row"><div class="wa-reminder-number">02</div><div class="wa-reminder-info"><strong>التذكير الثاني</strong><small>متابعة المتأخرين</small></div><label class="wa-time-field">الوقت<input type="time" value="16:00" disabled></label><span class="wa-state">غير مجدول</span></div>
            <div class="wa-reminder-row"><div class="wa-reminder-number">03</div><div class="wa-reminder-info"><strong>التذكير الثالث</strong><small>التذكير الأخير</small></div><label class="wa-time-field">الوقت<input type="time" value="19:00" disabled></label><span class="wa-state">غير مجدول</span></div>
            <div class="wa-panel-foot"><span><i class="fa-solid fa-clock"></i> التوقيت المعتمد: السعودية (Asia/Riyadh)</span><button type="button" disabled class="wa-btn wa-btn-muted">حفظ الجدولة</button></div>
          </section>

          <section class="wa-panel wa-send-panel">
            <div class="wa-panel-head"><div><span>إجراء يدوي</span><h2>إرسال التنبيهات</h2></div><i class="fa-solid fa-paper-plane"></i></div>
            <div class="wa-send-illustration"><i class="fa-brands fa-whatsapp"></i></div>
            <h3>إرسال تذكير للموظفين المتأخرين</h3>
            <p>سيتم استهداف الموظفين النشطين الذين لم يرفعوا تقرير الأسبوع الحالي فقط، مع استبعاد من رفع تقريره قبل الإرسال.</p>
            <button type="button" disabled class="wa-btn wa-btn-send"><i class="fa-solid fa-paper-plane"></i> إرسال الآن</button>
            <small class="wa-disabled-note">يتاح الإرسال بعد تفعيل الربط الآمن.</small>
          </section>
        </div>

        <section class="wa-panel wa-logs">
          <div class="wa-panel-head"><div><span>سجل العمليات</span><h2>سجل إرسال التنبيهات</h2></div><i class="fa-solid fa-list-check"></i></div>
          <div class="wa-log-filters"><input type="search" placeholder="بحث باسم الموظف" disabled><select disabled><option>كل الحالات</option><option>تم القبول</option><option>فشل</option></select><button type="button" disabled class="wa-btn wa-btn-muted"><i class="fa-solid fa-rotate"></i> تحديث السجل</button></div>
          <div class="wa-empty"><span><i class="fa-regular fa-folder-open"></i></span><strong>لا توجد عمليات إرسال حتى الآن</strong><small>سيظهر هنا اسم المستلم ووقت المحاولة وحالة الرسالة بعد ربط الخدمة.</small></div>
        </section>
      </section>`;
  }

  document.addEventListener("click", event => {
    const card = event.target.closest('.menu-card[data-page="whatsapp"]');
    if (!card) return;
    document.querySelectorAll(".menu-card").forEach(item => item.classList.remove("active"));
    card.classList.add("active");
    openCenter();
  });
  window.openWhatsAppCenter = openCenter;
})();