// Only an explicit functional display preference is stored; no tracking ID.
(() => {
 const key="pixelpress-theme";
 let theme="light";try{theme=localStorage.getItem(key)==="dark"?"dark":"light"}catch{}
 const apply=()=>{document.documentElement.dataset.theme=theme;const button=document.getElementById("themeToggle");if(button){button.setAttribute("aria-pressed",String(theme==="dark"));button.textContent=theme==="dark"?"☀":"☾"}};
 apply();
 document.addEventListener("DOMContentLoaded",()=>{apply();const button=document.getElementById("themeToggle");if(button)button.onclick=()=>{theme=theme==="dark"?"light":"dark";try{localStorage.setItem(key,theme)}catch{}apply()}});
})();
