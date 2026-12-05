document.addEventListener("submit", (e) => e.preventDefault());
const getJSON = (p) => fetch(p).then((r) => {
  if (!r.ok) throw new Error(p);
  return r.json();
});

async function boot() {
  const iconsP = getJSON("data/icons.json").catch(() => ({}));
  await initStore();
  lang = LANGS[db.settings.language] ? db.settings.language : "ar";
  try {
    await loadLang(lang);
  } catch {
    if (lang !== "ar") {
      lang = "ar";
      try {
        await loadLang("ar");
      } catch {
      }
    }
  }
  Object.assign(ICONS, await iconsP);
  prepareIcons();
  applyStatic();
  histInit();
  loadProtocols();
  render();
  window.lockStart && window.lockStart();
  if (!db.settings.onboarded) openOnboarding();
  if (recovered) toast(t("err.recovered"));
  hideSplash();
  setupOnline();
  setupSW();
  midnightTick();
  if (typeof rmStart === "function") rmStart();
  PhzSafe.ok();
  if (db.settings.onboarded) {
    handleLaunchAction();
    whatsNewOnce();
  }
}

/* Two failed starts in a row show Safe Mode; one shows a retry screen. */
(async function start() {
  if (PhzSafe.guardBoot()) return;
  try {
    await boot();
  } catch (e) {
    PhzSafe.fail(e);
  }
})();
