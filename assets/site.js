const toggle = document.querySelector('.menu-toggle');
const menu = document.querySelector('#menu');
function setMenu(open) {
  toggle.setAttribute('aria-expanded',String(open));
  menu.classList.toggle('open',open);
}
toggle.addEventListener('click',()=>{
  const opening=!menu.classList.contains('open');
  setMenu(opening);
  if(opening) menu.querySelector('a').focus({preventScroll:true});
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && menu.classList.contains('open')){
    setMenu(false);
    toggle.focus();
  }
});
document.addEventListener('click',e=>{
  if(!toggle.contains(e.target)) setMenu(false);
});
document.addEventListener('focusin',e=>{
  if(!e.target.closest('.mast')) setMenu(false);
});
matchMedia('(min-width:761px)').addEventListener('change',()=>setMenu(false));

const form=document.querySelector('#inquiry');
if(form){
  const topic=form.elements.topic;
  const service=new URLSearchParams(location.search).get('service');
  if([...topic.options].some(o=>o.value===service)) topic.value=service;
  const status=document.querySelector('#status');
  const send=form.querySelector('[type=submit]');
  const draft=document.querySelector('#draft');
  const copy=document.querySelector('#copy');
  const compose=document.querySelector('#compose');
  const address=document.querySelector('.contact-layout .coordinates [href^="mailto:"]').href;
  const online=form.hasAttribute('data-delivery');
  form.hidden=false;
  if(online){
    send.textContent='Send inquiry';
    document.querySelector('#method').textContent='We’ll use your details to respond to this inquiry.';
  }
  form.addEventListener('input',event=>{
    status.textContent='';
    draft.hidden=true;
    if(event.target.willValidate) event.target.setCustomValidity('');
  });

  function prepare(data, message){
    const subject='Anaya CyberTech inquiry — '+data.topic;
    const body=data.message+'\n\n'+data.name+'\n'+data.email;
    compose.href=address+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
    copy.value='Subject: '+subject+'\n\n'+body;
    draft.hidden=false;
    status.textContent=message;
    compose.focus();
  }

  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(send.disabled) return;
    for(const field of form.querySelectorAll('[required]')){
      if(!field.value.trim()){
        field.setCustomValidity('Please complete this field.');
        field.reportValidity();
        return;
      }
    }
    const data=Object.fromEntries(new FormData(form));
    if(!online){
      prepare(data,'Your draft is ready. Open your email app to send it, or copy the text below.');
      return;
    }
    send.disabled=true;
    const controls=[...form.querySelectorAll('input, select, textarea')];
    controls.forEach(el=>el.disabled=true);
    status.textContent='Sending your inquiry…';
    draft.hidden=true;
    try{
      const response=await fetch('/api/inquiry',{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),
        signal:AbortSignal.timeout(24000)
      });
      if(!response.ok || !(await response.json()).accepted) throw new Error('Not accepted');
      form.reset();
      status.textContent='Thank you. Your inquiry has been sent to Anaya CyberTech.';
    }catch{
      prepare(data,'We couldn’t confirm delivery. You can send this draft from your email app instead.');
    }finally{
      controls.forEach(el=>el.disabled=false);
      send.disabled=false;
    }
  });
  document.querySelector('#copy-button').addEventListener('click',async ()=>{
    try{
      await navigator.clipboard.writeText(copy.value);
      status.textContent='Draft copied. Paste it into an email to '+address.slice(7)+'.';
    }catch{
      copy.select();
      status.textContent='Draft selected. Use your device’s Copy command.';
    }
  });
}
