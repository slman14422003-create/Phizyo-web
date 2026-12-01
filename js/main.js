/* Entry module: loads data files, then runs the app boot (legacy classic scripts share the global scope). */
const j=p=>fetch(p).then(r=>{if(!r.ok)throw new Error(p);return r.json()});
(async function boot(){
  const [i18n,icons,css]=await Promise.all([j('data/i18n.json'),j('data/icons.json'),fetch('css/report.css').then(r=>r.text()).catch(()=>'')]);
  I18N=i18n;REPORT_CSS=css;Object.assign(ICONS,icons);prepareIcons();
  await initStore();
  lang=LANGS[db.settings.language]?db.settings.language:'ar';
  applyStatic();histInit();loadProtocols();render();
  if(!db.settings.onboarded)openOnboarding();
  hideSplash();setupSW();
})();
