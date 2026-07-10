<?php
require __DIR__ . '/lib.php';

$flash=''; $flash_type='ok';
$action = $_POST['action'] ?? '';

/* Connexion / déconnexion */
if ($action === 'login') {
    if (auth_check((string)($_POST['password'] ?? ''))) { login(); header('Location: index.php'); exit; }
    $flash = "Mot de passe incorrect."; $flash_type='err';
}
if (($_GET['logout'] ?? '') === '1') { logout(); header('Location: index.php'); exit; }

/* Enregistrement */
if ($action === 'save' && is_logged_in() && csrf_ok()) {
    $payload = json_decode((string)($_POST['payload'] ?? '[]'), true);
    if (!is_array($payload)) $payload = [];

    /* Hero */
    $hero = upload_image($_FILES['hero'] ?? [], IMG_DIR, null, 'hero.jpg') ?: null;

    /* Audios uploadés : af[uid] */
    $audioMap = [];
    if (!empty($_FILES['af']['name']) && is_array($_FILES['af']['name'])) {
        foreach ($_FILES['af']['name'] as $uid=>$nm) {
            if ($nm === '') continue;
            $f = ['name'=>$_FILES['af']['name'][$uid],'type'=>$_FILES['af']['type'][$uid],
                  'tmp_name'=>$_FILES['af']['tmp_name'][$uid],'error'=>$_FILES['af']['error'][$uid],
                  'size'=>$_FILES['af']['size'][$uid]];
            $rel = upload_audio($f, AUDIO_DIR);
            if ($rel) $audioMap[(string)$uid] = $rel;
        }
    }

    /* Photos uploadées : pf[galleryUid][] */
    $photoMap = [];
    if (!empty($_FILES['pf']['name']) && is_array($_FILES['pf']['name'])) {
        foreach ($_FILES['pf']['name'] as $guid=>$arr) {
            if (!is_array($arr)) continue;
            foreach ($arr as $i=>$nm) {
                if ($nm === '') continue;
                $f = ['name'=>$_FILES['pf']['name'][$guid][$i],'type'=>$_FILES['pf']['type'][$guid][$i],
                      'tmp_name'=>$_FILES['pf']['tmp_name'][$guid][$i],'error'=>$_FILES['pf']['error'][$guid][$i],
                      'size'=>$_FILES['pf']['size'][$guid][$i]];
                $rel = upload_image($f, PHOTO_DIR);
                if ($rel) $photoMap[(string)$guid][] = $rel;
            }
        }
    }

    $data = build_from_payload($payload, $audioMap, $photoMap, $hero);
    if (save_data($data)) { $flash = "Contenu enregistré et publié sur le site."; }
    else { $flash = "Erreur à l'enregistrement (droits d'écriture ?)."; $flash_type='err'; }
}

$logged = is_logged_in();
$D = $logged ? load_data() : [];
?>
<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Admin — Jean Darbellay</title>
<link rel="icon" href="../assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Raleway:wght@300;400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="admin.css">
</head>
<body>
<?php if ($flash): ?><div class="flash flash--<?=$flash_type?>" id="flash"><?=h($flash)?></div><?php endif; ?>

<?php if (!$logged): /* =================== CONNEXION =================== */ ?>
<div class="gate">
  <div class="gate__card">
    <div class="gate__brand">JEAN <span>DARBELLAY</span></div>
    <h1>Espace d'administration</h1>
    <p class="muted">Gérez agenda, audios, vidéos et photos de votre site.</p>
    <form method="post" autocomplete="off">
      <input type="hidden" name="action" value="login">
      <label>Mot de passe</label>
      <input class="in" type="password" name="password" required autofocus>
      <button class="btn" type="submit">Se connecter</button>
    </form>
  </div>
</div>

<?php else: /* =================== ÉDITEUR =================== */
  $site = $D['site'] ?? [];
?>
<header class="top">
  <div class="top__brand">JEAN <span>DARBELLAY</span> <em>· admin</em></div>
  <div class="top__actions">
    <a class="lnk" href="../index.html" target="_blank" rel="noopener">Voir le site ↗</a>
    <a class="lnk lnk--out" href="?logout=1">Déconnexion</a>
  </div>
</header>

<main class="wrap">
  <p class="intro">Modifiez le contenu ci-dessous, puis cliquez sur <strong>Enregistrer &amp; publier</strong> en bas de page. Tout est publié immédiatement.<br>
  Astuce : glissez-déposez les morceaux et vidéos pour les réordonner — vous pouvez même les faire glisser d'une catégorie à l'autre.</p>

  <form method="post" enctype="multipart/form-data" id="editor">
    <input type="hidden" name="action" value="save">
    <input type="hidden" name="csrf" value="<?=h(csrf_token())?>">
    <input type="hidden" name="payload" id="payload">

    <!-- ============ ACCUEIL & RÉSEAUX ============ -->
    <section class="card">
      <h2>Accueil &amp; coordonnées</h2>
      <div class="grid2">
        <div class="f"><label>Nom affiché</label><input class="in" data-site="nom" value="<?=h($site['nom']??'Jean Darbellay')?>"></div>
        <div class="f"><label>Email de contact</label><input class="in" type="email" data-site="email" value="<?=h($site['email']??'')?>"></div>
      </div>
      <div class="grid2">
        <div class="f"><label>Téléphone</label><input class="in" data-site="telephone" value="<?=h($site['telephone']??'')?>"></div>
        <div class="f"><label>Citation (bas de page / à propos)</label><input class="in" data-site="citation" value="<?=h($site['citation']??'')?>"></div>
      </div>
      <div class="grid3">
        <div class="f"><label>Instagram</label><input class="in" data-site="instagram" value="<?=h($site['instagram']??'')?>"></div>
        <div class="f"><label>Facebook</label><input class="in" data-site="facebook" value="<?=h($site['facebook']??'')?>"></div>
        <div class="f"><label>YouTube</label><input class="in" data-site="youtube" value="<?=h($site['youtube']??'')?>"></div>
      </div>
      <input type="hidden" data-site="hero" value="<?=h($site['hero']??'')?>">
      <div class="f">
        <label>Photo d'accueil (hero)</label>
        <div class="hero-row">
          <div class="hero-prev"><img src="../<?=h($site['hero']??'assets/img/hero.jpg')?>" alt="" onerror="this.style.opacity=.15"></div>
          <input class="in in--file" type="file" name="hero" accept="image/*">
        </div>
        <p class="hint">Format paysage conseillé (~1600&nbsp;px de large), JPG.</p>
      </div>
    </section>

    <!-- ============ AGENDA ============ -->
    <section class="card">
      <h2>Agenda</h2>
      <p class="hint">Les dates passées / à venir et le tri se calculent automatiquement.</p>
      <div id="ag-list" class="rows"></div>
      <button type="button" class="add" data-add="agenda">+ Ajouter une date</button>
    </section>

    <!-- ============ AUDIOS ============ -->
    <section class="card">
      <h2>Audios</h2>
      <p class="hint">Créez des catégories, ajoutez des morceaux, importez un MP3 par morceau. Glissez-déposez pour réordonner ou déplacer entre catégories.</p>
      <div id="audio-cats" class="catbox"></div>
      <button type="button" class="add" data-add="audiocat">+ Ajouter une catégorie audio</button>
    </section>

    <!-- ============ VIDÉOS ============ -->
    <section class="card">
      <h2>Vidéos</h2>
      <p class="hint">Collez le lien YouTube de chaque vidéo. Glissez-déposez pour réordonner ou déplacer entre catégories.</p>
      <div id="video-cats" class="catbox"></div>
      <button type="button" class="add" data-add="videocat">+ Ajouter une catégorie vidéo</button>
    </section>

    <!-- ============ PHOTOS ============ -->
    <section class="card">
      <h2>Photos</h2>
      <p class="hint">Chaque galerie correspond à un événement. Ajoutez des photos (sélection multiple possible), supprimez celles que vous ne voulez plus.</p>
      <div id="photo-gals" class="catbox"></div>
      <button type="button" class="add" data-add="gallery">+ Ajouter une galerie</button>
    </section>

    <!-- ============ TEXTES DES PAGES ============ -->
    <?php
      $textes = $D['textes'] ?? [];
      if ($textes):
        $pageNames=['accueil'=>'Accueil','apropos'=>'À propos','agenda'=>'Agenda','audios'=>'Audios','medias'=>'Médias'];
        $groups=[];
        foreach ($textes as $key=>$val){ if (preg_match('/^(.*)-(\d+)$/',(string)$key,$m)) $groups[$m[1]][(int)$m[2]]=[$key,$val]; }
    ?>
    <section class="card">
      <h2>Textes des pages</h2>
      <p class="hint">Retouches fines des titres et paragraphes. <code>&lt;br&gt;</code> = saut de ligne, <code>&lt;strong&gt;…&lt;/strong&gt;</code> = gras.</p>
      <?php foreach ($pageNames as $slug=>$nom): if (empty($groups[$slug])) continue; ksort($groups[$slug]); ?>
      <details class="txtgroup">
        <summary><?=h($nom)?> <span class="txtgroup__count"><?=count($groups[$slug])?></span></summary>
        <?php foreach ($groups[$slug] as $item): [$key,$val]=$item;
          $preview=trim(preg_replace('/\s+/u',' ',strip_tags((string)$val)));
          if (mb_strlen($preview)>60) $preview=mb_substr($preview,0,60).'…'; if($preview==='')$preview='(vide)'; ?>
        <div class="txtf">
          <label><?=h($preview)?></label>
          <textarea class="in in--txt" data-texte="<?=h($key)?>" rows="<?=(strlen((string)$val)>90?3:2)?>"><?=h($val)?></textarea>
        </div>
        <?php endforeach; ?>
      </details>
      <?php endforeach; ?>
    </section>
    <?php endif; ?>

    <div class="savebar">
      <button class="btn btn--save" type="submit">Enregistrer &amp; publier</button>
      <span class="savebar__hint">Publié immédiatement sur le site.</span>
    </div>
  </form>
</main>

<script>window.INIT = <?= json_encode($D, JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_HEX_TAG|JSON_HEX_AMP) ?>;</script>
<script src="https://cdn.jsdelivr.net/npm/sortablejs@1.15.2/Sortable.min.js"></script>
<script src="admin.js"></script>
<?php endif; ?>
</body>
</html>
