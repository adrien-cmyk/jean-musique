/* ============================================================================
   JEAN DARBELLAY — comportements + rendu dynamique
   Lit window.JD (généré par l'admin dans content.js).
   ============================================================================ */
(function(){
  "use strict";
  const D  = window.JD || {};
  const S  = D.site || {};
  const $  = (s,c=document)=>c.querySelector(s);
  const $$ = (s,c=document)=>[...c.querySelectorAll(s)];
  const esc = s => String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

  const MONTHS = ["janv.","févr.","mars","avr.","mai","juin","juil.","août","sept.","oct.","nov.","déc."];
  const parseISO = iso => { const [y,m,d]=String(iso||"").split("-").map(Number); return (y&&m)?new Date(y,m-1,d||1):null; };
  const frLong = iso => { const dt=parseISO(iso); if(!dt) return ""; return new Intl.DateTimeFormat("fr-CH",{day:"2-digit",month:"long",year:"numeric"}).format(dt); };

  /* ---------- Icônes ---------- */
  const ICONS = {
    instagram:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>',
    facebook:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14 9h3V6h-3c-2.2 0-4 1.8-4 4v2H7v3h3v7h3v-7h3l1-3h-4v-2c0-.6.4-1 1-1z"/></svg>',
    youtube:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M23 12s0-3.4-.4-5c-.2-.9-.9-1.6-1.8-1.8C19 4.7 12 4.7 12 4.7s-7 0-8.8.5C2.3 5.4 1.6 6.1 1.4 7 1 8.6 1 12 1 12s0 3.4.4 5c.2.9.9 1.6 1.8 1.8 1.8.5 8.8.5 8.8.5s7 0 8.8-.5c.9-.2 1.6-.9 1.8-1.8.4-1.6.4-5 .4-5zM9.7 15.3V8.7l5.8 3.3-5.8 3.3z"/></svg>',
    mail:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
    play:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
    pause:'<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>'
  };

  /* ---------- Header scroll ---------- */
  const header = $(".site-header");
  if(header){
    const onScroll = ()=> header.classList.toggle("scrolled", window.scrollY > 24);
    onScroll(); window.addEventListener("scroll",onScroll,{passive:true});
  }

  /* ---------- Nav mobile + lien actif ---------- */
  const burger = $(".burger"), nav = $(".nav");
  if(burger && nav){
    const toggle = open=>{
      nav.classList.toggle("open",open);
      burger.setAttribute("aria-expanded",String(open));
      document.body.classList.toggle("nav-locked",open);
    };
    burger.addEventListener("click",()=>toggle(!nav.classList.contains("open")));
    $$("a",nav).forEach(a=>a.addEventListener("click",()=>toggle(false)));
    window.addEventListener("keydown",e=>{ if(e.key==="Escape") toggle(false); });
  }
  const page = document.body.dataset.page;
  if(page) $$(".nav a[data-nav]").forEach(a=>{ if(a.dataset.nav===page) a.classList.add("active"); });

  /* ---------- Reveal ---------- */
  const io = ("IntersectionObserver" in window)
    ? new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add("in"); io.unobserve(e.target);} }),{threshold:.1,rootMargin:"0px 0px -6% 0px"})
    : null;
  $$(".reveal").forEach(el=> io ? io.observe(el) : el.classList.add("in"));

  /* ---------- Coordonnées & réseaux ---------- */
  $$("[data-year]").forEach(e=> e.textContent = new Date().getFullYear());
  if(S.hero) $$("[data-hero]").forEach(img=> img.src=S.hero);
  if(S.email){
    $$("[data-mail]").forEach(a=> a.href="mailto:"+S.email);
    $$("[data-mail-text]").forEach(e=> e.textContent=S.email);
  }
  if(S.telephone){
    $$("[data-tel]").forEach(a=> a.href="tel:"+S.telephone.replace(/\s+/g,""));
    $$("[data-tel-text]").forEach(e=> e.textContent=S.telephone);
  }
  $$("[data-socials]").forEach(box=>{
    const links = [
      S.instagram && ["instagram","Instagram",S.instagram],
      S.facebook  && ["facebook","Facebook",S.facebook],
      S.youtube   && ["youtube","YouTube",S.youtube],
      S.email     && ["mail","Email","mailto:"+S.email]
    ].filter(Boolean);
    box.innerHTML = links.map(([ic,label,href])=>
      `<a href="${esc(href)}" target="_blank" rel="noopener" aria-label="${esc(label)}">${ICONS[ic]}</a>`).join("");
  });

  /* ======================================================= AUDIO ============ */
  const audioEl = new Audio();
  let curBtn=null, curBar=null;
  audioEl.addEventListener("timeupdate",()=>{
    if(curBar && audioEl.duration) curBar.style.width = (audioEl.currentTime/audioEl.duration*100)+"%";
  });
  audioEl.addEventListener("ended",()=> resetPlayer());
  function resetPlayer(){
    if(curBtn){ curBtn.innerHTML=ICONS.play; curBtn.closest(".track")?.classList.remove("is-playing"); }
    if(curBar) curBar.style.width="0%";
    curBtn=null; curBar=null;
  }
  function trackHTML(t){
    const has = !!t.file;
    return `<div class="track${has?"":" track--disabled"}" data-file="${esc(t.file||"")}">
        <button class="track__play" type="button" aria-label="Lire"${has?"":" disabled style='opacity:.35;cursor:default'"}>${ICONS.play}</button>
        <div class="track__meta">
          <p class="track__title">${esc(t.titre)}</p>
          ${t.artiste?`<p class="track__artist">${esc(t.artiste)}</p>`:""}
        </div>
        <span class="track__time">${has?esc(t.duree||""):"à venir"}</span>
        <div class="track__bar"><span></span></div>
      </div>`;
  }
  function wireTracks(scope){
    $$(".track__play",scope).forEach(btn=>{
      if(btn.disabled) return;
      btn.addEventListener("click",()=>{
        const row = btn.closest(".track");
        const file = row.dataset.file;
        if(!file) return;
        const bar = $(".track__bar span",row);
        if(curBtn===btn){ // pause
          if(audioEl.paused){ audioEl.play(); btn.innerHTML=ICONS.pause; }
          else { audioEl.pause(); btn.innerHTML=ICONS.play; }
          return;
        }
        resetPlayer();
        audioEl.src=file; audioEl.play();
        btn.innerHTML=ICONS.pause; row.classList.add("is-playing");
        curBtn=btn; curBar=bar;
      });
    });
  }

  /* Extraits accueil : jusqu'à 4 premiers morceaux ayant un fichier (sinon les premiers) */
  const homeEx = $("#home-excerpts");
  if(homeEx && D.audios){
    const all = (D.audios.categories||[]).flatMap(c=>c.tracks||[]);
    const withFile = all.filter(t=>t.file);
    const list = (withFile.length?withFile:all).slice(0,4);
    homeEx.innerHTML = list.length ? list.map(trackHTML).join("") : `<p class="empty">Les extraits audio arrivent bientôt.</p>`;
    wireTracks(homeEx);
  }

  /* Page audios : catégories complètes */
  const audioCats = $("#audio-cats");
  if(audioCats && D.audios){
    const cats = (D.audios.categories||[]).filter(c=>(c.tracks||[]).length || true);
    audioCats.innerHTML = cats.map(c=>`
      <div class="cat">
        <div class="cat__head"><h2 class="cat__title">${esc(c.titre)}</h2><span class="cat__count">${(c.tracks||[]).length} titre${(c.tracks||[]).length>1?"s":""}</span></div>
        <div class="tracklist">${(c.tracks||[]).length? (c.tracks).map(trackHTML).join("") : `<p class="track--empty">Bientôt disponible.</p>`}</div>
      </div>`).join("");
    wireTracks(audioCats);
  }

  /* ======================================================= VIDÉOS =========== */
  function ytID(url){
    const m = String(url||"").match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([A-Za-z0-9_-]{11})/);
    return m ? m[1] : "";
  }
  function videoHTML(v){
    const id = ytID(v.youtube);
    if(!id) return `<div class="vcard" style="display:grid;place-items:center"><span class="empty">${esc(v.titre)}</span></div>`;
    return `<div class="vcard" data-yt="${id}">
        <img src="https://img.youtube.com/vi/${id}/hqdefault.jpg" alt="${esc(v.titre)}" loading="lazy">
        <div class="vcard__grad"></div>
        <button class="vcard__play" type="button" aria-label="Lire la vidéo">${ICONS.play}</button>
        <div class="vcard__title">${esc(v.titre)}</div>
      </div>`;
  }
  function wireVideos(scope){
    $$(".vcard[data-yt]",scope).forEach(card=>{
      card.addEventListener("click",()=>{
        const id=card.dataset.yt;
        card.classList.add("vcard--embed");
        card.innerHTML=`<iframe src="https://www.youtube.com/embed/${id}?autoplay=1&rel=0" title="Vidéo" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>`;
      });
    });
  }
  const videoCats = $("#video-cats");
  if(videoCats && D.videos){
    videoCats.innerHTML = (D.videos.categories||[]).map(c=>`
      <div class="cat">
        <div class="cat__head"><h3 class="cat__title">${esc(c.titre)}</h3><span class="cat__count">${(c.items||[]).length} vidéo${(c.items||[]).length>1?"s":""}</span></div>
        <div class="vgrid">${(c.items||[]).length? c.items.map(videoHTML).join("") : `<p class="empty">Bientôt disponible.</p>`}</div>
      </div>`).join("");
    wireVideos(videoCats);
  }

  /* ======================================================= PHOTOS =========== */
  let lbList=[], lbIdx=0;
  const lb = $("#lightbox");
  function openLB(list,i){ lbList=list; lbIdx=i; if(!lb) return; $("img",lb).src=lbList[lbIdx]; lb.classList.add("open"); }
  function moveLB(d){ if(!lbList.length) return; lbIdx=(lbIdx+d+lbList.length)%lbList.length; $("img",lb).src=lbList[lbIdx]; }
  if(lb){
    $(".lb__close",lb).addEventListener("click",()=>lb.classList.remove("open"));
    $(".lb__nav--prev",lb).addEventListener("click",()=>moveLB(-1));
    $(".lb__nav--next",lb).addEventListener("click",()=>moveLB(1));
    lb.addEventListener("click",e=>{ if(e.target===lb) lb.classList.remove("open"); });
    window.addEventListener("keydown",e=>{
      if(!lb.classList.contains("open")) return;
      if(e.key==="Escape") lb.classList.remove("open");
      if(e.key==="ArrowLeft") moveLB(-1);
      if(e.key==="ArrowRight") moveLB(1);
    });
  }
  const galBox = $("#photo-galleries");
  if(galBox && D.photos){
    const gals = (D.photos.galleries||[]).filter(g=>(g.images||[]).length);
    galBox.innerHTML = gals.length ? gals.map(g=>`
      <div class="gallery">
        <div class="cat__head"><h3 class="cat__title">${esc(g.titre)}</h3>${g.date?`<span class="cat__count">${esc(frLong(g.date))}</span>`:""}</div>
        <div class="gallery__grid">${g.images.map(src=>`<div class="gphoto"><img src="${esc(src)}" alt="${esc(g.titre)}" loading="lazy"></div>`).join("")}</div>
      </div>`).join("") : `<p class="empty">Les photos arrivent bientôt.</p>`;
    // lightbox par galerie
    $$(".gallery",galBox).forEach(gEl=>{
      const imgs = $$(".gphoto img",gEl).map(im=>im.src);
      $$(".gphoto img",gEl).forEach((im,i)=> im.addEventListener("click",()=>openLB(imgs,i)));
    });
  }

  /* ======================================================= AGENDA =========== */
  function eventHTML(ev, state){
    const dt = parseISO(ev.date);
    const day = dt ? String(dt.getDate()).padStart(2,"0") : "—";
    const mon = dt ? MONTHS[dt.getMonth()] : "";
    const yr  = dt ? dt.getFullYear() : "";
    const cls = ["ev", state==="past"?"is-past":"", state==="next"?"is-next":""].join(" ").trim();
    const sub = [ev.lieu, ev.heure].filter(Boolean).join(" · ");
    const tag = state==="next" ? `<span class="ev__tag ev__tag--next">Prochaine</span>`
              : (ev.note ? `<span class="ev__tag">${esc(ev.note)}</span>` : "");
    return `<div class="${cls}">
        <div class="ev__date"><div class="ev__day">${day}</div><div class="ev__mon">${esc(mon)}</div><div class="ev__yr">${yr}</div></div>
        <div class="ev__body"><h3>${esc(ev.titre)}</h3>${sub?`<p>${esc(sub)}</p>`:""}</div>
        ${tag}
      </div>`;
  }
  function renderAgenda(box, opts){
    const today = new Date(); today.setHours(0,0,0,0);
    let evs = (D.agenda||[]).slice().sort((a,b)=>String(a.date).localeCompare(String(b.date)));
    const firstUpcoming = evs.find(e=>{ const d=parseISO(e.date); return d && d>=today; });
    const nextDate = firstUpcoming ? firstUpcoming.date : null;
    let upcoming = evs.filter(e=>{ const d=parseISO(e.date); return d && d>=today; });
    let past = evs.filter(e=>{ const d=parseISO(e.date); return d && d<today; }).reverse();
    if(opts.upcomingOnly){
      const list = upcoming.slice(0, opts.limit||3);
      box.innerHTML = list.length ? list.map(e=> eventHTML(e, e.date===nextDate?"next":"future")).join("") : `<p class="empty">Aucune date à venir pour le moment.</p>`;
      return;
    }
    const html = upcoming.map(e=> eventHTML(e, e.date===nextDate?"next":"future")).join("")
      + (past.length ? `<p class="eyebrow" style="margin:2rem 0 .6rem">Passés</p>` + past.map(e=>eventHTML(e,"past")).join("") : "");
    box.innerHTML = html || `<p class="empty">Aucune date pour le moment.</p>`;
  }
  const homeAg = $("#home-agenda"); if(homeAg) renderAgenda(homeAg,{upcomingOnly:true,limit:3});
  const fullAg = $("#full-agenda"); if(fullAg) renderAgenda(fullAg,{upcomingOnly:false});

  /* ======================================================= FORMULAIRE ======= */
  function showConfirm(form){
    const msg = form.dataset.confirm || "Merci, votre message a bien été envoyé.";
    const box = document.createElement("div");
    box.className="formdone"; box.setAttribute("role","status");
    box.innerHTML = '<div class="formdone__ico">✓</div><h3 style="font-weight:300">Demande envoyée&nbsp;!</h3><p></p>';
    box.querySelector("p").textContent = msg;
    form.replaceWith(box);
  }
  $$("form[data-mailform]").forEach(form=>{
    const hp=document.createElement("input");
    hp.type="text"; hp.name="website"; hp.tabIndex=-1; hp.autocomplete="off"; hp.setAttribute("aria-hidden","true");
    hp.style.cssText="position:absolute;left:-9999px;width:1px;height:1px;opacity:0";
    form.prepend(hp);
    form.addEventListener("submit",async e=>{
      e.preventDefault();
      const btn=$("[type=submit]",form), old=btn?btn.textContent:"";
      const fd=new FormData(form);
      fd.append("_subject", form.dataset.subject || "Message — site Jean Darbellay");
      if(btn){ btn.disabled=true; btn.textContent="Envoi…"; }
      try{
        const r=await fetch("send.php",{method:"POST",body:fd,headers:{Accept:"application/json"}});
        const data=await r.json().catch(()=>({}));
        if(r.ok && data.ok) showConfirm(form); else throw new Error("fail");
      }catch(err){
        const to=S.email||"jeandarbellay@gmail.com";
        const subject=form.dataset.subject||"Message — site Jean Darbellay";
        const body=[...fd.entries()].filter(([k])=>k!=="_subject"&&k!=="website").map(([k,v])=>`${k}: ${v}`).join("\n");
        window.location.href=`mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        if(btn) btn.textContent="Ouverture du mail…";
      }finally{ if(btn) setTimeout(()=>{btn.disabled=false; btn.textContent=old;},2500); }
    });
  });

  /* ======================================================= TEXTES ÉDITABLES = */
  const EDIT_SEL="h1,h2,h3,h4,p,li,blockquote,figcaption,.eyebrow,.lead,.hero__sub";
  const EDIT_SKIP="#home-excerpts,#audio-cats,#video-cats,#photo-galleries,#home-agenda,#full-agenda,form,header,nav,footer,.socials,.track,.ev,.vcard,.gphoto";
  function collectEditables(){
    let els=$$(EDIT_SEL, document.body).filter(el=>{
      if(el.closest(EDIT_SKIP)) return false;
      if(el.hasAttribute("data-year")||el.hasAttribute("data-mail-text")||el.hasAttribute("data-tel-text")) return false;
      return el.textContent.trim()!=="";
    });
    const set=new Set(els);
    els=els.filter(el=>![...set].some(o=>o!==el && el.contains(o)));
    return els;
  }
  function editKey(i){ return (document.body.dataset.page||"page")+"-"+i; }
  window.JDEdit={ collectEditables, editKey };
  (function apply(){
    const T=D.textes||{}; if(!Object.keys(T).length) return;
    collectEditables().forEach((el,i)=>{ const v=T[editKey(i)]; if(v!=null) el.innerHTML=v; });
  })();
})();
