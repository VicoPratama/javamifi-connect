/** Runs before first paint (see app/layout.tsx), so the stored theme never flashes. */
export const themeScript = `(function(){try{var s=localStorage.getItem("jm-theme"),d=s?s==="dark":matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d)}catch(e){}})()`;
