// Frame 002: the same original renderer in standalone and exhibition modes.
(() => {
  "use strict";
  const stage=document.getElementById("river-view"),frame=createRiver(stage);
  SheerzisteStudio.register({
    open(){frame.open();},
    close(){frame.close();},
    interrupt(){frame.interrupt();},
    setObstructed(value){frame.setObstructed(value);},
    setLanguage(value){frame.setLanguage(value);},
    preview:frame.preview
  });
})();
