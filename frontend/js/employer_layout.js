/**
 * CareerHub - Unified Employer Shell Interactions
 * Shared across:
 * 1. employer_dashboard.html (Tổng quan)
 * 2. job_post.html           (Tin tuyển dụng)
 * 3. employer_applications.html (Ứng viên)
 * 4. employer_profile.html   (Hồ sơ công ty)
 */
(() => {
  function initEmployerShell() {
    // 0. Nút quay lại Trang chủ ở Topbar (phủ toàn bộ các trang Employer)
    const topbarActions = document.querySelector(".emp-topbar-actions");
    if (topbarActions && !topbarActions.querySelector(".emp-back-home-btn")) {
      const backBtn = document.createElement("a");
      backBtn.href = "employer_home.html";
      backBtn.className = "emp-back-home-btn";
      backBtn.title = "Quay lại trang chủ Nhà tuyển dụng";
      backBtn.innerHTML = `
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <line x1="19" y1="12" x2="5" y2="12"></line>
          <polyline points="12 19 5 12 12 5"></polyline>
        </svg>
        <span>Trang chủ</span>
      `;
      topbarActions.prepend(backBtn);
    }

    // 0b. Đảm bảo menu sidebar NTD luôn có mục Trang chủ NTD
    const empNavMenu = document.querySelector(".emp-nav-menu");
    if (empNavMenu && !empNavMenu.querySelector('a[href="employer_home.html"]')) {
      const homeLi = document.createElement("li");
      homeLi.className = "emp-nav-item";
      homeLi.innerHTML = `
        <a href="employer_home.html">
          <span class="emp-nav-num">00</span>
          <svg class="emp-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
            <polyline points="9 22 9 12 15 12 15 22"></polyline>
          </svg>
          <span class="emp-nav-text">Trang chủ</span>
        </a>
      `;
      empNavMenu.prepend(homeLi);
    }

    // 1. Mobile Sidebar Drawer
    const hamburger = document.getElementById("empHamburger");
    const sidebar = document.getElementById("empSidebar");
    const overlay = document.getElementById("empOverlay");

    const openSidebar = () => {
      if (!sidebar) return;
      sidebar.classList.add("open");
      overlay?.classList.add("show");
      document.body.classList.add("emp-drawer-open");
      hamburger?.setAttribute("aria-expanded", "true");
    };

    const closeSidebar = () => {
      if (!sidebar) return;
      sidebar.classList.remove("open");
      overlay?.classList.remove("show");
      document.body.classList.remove("emp-drawer-open");
      hamburger?.setAttribute("aria-expanded", "false");
    };

    hamburger?.addEventListener("click", (e) => {
      e.stopPropagation();
      if (sidebar?.classList.contains("open")) {
        closeSidebar();
      } else {
        openSidebar();
      }
    });

    overlay?.addEventListener("click", closeSidebar);

    sidebar?.querySelectorAll(".emp-nav-item a").forEach((link) => {
      link.addEventListener("click", () => {
        if (window.innerWidth < 992) closeSidebar();
      });
    });

    // 2. Topbar User Profile Dropdown (LP / Lan Phương)
    const userMenu = document.getElementById("empUserMenu");
    const userChip = document.getElementById("userProfileChip");
    const userDropdown = document.getElementById("empUserDropdown");

    const closeNotificationPanel = () => {
      const panel = document.querySelector(".notification-panel");
      const trigger = document.querySelector(".notification-trigger, #empNotifFallbackBtn");
      if (panel && !panel.hidden) {
        panel.hidden = true;
        trigger?.setAttribute("aria-expanded", "false");
      }
      const fallbackPanel = document.getElementById("empNotifFallbackPanel");
      if (fallbackPanel && !fallbackPanel.hidden) {
        fallbackPanel.hidden = true;
        document.getElementById("empNotifFallbackBtn")?.setAttribute("aria-expanded", "false");
      }
    };

    const setDropdownOpen = (isOpen) => {
      if (!userDropdown || !userChip) return;
      userDropdown.hidden = !isOpen;
      userChip.setAttribute("aria-expanded", String(isOpen));
      if (isOpen) {
        closeNotificationPanel();
      }
    };

    userChip?.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = Boolean(userDropdown?.hidden);
      setDropdownOpen(willOpen);
    });

    // Close dropdown when clicking AuthGuard's notification trigger
    document.addEventListener("click", (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      if (target.closest(".notification-trigger")) {
        setDropdownOpen(false);
      }
      if (userMenu && !userMenu.contains(target)) {
        setDropdownOpen(false);
      }
    });

    // 3. Fallback Notification Panel (when user is not authenticated / AuthGuard didn't mount live panel)
    const fallbackBtn = document.getElementById("empNotifFallbackBtn");
    const hasLiveNotif =
      Boolean(document.querySelector(".emp-topbar-actions .notification-trigger")) ||
      (typeof AuthGuard !== "undefined" && typeof AuthGuard.getUser === "function" && Boolean(AuthGuard.getUser()) && typeof api !== "undefined");
    if (fallbackBtn && !hasLiveNotif) {
      const wrap = document.createElement("div");
      wrap.className = "emp-notif-fallback-wrap";
      fallbackBtn.parentNode?.insertBefore(wrap, fallbackBtn);
      wrap.appendChild(fallbackBtn);

      const fallbackPanel = document.createElement("section");
      fallbackPanel.id = "empNotifFallbackPanel";
      fallbackPanel.className = "notification-panel";
      fallbackPanel.setAttribute("role", "dialog");
      fallbackPanel.setAttribute("aria-label", "Thông báo của bạn");
      fallbackPanel.hidden = true;
      fallbackPanel.style.cssText =
        "position:absolute;z-index:1200;top:calc(100% + 10px);right:0;width:min(340px,calc(100vw - 32px));background:#fff;border:1px solid #e8e5f0;border-radius:14px;box-shadow:0 12px 36px rgba(41,38,66,.18);color:#292642;";
      fallbackPanel.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid #eeeaf5;">
          <strong style="font-size:14px;">Thông báo</strong>
          <button type="button" class="emp-notif-fallback-close" aria-label="Đóng" style="width:30px;height:30px;border:0;background:transparent;border-radius:7px;font-size:20px;color:#77738b;cursor:pointer;">×</button>
        </div>
        <div style="padding:18px 16px;font-size:13px;color:#77738b;text-align:center;">
          Chưa có thông báo mới.
        </div>
      `;
      wrap.appendChild(fallbackPanel);

      const setFallbackOpen = (open) => {
        fallbackPanel.hidden = !open;
        fallbackBtn.setAttribute("aria-expanded", String(open));
        if (open) setDropdownOpen(false);
      };

      fallbackBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        setFallbackOpen(fallbackPanel.hidden);
      });
      fallbackPanel.querySelector(".emp-notif-fallback-close")?.addEventListener("click", () => {
        setFallbackOpen(false);
        fallbackBtn.focus();
      });
      document.addEventListener("click", (e) => {
        if (!wrap.contains(e.target)) setFallbackOpen(false);
      });
    }

    // 4. Unified Logout Confirmation Modal
    let logoutModal = document.getElementById("logoutModal");
    if (!logoutModal) {
      logoutModal = document.createElement("div");
      logoutModal.id = "logoutModal";
      logoutModal.className = "emp-modal-backdrop";
      logoutModal.setAttribute("role", "dialog");
      logoutModal.setAttribute("aria-modal", "true");
      logoutModal.setAttribute("aria-labelledby", "logoutModalLabel");
      logoutModal.hidden = true;
      logoutModal.innerHTML = `
        <div class="emp-modal-card">
          <div class="emp-modal-icon" aria-hidden="true">!</div>
          <h2 class="emp-modal-title" id="logoutModalLabel">Xác nhận đăng xuất?</h2>
          <p class="emp-modal-desc">Bạn có chắc chắn muốn kết thúc phiên đăng nhập hiện tại?</p>
          <div class="emp-modal-actions">
            <button type="button" class="emp-modal-btn-confirm" id="confirmLogoutBtn">Đăng xuất ngay</button>
            <button type="button" class="emp-modal-btn-cancel" id="cancelLogoutBtn">Hủy bỏ</button>
          </div>
        </div>
      `;
      document.body.appendChild(logoutModal);
    }

    const openLogoutModal = (e) => {
      e?.preventDefault();
      setDropdownOpen(false);
      closeSidebar();
      if (typeof AuthGuard !== "undefined" && typeof AuthGuard.confirmLogout === "function") {
        AuthGuard.confirmLogout("login.html?logout=1");
        return;
      }
      logoutModal.hidden = false;
      document.getElementById("confirmLogoutBtn")?.focus();
    };

    const closeLogoutModal = () => {
      logoutModal.hidden = true;
    };

    // 5. Đồng bộ tên công ty và người phụ trách thật từ API (phủ toàn bộ 5 trang Employer)
    const applyEmployerBranding = (profile) => {
      if (!profile) return;
      const companyName = (profile.company_name || "Doanh nghiệp").trim();
      const contactName = (profile.contact_name || companyName || "Nhà tuyển dụng").trim();
      const parts = contactName.split(/\s+/).filter(Boolean);
      const initials = parts.length >= 2
        ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
        : contactName.slice(0, 2).toUpperCase();

      const companyEl = document.getElementById("employerCompanyName");
      if (companyEl) companyEl.textContent = companyName;

      document.querySelectorAll("#employerDisplayName, #topbarUserName, .emp-user-name, .emp-dropdown-info strong").forEach((el) => {
        el.textContent = contactName;
      });
      document.querySelectorAll("#topbarAvatarInitials, .emp-avatar-circle, .emp-dropdown-avatar").forEach((el) => {
        el.textContent = initials;
      });
      document.querySelectorAll(".emp-dropdown-info span").forEach((el) => {
        el.textContent = `${companyName} · Tài khoản doanh nghiệp`;
      });

      const greetingHeader = document.getElementById("greetingHeader");
      if (greetingHeader) greetingHeader.textContent = `Chào mừng trở lại, ${contactName}!`;
      const greetingSub = document.querySelector(".dash-greeting-subtitle");
      if (greetingSub) greetingSub.textContent = `Cùng tìm những nhân tố mới cho ${companyName}.`;
    };

    if (typeof AuthGuard !== "undefined" && typeof api !== "undefined") {
      const user = AuthGuard.getUser();
      if (user && user.role === "employer") {
        const cacheKey = `careerhub_emp_shell_${user.id}`;
        try {
          const cached = sessionStorage.getItem(cacheKey);
          if (cached) applyEmployerBranding(JSON.parse(cached));
        } catch (_) {}

        api.get("/employers/me").then((profile) => {
          if (!profile) return;
          applyEmployerBranding(profile);
          try {
            sessionStorage.setItem(cacheKey, JSON.stringify({
              company_name: profile.company_name,
              contact_name: profile.contact_name,
            }));
          } catch (_) {}
        }).catch(() => {});
      }
    }

    document.getElementById("btnLogout")?.addEventListener("click", openLogoutModal);
    document.getElementById("empDropdownLogout")?.addEventListener("click", openLogoutModal);
    document.getElementById("cancelLogoutBtn")?.addEventListener("click", closeLogoutModal);

    document.getElementById("confirmLogoutBtn")?.addEventListener("click", () => {
      if (typeof Auth !== "undefined" && typeof Auth.clear === "function") {
        Auth.clear();
      } else {
        localStorage.removeItem("careerhub_token");
      }
      window.location.href = "login.html";
    });

    logoutModal.addEventListener("click", (e) => {
      if (e.target === logoutModal) closeLogoutModal();
    });

    // Global Escape key handler
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (!logoutModal.hidden) {
        closeLogoutModal();
        return;
      }
      if (userDropdown && !userDropdown.hidden) {
        setDropdownOpen(false);
        userChip?.focus();
        return;
      }
      closeNotificationPanel();
      if (sidebar?.classList.contains("open")) {
        closeSidebar();
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initEmployerShell);
  } else {
    initEmployerShell();
  }
})();
