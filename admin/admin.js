/* ============================================================================
   Admin Jean Darbellay — éditeur dynamique
   Rendu depuis window.INIT, réordonnancement (SortableJS) et sérialisation
   du contenu dans le champ caché #payload à l'enregistrement.
   ============================================================================ */
(function(){
  "use strict";
  const D = window.INIT || {};
  const $  = (s,c=document)=>c.querySelector(s);
  const $$ = (s,c=document)=>[...c.querySelectorAll(s)];
  let seq = 0;
  const uid = ()=> "u"+(Date.now().toString(36))+(seq++).toString(36);
  const esc = s => String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  function el(html){ const t=document.createElement("template"); t.innerHTML=html.trim(); return t.content.firstElementChild; }
  function ytID(url){ const m=String(url||"").match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([A-Za-z0-9_-]{11})/); return m?m[1]:""; }
  function ythumb(url){ const id=ytID(url); return id?`https://img.youtube.com/vi/${id}/mqdefault.jpg`:""; }

  /* ---------------------------------------------------------- AGENDA ------- */
  function agRow(e={}){
    const r = el(`<div class="row row--ag" data-row="ag">
      <input class="in in--date" type="date" data-f="date" value="${esc(e.date||"")}">
      <input class="in grow" data-f="titre" placeholder="Titre de l'événement" value="${esc(e.titre||"")}">
      <input class="in grow" data-f="lieu" placeholder="Lieu" value="${esc(e.lieu||"")}">
      <input class="in" style="max-width:150px" data-f="heure" placeholder="Heure (ex. dès 18h)" value="${esc(e.heure||"")}">
      <input class="in" style="max-width:120px" data-f="note" placeholder="Badge (ex. Privé)" value="${esc(e.note||"")}">
      <input type="hidden" data-f="id" value="${esc(e.id||"")}">
      <button class="del" type="button" title="Supprimer">✕</button>
    </div>`);
    return r;
  }

  /* ---------------------------------------------------------- AUDIO -------- */
  function trackRow(t={}){
    const u = uid();
    const has = !!t.file;
    const r = el(`<div class="row row--track" data-row="track" data-uid="${u}">
      <span class="handle" title="Déplacer">⠿</span>
      <input class="in grow" data-f="titre" placeholder="Titre du morceau" value="${esc(t.titre||"")}">
      <input class="in grow" data-f="artiste" placeholder="Compositeur / interprète" value="${esc(t.artiste||"")}">
      <input class="in dur" data-f="duree" placeholder="Durée" value="${esc(t.duree||"")}">
      <input type="hidden" data-f="id" value="${esc(t.id||"")}">
      <input type="hidden" data-f="file" value="${esc(t.file||"")}">
      <button class="del" type="button" title="Supprimer">✕</button>
      <div class="trackfile">
        <input class="in in--file" type="file" name="af[${u}]" accept="audio/*">
        <span class="hasfile">${has?"♪ MP3 en place — choisir un fichier pour le remplacer":"Aucun MP3 — importez un fichier"}</span>
      </div>
    </div>`);
    return r;
  }
  function audioCat(c={}){
    const cat = el(`<div class="cat" data-cat="audio">
      <div class="cat__top">
        <span class="handle" title="Déplacer la catégorie">⠿</span>
        <input class="cat__title-in" data-f="titre" placeholder="Nom de la catégorie" value="${esc(c.titre||"")}">
        <input type="hidden" data-f="id" value="${esc(c.id||"")}">
        <button class="del" type="button" title="Supprimer la catégorie">✕</button>
      </div>
      <div class="items" data-items="tracks"></div>
      <button class="add" type="button" data-add-track>+ Ajouter un morceau</button>
    </div>`);
    const items = $(".items",cat);
    (c.tracks||[]).forEach(t=> items.appendChild(trackRow(t)));
    makeSortable(items,"tracks");
    return cat;
  }

  /* ---------------------------------------------------------- VIDÉO -------- */
  function vidRow(v={}){
    const r = el(`<div class="row row--vid" data-row="vid">
      <span class="handle" title="Déplacer">⠿</span>
      <img class="ythumb" src="${esc(ythumb(v.youtube))}" alt="" onerror="this.style.opacity=.15">
      <input class="in grow" data-f="titre" placeholder="Titre de la vidéo" value="${esc(v.titre||"")}">
      <input class="in grow" data-f="youtube" placeholder="Lien YouTube (https://…)" value="${esc(v.youtube||"")}">
      <input type="hidden" data-f="id" value="${esc(v.id||"")}">
      <button class="del" type="button" title="Supprimer">✕</button>
    </div>`);
    const img = $(".ythumb",r), inp = $('[data-f="youtube"]',r);
    inp.addEventListener("input",()=>{ const t=ythumb(inp.value); img.src=t; img.style.opacity=t?"1":".15"; });
    return r;
  }
  function videoCat(c={}){
    const cat = el(`<div class="cat" data-cat="video">
      <div class="cat__top">
        <span class="handle" title="Déplacer la catégorie">⠿</span>
        <input class="cat__title-in" data-f="titre" placeholder="Nom de la catégorie" value="${esc(c.titre||"")}">
        <input type="hidden" data-f="id" value="${esc(c.id||"")}">
        <button class="del" type="button" title="Supprimer la catégorie">✕</button>
      </div>
      <div class="items" data-items="items"></div>
      <button class="add" type="button" data-add-video>+ Ajouter une vidéo</button>
    </div>`);
    const items = $(".items",cat);
    (c.items||[]).forEach(v=> items.appendChild(vidRow(v)));
    makeSortable(items,"videos");
    return cat;
  }

  /* ---------------------------------------------------------- PHOTOS ------- */
  function galThumb(src){
    const t = el(`<div class="gthumb" data-src="${esc(src)}">
      <img src="../${esc(src)}" alt="">
      <button type="button" title="Supprimer">✕</button>
    </div>`);
    $("button",t).addEventListener("click",()=> t.remove());
    return t;
  }
  function gallery(g={}){
    const gu = uid();
    const cat = el(`<div class="cat" data-cat="gallery" data-uid="${gu}">
      <div class="cat__top">
        <span class="handle" title="Déplacer la galerie">⠿</span>
        <input class="cat__title-in" data-f="titre" placeholder="Nom (ex. Auberge autrement)" value="${esc(g.titre||"")}">
        <input class="in" type="date" style="max-width:160px" data-f="date" value="${esc(g.date||"")}">
        <input type="hidden" data-f="id" value="${esc(g.id||"")}">
        <button class="del" type="button" title="Supprimer la galerie">✕</button>
      </div>
      <div class="gal__grid" data-images></div>
      <label class="hint" style="display:block;margin-top:.4rem">Ajouter des photos</label>
      <input class="in in--file" type="file" name="pf[${gu}][]" accept="image/*" multiple>
    </div>`);
    const grid = $("[data-images]",cat);
    (g.images||[]).forEach(src=> grid.appendChild(galThumb(src)));
    return cat;
  }

  /* ---------------------------------------------------------- SORTABLE ----- */
  function makeSortable(elm, group){
    if(window.Sortable) Sortable.create(elm,{ group, handle:".handle", animation:150, ghostClass:"sortable-ghost", chosenClass:"sortable-chosen" });
  }
  function makeCatSortable(container, group){
    if(window.Sortable) Sortable.create(container,{ group, handle:".cat__top > .handle", animation:150, ghostClass:"sortable-ghost", chosenClass:"sortable-chosen", draggable:".cat" });
  }

  /* ---------------------------------------------------------- MONTAGE ------ */
  const agList  = $("#ag-list");
  const audioCatsBox = $("#audio-cats");
  const videoCatsBox = $("#video-cats");
  const photoGalsBox = $("#photo-gals");

  (D.agenda||[]).forEach(e=> agList.appendChild(agRow(e)));
  ((D.audios&&D.audios.categories)||[]).forEach(c=> audioCatsBox.appendChild(audioCat(c)));
  ((D.videos&&D.videos.categories)||[]).forEach(c=> videoCatsBox.appendChild(videoCat(c)));
  ((D.photos&&D.photos.galleries)||[]).forEach(g=> photoGalsBox.appendChild(gallery(g)));

  makeCatSortable(audioCatsBox,"audiocats");
  makeCatSortable(videoCatsBox,"videocats");
  makeCatSortable(photoGalsBox,"photogals");

  /* ---------------------------------------------------------- ACTIONS ------ */
  document.addEventListener("click",e=>{
    const add = e.target.closest("[data-add]");
    if(add){
      const t = add.dataset.add;
      if(t==="agenda")   agList.appendChild(agRow());
      if(t==="audiocat"){ const c=audioCat({titre:""}); audioCatsBox.appendChild(c); $(".cat__title-in",c).focus(); }
      if(t==="videocat"){ const c=videoCat({titre:""}); videoCatsBox.appendChild(c); $(".cat__title-in",c).focus(); }
      if(t==="gallery"){  const c=gallery({titre:""}); photoGalsBox.appendChild(c); $(".cat__title-in",c).focus(); }
      return;
    }
    if(e.target.closest("[data-add-track]")){ const items=$(".items",e.target.closest(".cat")); items.appendChild(trackRow()); return; }
    if(e.target.closest("[data-add-video]")){ const items=$(".items",e.target.closest(".cat")); items.appendChild(vidRow()); return; }
    const del = e.target.closest(".del");
    if(del){
      const node = del.closest("[data-row]") || del.closest("[data-cat]");
      if(node){
        if(node.dataset.cat && !confirm("Supprimer cette catégorie et tout son contenu ?")) return;
        node.remove();
      }
    }
  });

  /* ---------------------------------------------------------- SÉRIALISATION  */
  function readFields(scope, direct){
    const o = {};
    const nodes = direct
      ? $$(":scope > .cat__top [data-f]", scope)
      : $$("[data-f]", scope);
    nodes.forEach(inp=>{ o[inp.dataset.f] = inp.value.trim(); });
    return o;
  }
  function serialize(){
    const site = {};
    $$("[data-site]").forEach(inp=> site[inp.dataset.site]=inp.value.trim());

    const agenda = $$("#ag-list .row--ag").map(r=> readFields(r));

    const audios = { categories: $$("#audio-cats > .cat").map(cat=>{
      const base = readFields(cat, true);
      const tracks = $$(".items > .row--track", cat).map(row=>{
        const f = readFields(row);
        f.uid = row.dataset.uid;   // pour marier l'upload MP3 côté serveur
        return f;
      });
      return { id:base.id, titre:base.titre, tracks };
    })};

    const videos = { categories: $$("#video-cats > .cat").map(cat=>{
      const base = readFields(cat, true);
      const items = $$(".items > .row--vid", cat).map(row=> readFields(row));
      return { id:base.id, titre:base.titre, items };
    })};

    const photos = { galleries: $$("#photo-gals > .cat").map(cat=>{
      const base = readFields(cat, true);
      const images = $$("[data-images] .gthumb", cat).map(t=> t.dataset.src);
      return { id:base.id, titre:base.titre, date:base.date, uid:cat.dataset.uid, images };
    })};

    const textes = {};
    $$("[data-texte]").forEach(t=> textes[t.dataset.texte]=t.value);

    if(site.hero!==undefined) site.hero = site.hero; // conservé tel quel (le fichier hero est géré à part)
    return { site, agenda, audios, videos, photos, textes };
  }

  $("#editor").addEventListener("submit",()=>{
    $("#payload").value = JSON.stringify(serialize());
  });

  /* Masque le bandeau de confirmation après quelques secondes */
  const flash = $("#flash");
  if(flash) setTimeout(()=>{ flash.style.transition="opacity .5s"; flash.style.opacity="0"; },4000);
})();
