import {initializeApp} from 'firebase/app';
import {initializeAppCheck,ReCaptchaEnterpriseProvider,getToken} from 'firebase/app-check';
const {siteKey,...config}=QA_PUBLIC_CONFIG;
const button=document.querySelector('#check'),status=document.querySelector('#result');
let service;
if(location.origin==='https://'+config.projectId+'.web.app')button.disabled=false;
button.addEventListener('click',async()=>{
  button.disabled=true;
  status.textContent='Checking this browser…';
  try {
    service??=initializeAppCheck(initializeApp(config),{provider:new ReCaptchaEnterpriseProvider(siteKey),isTokenAutoRefreshEnabled:false});
    const result=await getToken(service,true);
    if(!result.token)throw Error();
    status.dataset.ok='true';
    status.textContent='Browser check passed. No customer account was opened.';
  }catch{
    status.dataset.ok='false';
    status.textContent='This browser could not be verified. Check the connection and try again in a regular browser.';
  }finally{button.disabled=false;}
});
