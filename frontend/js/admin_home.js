(() => {
  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatDate(isoString) {
    if (!isoString) return "";
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleDateString("vi-VN");
  }

  document.addEventListener("DOMContentLoaded", async () => {
    const user = AuthGuard.requireRoles(["admin"]);
    if (!user) return;

    const btnLogout = document.getElementById("btnLogout");
    btnLogout?.addEventListener("click", () => {
      AuthGuard.confirmLogout("login.html?logout=1");
    });

    try {
      const [dashData, draftJobsData] = await Promise.all([
        api.get("/dashboard/admin"),
        api.get("/admin/jobs?status=DRAFT&page=1&limit=5"),
      ]);

      const users = dashData.user_stats || {};
      const jobs = dashData.job_stats || {};

      const elUsers = document.getElementById("adminHomeTotalUsers");
      const elActiveJobs = document.getElementById("adminHomeActiveJobs");
      const elDraftJobs = document.getElementById("adminHomeDraftJobs");
      const elTotalApps = document.getElementById("adminHomeTotalApps");

      if (elUsers) elUsers.textContent = (users.total_users ?? 0).toLocaleString("vi-VN");
      if (elActiveJobs) elActiveJobs.textContent = (jobs.active_jobs ?? 0).toLocaleString("vi-VN");
      if (elDraftJobs) elDraftJobs.textContent = (draftJobsData.total ?? 0).toLocaleString("vi-VN");
      if (elTotalApps) elTotalApps.textContent = (dashData.total_applications ?? 0).toLocaleString("vi-VN");

      const pendingEl = document.getElementById("adminHomePendingJobs");
      if (pendingEl) {
        const items = draftJobsData.items || [];
        if (items.length === 0) {
          pendingEl.innerHTML = `<div class="dash-empty-state"><p>Không có tin tuyển dụng nào đang chờ duyệt.</p></div>`;
        } else {
          pendingEl.innerHTML = items.map((j) => `
            <div class="dash-list-item">
              <div class="dash-list-info">
                <span class="dash-list-title">${escapeHtml(j.title)}</span>
                <span class="dash-list-sub">${escapeHtml(j.company_name || j.employer_email || "Doanh nghiệp")} · ${escapeHtml(j.location)}</span>
              </div>
              <span class="badge badge-pending">Chờ duyệt</span>
            </div>
          `).join("");
        }
      }

      const activityEl = document.getElementById("adminHomeActivities");
      if (activityEl) {
        const activities = dashData.recent_activities || [];
        if (activities.length === 0) {
          activityEl.innerHTML = `<div class="dash-empty-state"><p>Chưa có hoạt động nào gần đây.</p></div>`;
        } else {
          activityEl.innerHTML = activities.slice(0, 5).map((act) => `
            <div class="dash-list-item">
              <div class="dash-list-info">
                <span class="dash-list-title">${escapeHtml(act.title)}</span>
                <span class="dash-list-sub">${escapeHtml(act.description)} · ${formatDate(act.timestamp)}</span>
              </div>
            </div>
          `).join("");
        }
      }
    } catch (err) {
      const errSlot = document.getElementById("adminHomeErrorSlot");
      if (errSlot) {
        errSlot.innerHTML = `<div class="alert-box error" style="margin-bottom:16px;">${escapeHtml(err.message || "Không thể tải dữ liệu quản trị.")}</div>`;
      }
    }
  });
})();
