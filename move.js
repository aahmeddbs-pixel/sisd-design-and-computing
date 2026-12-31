/* Moving to the new address (31 Dec 2026). Loaded first on every page of the old address.
   MODE "off"  = nobody is moved.
   MODE "test" = only a browser that opened a page with ?move=1 is moved (?move=0 stops it again).
   MODE "on"   = everybody is moved, each time they open an old link (?move=0 keeps one tab on the old site, for checking).
   To go back to the old site: set MODE to "off" and publish. Nothing is ever deleted from this address. */
window.SDC_MOVE = { MODE: "on", NEW: "https://design-and-computing.vercel.app" };
(function(){
  "use strict";
  var C = window.SDC_MOVE; if (["aahmeddbs-pixel.github.io", "sisd-" + "design-and-computing.vercel.app", "design-computing-test.vercel.app"].indexOf(location.hostname) < 0) return;
  var L = null, S = null; try { L = localStorage; S = sessionStorage; } catch(e){ return; }
  try {
    var q = (/[?&]move=([01])/.exec(location.search) || [])[1];
    if (q === "1") L.setItem("sdc_move_try", "1"); if (q === "0"){ L.removeItem("sdc_move_try"); S.setItem("sdc_move_skip", "1"); }
    var on = C.MODE === "on" || (C.MODE === "test" && L.getItem("sdc_move_try") === "1");
    if (!on){ L.removeItem("sdc_moved_ok"); return; }      // the old site is in use here: carry everything across again next time
    if (/\/(moving|voice-studio)\.html$/.test(location.pathname) || S.getItem("sdc_move_skip") === "1") return;
    S.setItem("sdc_move_to", location.pathname + location.search.replace(/([?&])move=[01]&?/, "$1").replace(/[?&]$/, "") + location.hash);
    document.documentElement.style.display = "none";
    location.replace("/sisd-design-and-computing/moving.html");
    document.write('<plaintext style="display:none">');   // nothing else on the old page may run now (its own "please sign in" step would overtake this)
  } catch(e){}
})();
