export const THEME_STORAGE_KEY = "jobsy-theme";

/**
 * Runs before first paint (inlined in <head>) so a stored dark preference
 * applies without a light flash. Light is the default; dark is opt-in.
 */
export const themeBootScript = `(function(){try{var d=localStorage.getItem("${THEME_STORAGE_KEY}")==="dark";var r=document.documentElement;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light";}catch(e){}})();`;
