(() => {
    "use strict";

    async function copyText(text) {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
            return;
        }

        const temporaryField = document.createElement("textarea");
        temporaryField.value = text;
        temporaryField.setAttribute("readonly", "");
        temporaryField.style.position = "fixed";
        temporaryField.style.opacity = "0";
        temporaryField.style.pointerEvents = "none";

        document.body.appendChild(temporaryField);
        temporaryField.select();

        const copied = document.execCommand("copy");
        temporaryField.remove();

        if (!copied) {
            throw new Error("Penyalinan tidak berhasil.");
        }
    }


    const monitoringEndpoint =
        "https://nr-developer-monitoring.ainul6093.workers.dev/visit";

    async function recordPageVisit() {
        let deviceDetails = {};

        if (navigator.userAgentData) {
            try {
                deviceDetails = await navigator.userAgentData.getHighEntropyValues([
                    "model",
                    "platform",
                    "platformVersion"
                ]);
            } catch (error) {
                // Gunakan deteksi dasar jika Client Hints tidak tersedia.
            }
        }

        fetch(monitoringEndpoint, {
            method: "POST",
            mode: "cors",
            cache: "no-store",
            credentials: "omit",
            keepalive: true,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(deviceDetails)
        }).catch(() => {
            // Catatan Online tetap dapat digunakan jika monitoring sedang tidak tersedia.
        });
    }

    recordPageVisit();

    function updateHolidayStatus() {
        const status = document.getElementById("holiday-status");

        if (!status) {
            return;
        }

        const holidayDate = status.dataset.holidayDate;
        const dateParts = holidayDate.split("-").map(Number);
        const [year, month, day] = dateParts;
        const holidayUtc = Date.UTC(year, month - 1, day);
        const parsedHoliday = new Date(holidayUtc);

        if (
            dateParts.length !== 3 ||
            !year ||
            !month ||
            !day ||
            parsedHoliday.getUTCFullYear() !== year ||
            parsedHoliday.getUTCMonth() !== month - 1 ||
            parsedHoliday.getUTCDate() !== day
        ) {
            status.textContent = "Tanggal libur tidak valid";
            return;
        }

        const now = new Date();
        const todayUtc = Date.UTC(
            now.getFullYear(),
            now.getMonth(),
            now.getDate()
        );

        const daysUntilHoliday = Math.round(
            (holidayUtc - todayUtc) / 86400000
        );

        if (daysUntilHoliday > 1) {
            status.textContent =
                `Akan libur ${daysUntilHoliday} hari lagi`;
        } else if (daysUntilHoliday === 1) {
            status.textContent = "Akan libur besok";
        } else if (daysUntilHoliday === 0) {
            status.textContent = "Libur hari ini";
        } else if (daysUntilHoliday === -1) {
            status.textContent = "Libur kemarin";
        } else {
            status.textContent =
                `Libur ${Math.abs(daysUntilHoliday)} hari yang lalu`;
        }

        const dateLabel = document.getElementById("holiday-date-label");
        const monthNames = [
            "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
            "Jul", "Agu", "Sep", "Okt", "Nov", "Des"
        ];

        if (dateLabel) {
            dateLabel.textContent = `(${day} ${monthNames[month - 1]} ${year})`;
        }
    }

    updateHolidayStatus();

    const menuToggle = document.getElementById("menu-toggle");
    const sidebarOverlay = document.getElementById("sidebar-overlay");
    const sidebar = document.getElementById("app-sidebar");
    const sidebarClose = document.getElementById("sidebar-close");
    const dataSpecificationButton = document.getElementById(
        "data-specification-button"
    );
    const featureModal = document.getElementById("feature-modal");
    const featureModalClose = document.getElementById("feature-modal-close");
    let sidebarCloseTimer;

    function openSidebar() {
        if (!menuToggle || !sidebarOverlay || !sidebar) {
            return;
        }

        window.clearTimeout(sidebarCloseTimer);
        sidebarOverlay.hidden = false;
        window.requestAnimationFrame(() => {
            sidebarOverlay.classList.add("is-open");
        });
        sidebar.setAttribute("aria-hidden", "false");
        menuToggle.setAttribute("aria-expanded", "true");
        menuToggle.setAttribute("aria-label", "Tutup menu");

        if (sidebarClose) {
            sidebarClose.focus();
        }
    }

    function closeSidebar() {
        if (!sidebarOverlay || sidebarOverlay.hidden || !sidebar || !menuToggle) {
            return;
        }

        sidebarOverlay.classList.remove("is-open");
        sidebar.setAttribute("aria-hidden", "true");
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Buka menu");
        window.clearTimeout(sidebarCloseTimer);
        sidebarCloseTimer = window.setTimeout(() => {
            sidebarOverlay.hidden = true;
        }, 260);
        menuToggle.focus();
    }

    function openFeatureModal() {
        if (!featureModal) {
            return;
        }

        featureModal.hidden = false;

        if (featureModalClose) {
            featureModalClose.focus();
        }
    }

    function closeFeatureModal() {
        if (!featureModal || featureModal.hidden) {
            return;
        }

        featureModal.hidden = true;

        if (menuToggle) {
            menuToggle.focus();
        }
    }

    if (menuToggle) {
        menuToggle.addEventListener("click", () => {
            if (sidebarOverlay && !sidebarOverlay.hidden) {
                closeSidebar();
            } else {
                openSidebar();
            }
        });
    }

    if (sidebarClose) {
        sidebarClose.addEventListener("click", closeSidebar);
    }

    if (sidebarOverlay) {
        sidebarOverlay.addEventListener("click", (event) => {
            if (event.target === sidebarOverlay) {
                closeSidebar();
            }
        });
    }

    if (dataSpecificationButton) {
        dataSpecificationButton.addEventListener("click", () => {
            closeSidebar();
            openFeatureModal();
        });
    }

    if (featureModal) {
        featureModal.addEventListener("click", (event) => {
            if (event.target === featureModal) {
                closeFeatureModal();
            }
        });
    }

    if (featureModalClose) {
        featureModalClose.addEventListener("click", closeFeatureModal);
    }

    document.addEventListener("keydown", (event) => {
        if (event.key !== "Escape") {
            return;
        }

        if (featureModal && !featureModal.hidden) {
            closeFeatureModal();
        } else {
            closeSidebar();
        }
    });

    let touchStart = null;

    document.addEventListener("touchstart", (event) => {
        if (event.touches.length !== 1) {
            touchStart = null;
            return;
        }

        const touch = event.touches[0];
        touchStart = {
            x: touch.clientX,
            y: touch.clientY
        };
    }, { passive: true });

    document.addEventListener("touchend", (event) => {
        if (!touchStart || !event.changedTouches.length) {
            touchStart = null;
            return;
        }

        const touch = event.changedTouches[0];
        const deltaX = touch.clientX - touchStart.x;
        const deltaY = touch.clientY - touchStart.y;
        const startedAtX = touchStart.x;
        touchStart = null;

        if (Math.abs(deltaX) < 65 || Math.abs(deltaY) > 80) {
            return;
        }

        if (featureModal && !featureModal.hidden) {
            return;
        }

        if (sidebarOverlay && !sidebarOverlay.hidden) {
            if (deltaX < -65) {
                closeSidebar();
            }
            return;
        }

        if (deltaX > 65 && startedAtX <= 48) {
            openSidebar();
        }
    }, { passive: true });

    document.querySelectorAll("[data-copy-target]").forEach((button) => {
        const defaultLabel = button.textContent.trim();
        let resetTimer;

        button.addEventListener("click", async () => {
            const target = document.getElementById(button.dataset.copyTarget);

            if (!target) {
                return;
            }

            clearTimeout(resetTimer);

            try {
                await copyText(target.textContent.trim());
                button.textContent = "Tersalin";
                button.setAttribute("aria-label", "Berhasil disalin");
            } catch (error) {
                button.textContent = "Gagal";
                button.setAttribute("aria-label", "Gagal menyalin");
            }

            resetTimer = window.setTimeout(() => {
                button.textContent = defaultLabel;
                button.removeAttribute("aria-label");
            }, 1400);
        });
    });
})();
