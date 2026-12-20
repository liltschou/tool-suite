(() => {
  const locale = document.documentElement.lang;
  const t = (en, german, french, spanish) => ({en,de:german,fr:french,es:spanish}[locale] || en);
  const key = "pixelpress-privacy-v1";
  const config = window.PIXELPRESS_CONFIG || {};
  const path = config.analyticsScriptPath || "";
  const enabled = /^\/(?!\/)[a-zA-Z0-9_/-]+\/script\.js$/.test(path);
  const dialog = document.getElementById("privacyDialog");
  const banner = document.getElementById("consentBanner");
  let choice = null, loaded = false;
  if (enabled) {
    try { const saved = JSON.parse(localStorage.getItem(key)); if (saved && Date.now() - saved.time < 180*864e5 && ["yes","no"].includes(saved.choice)) choice = saved.choice; } catch {}
  }
  function loadAnalytics() {
    if (!enabled || choice !== "yes" || loaded) return;
    loaded = true;
    window.va = window.va || function(){ (window.vaq = window.vaq || []).push(arguments); };
    const script = document.createElement("script"); script.src = path; script.defer = true; document.head.append(script);
  }
  function refresh() {
    document.getElementById("privacyDescription").textContent = enabled
      ? t("Optional visit statistics are off until you agree. No advertising cookies or file contents are sent. Current choice: ", "Optionale Besuchsstatistiken sind bis zur Einwilligung ausgeschaltet. Keine Werbe-Cookies oder Dateiinhalte werden übermittelt. Aktuelle Auswahl: ","Les statistiques facultatives sont désactivées tant que vous n’acceptez pas. Aucun cookie publicitaire ni contenu de fichier. Choix actuel : ","Las estadísticas opcionales están desactivadas hasta que aceptes. No se envían cookies publicitarias ni archivos. Elección actual: ") + (choice === "yes" ? t("allowed","erlaubt","accepté","permitido") : choice === "no" ? t("rejected","abgelehnt","refusé","rechazado") : t("not decided","nicht entschieden","non décidé","sin decidir"))
      : t("Analytics is currently disabled. No optional tracking is loaded, and no consent storage is needed.", "Analytics ist derzeit deaktiviert. Es wird kein optionales Tracking geladen und keine Einwilligung gespeichert.","Les statistiques sont désactivées. Aucun suivi facultatif ni stockage du consentement.","Las estadísticas están desactivadas. No se carga seguimiento opcional ni se guarda consentimiento.");
    document.getElementById("allowAnalytics").hidden = !enabled;
    document.getElementById("rejectAnalytics").hidden = !enabled;
    banner.hidden = !enabled || choice !== null;
  }
  function decide(value) {
    if (!enabled) return;
    const wasLoaded = loaded;
    choice = value;
    try { localStorage.setItem(key, JSON.stringify({choice:value,time:Date.now()})); } catch {}
    refresh();
    if (dialog.open) dialog.close();
    if (value === "yes") loadAnalytics();
    // A full reload unloads the analytics library immediately after withdrawal.
    else if (wasLoaded) location.reload();
  }
  document.querySelectorAll("[data-privacy-settings]").forEach(b=>b.onclick=()=>{refresh();dialog.showModal()});
  document.getElementById("closePrivacy").onclick=()=>dialog.close();
  for (const id of ["rejectAnalytics","bannerReject"]) document.getElementById(id).onclick=()=>decide("no");
  for (const id of ["allowAnalytics","bannerAccept"]) document.getElementById(id).onclick=()=>decide("yes");
  refresh(); loadAnalytics();
})();
