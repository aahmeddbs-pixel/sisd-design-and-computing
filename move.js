/* Moving to the new address (31 Dec 2026). Loaded first on every page of the old address.
   MODE "off"  = nobody is moved.
   MODE "test" = only a browser that opened a page with ?move=1 is moved (?move=0 stops it again).
   MODE "on"   = everybody is moved, each time they open an old link.
   To go back to the old site: set MODE to "off" and publish. Nothing is ever deleted from this address. */
window.SDC_MOVE = { MODE: "test", NEW: "https://design-computing-test.vercel.app" };
(function(){
  "use strict";
  var C = window.SDC_MOVE; if (location.hostname !== "aahmeddbs-pixel.github.io" && !window.__moveTest) return;
  var L = null, S = null; try { L = localStorage; S = sessionStorage; } catch(e){ return; }
  try {
    var q = (/[?&]move=([01])/.exec(location.search) || [])[1];
    if (q === "1") L.setItem("sdc_move_try", "1"); if (q === "0") L.removeItem("sdc_move_try");
    var on = C.MODE === "on" || (C.MODE === "test" && L.getItem("sdc_move_try") === "1");
    if (!on){ L.removeItem("sdc_moved_ok"); return; }      // the old site is in use here: carry everything across again next time
    if (/\/(moving|voice-studio)\.html$/.test(location.pathname) || S.getItem("sdc_move_skip") === "1") return;
    S.setItem("sdc_move_to", location.pathname + location.search.replace(/([?&])move=[01]&?/, "$1").replace(/[?&]$/, "") + location.hash);
    document.documentElement.style.display = "none";
    location.replace("/sisd-design-and-computing/moving.html");
  } catch(e){}
})();
