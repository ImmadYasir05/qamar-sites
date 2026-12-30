// Plays the short entrance once per browser, never with reduced motion.
globalThis.ENV={static:true,live:true,base:'/photography-by-eiman-v2'};
try{if(!localStorage.getItem('eiman-seen')&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&!/book/.test(location.href)){localStorage.setItem('eiman-seen','1');document.documentElement.classList.add('play-intro')}}catch{}
