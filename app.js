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
