'use strict';
// A single public page. Never send room invitations or query parameters.
if (navigator.globalPrivacyControl!==true && navigator.doNotTrack!=='1') {
  window.va=window.va || function(){ (window.vaq=window.vaq||[]).push(arguments) };
  window.va('beforeSend', event=>({...event,url:location.origin+'/'}));
  const script=document.createElement('script');
  script.defer=true;
  script.src='/_vercel/insights/script.js';
  document.head.appendChild(script);
}
