(() => {
  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getStatusBadge(status) {
    const map = {
      pending: { label: "Chờ xem", cls: "badge-pending" },
      reviewed: { label: "Đang đánh giá", cls: "badge-reviewed" },
      interview: { label: "Phỏng vấn", cls: "badge-interview" },
      accepted: { label: "Được nhận", cls: "badge-accepted" },
      rejected: { label: "Từ chối", cls: "badge-rejected" },
      ACTIVE: { label: "Đang mở", cls: "badge-active" },
      PAUSED: { label: "Tạm dừng", cls: "badge-paused" },
      DRAFT: { label: "Chờ duyệt", cls: "badge-pending" },
      CLOSED: { label: "Đã đóng", cls: "badge-closed" },
    };
    return map[status] || { label: status || "—", cls: "badge-pending" };
  }

  function formatRelativeTime(isoString) {
    if (!isoString) return "";
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleDateString("vi-VN");
  }

  document.addEventListener("DOMContentLoaded", async () => {
    const user = AuthGuard.requireRoles(["employer"]);
    if (!user) return;

    const btnLogout = document.getElementById("btnLogout");
    const dropdownLogout = document.getElementById("empDropdownLogout");
    const onLogout = () => AuthGuard.confirmLogout("login.html?logout=1");
    btnLogout?.addEventListener("click", onLogout);
    dropdownLogout?.addEventListener("click", onLogout);

    try {
      const data = await api.get("/dashboard/employer");
      const kpi = data.kpi || {};

      const elActiveJobs = document.getElementById("empHomeActiveJobs");
      const elTotalApplicants = document.getElementById("empHomeTotalApplicants");
      const elNewApplicants = document.getElementById("empHomeNewApplicants");

      if (elActiveJobs) elActiveJobs.textContent = (kpi.active_jobs ?? 0).toLocaleString("vi-VN");
      if (elTotalApplicants) elTotalApplicants.textContent = (kpi.total_applicants ?? 0).toLocaleString("vi-VN");
      if (elNewApplicants) elNewApplicants.textContent = (kpi.new_applicants_7d ?? 0).toLocaleString("vi-VN");

      const recentEl = document.getElementById("empHomeRecentApplicants");
      if (recentEl) {
        const recent = data.recent_applicants || [];
        if (recent.length === 0) {
          recentEl.innerHTML = `<div class="dash-empty-state"><p>Chưa có ứng viên nào nộp hồ sơ gần đây.</p></div>`;
        } else {
          recentEl.innerHTML = recent.slice(0, 5).map((item) => {
            const badge = getStatusBadge(item.status);
            return `
              <div class="dash-list-item">
                <div class="dash-list-info">
                  <span class="dash-list-title">${escapeHtml(item.student_name)}</span>
                  <span class="dash-list-sub">${escapeHtml(item.job_title)} · ${formatRelativeTime(item.applied_at)}</span>
                </div>
                <span class="badge ${badge.cls}">${badge.label}</span>
              </div>
            `;
          }).join("");
        }
      }

      const jobsEl = document.getElementById("empHomeJobsList");
      if (jobsEl) {
        const jobs = data.applications_by_job || [];
        if (jobs.length === 0) {
          jobsEl.innerHTML = `<div class="dash-empty-state"><p>Bạn chưa đăng tin tuyển dụng nào.</p></div>`;
        } else {
          jobsEl.innerHTML = jobs.slice(0, 5).map((job) => {
            const badge = getStatusBadge(job.status);
            return `
              <div class="dash-list-item">
                <div class="dash-list-info">
                  <span class="dash-list-title">${escapeHtml(job.title)}</span>
                  <span class="dash-list-sub">${job.total_applications ?? 0} ứng viên</span>
                </div>
                <span class="badge ${badge.cls}">${badge.label}</span>
              </div>
            `;
          }).join("");
        }
      }
    } catch (err) {
      const errSlot = document.getElementById("empHomeErrorSlot");
      if (errSlot) {
        errSlot.innerHTML = `<div class="alert-box error" style="margin-bottom:16px;">${escapeHtml(err.message || "Không thể tải dữ liệu nhà tuyển dụng.")}</div>`;
      }
    }
  });
})();
