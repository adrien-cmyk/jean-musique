<?php
/* ============================================================================
   Admin Jean Darbellay — bibliothèque (auth, données, génération, uploads)
   ============================================================================ */
declare(strict_types=1);
session_start();

const ROOT       = __DIR__ . '/..';
const DATA_DIR   = ROOT . '/data';
const DATA_FILE  = DATA_DIR . '/content.json';
const CONTENT_JS = ROOT . '/assets/js/content.js';
const IMG_DIR    = ROOT . '/assets/img';
const PHOTO_DIR  = ROOT . '/assets/img/photos';
const AUDIO_DIR  = ROOT . '/assets/audio';

/* --------- MOT DE PASSE (lu depuis config.php, non versionné) ------------- */
$__cfg = is_file(__DIR__ . '/config.php') ? (include __DIR__ . '/config.php') : [];
define('EDIT_PASSWORD', (is_array($__cfg) && !empty($__cfg['edit_password']))
    ? (string)$__cfg['edit_password'] : 'jean2026');

/* ------------------------------------------------------------------ AUTH -- */
function auth_check(string $pw): bool { return hash_equals(EDIT_PASSWORD, $pw); }
function is_logged_in(): bool { return !empty($_SESSION['jd_admin']); }
function login(): void  { $_SESSION['jd_admin'] = true; session_regenerate_id(true); }
function logout(): void { $_SESSION = []; session_destroy(); }
function csrf_token(): string {
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(16));
    return $_SESSION['csrf'];
}
function csrf_ok(): bool {
    return isset($_POST['csrf'], $_SESSION['csrf']) && hash_equals($_SESSION['csrf'], (string)$_POST['csrf']);
}
function h($s): string { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }

/* ------------------------------------------------------------------ DATA -- */
function load_data(): array {
    if (!is_file(DATA_FILE)) return default_data();
    $d = json_decode((string)file_get_contents(DATA_FILE), true);
    return is_array($d) ? $d : default_data();
}
function default_data(): array {
    return ['site'=>[], 'agenda'=>[], 'audios'=>['categories'=>[]],
            'videos'=>['categories'=>[]], 'photos'=>['galleries'=>[]], 'textes'=>[]];
}
function save_data(array $data): bool {
    if (!is_dir(DATA_DIR)) mkdir(DATA_DIR, 0775, true);
    $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    $ok1  = file_put_contents(DATA_FILE, $json, LOCK_EX) !== false;
    $ok2  = regenerate_content_js($data);
    return $ok1 && $ok2;
}
function regenerate_content_js(array $data): bool {
    $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    $js = "/* ============================================================================\n"
        . "   CONTENU DU SITE — Jean Darbellay\n"
        . "   ----------------------------------------------------------------------------\n"
        . "   ⚠ Fichier généré automatiquement par l'admin (/admin).\n"
        . "   Ne pas modifier à la main. Généré le " . date('d.m.Y H:i') . "\n"
        . "   ============================================================================ */\n\n"
        . "window.JD = " . $json . ";\n";
    return file_put_contents(CONTENT_JS, $js, LOCK_EX) !== false;
}

/* ---------------------------------------------------------------- UPLOAD -- */
const ALLOWED_IMG = ['image/jpeg'=>'jpg','image/png'=>'png','image/webp'=>'webp','image/gif'=>'gif'];
const ALLOWED_AUD = ['audio/mpeg'=>'mp3','audio/mp3'=>'mp3','audio/mp4'=>'m4a','audio/x-m4a'=>'m4a',
                     'audio/aac'=>'m4a','audio/wav'=>'wav','audio/x-wav'=>'wav','audio/ogg'=>'ogg','video/mp4'=>'m4a'];

function slugify(string $s): string {
    $s = @iconv('UTF-8','ASCII//TRANSLIT//IGNORE',$s) ?: $s;
    $s = strtolower($s);
    $s = preg_replace('/[^a-z0-9]+/','-',$s);
    return trim((string)$s,'-') ?: 'fichier';
}
/* Nom de fichier unique dans $dir pour un slug + extension donnés. */
function unique_name(string $dir, string $slug, string $ext): string {
    $name = $slug . '.' . $ext; $i = 2;
    while (is_file($dir . '/' . $name)) { $name = $slug . '-' . $i . '.' . $ext; $i++; }
    return $name;
}
/* Upload générique. Renvoie chemin relatif (assets/...) ou null. */
function upload_file(array $file, string $dir, array $allowed, ?string $basename, int $maxBytes, ?string $fixedName=null): ?string {
    if (!isset($file['error']) || $file['error'] !== UPLOAD_ERR_OK) return null;
    if ($file['size'] <= 0 || $file['size'] > $maxBytes) return null;
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime  = (string)$finfo->file($file['tmp_name']);
    if (!isset($allowed[$mime])) return null;
    $ext = $allowed[$mime];
    if (!is_dir($dir)) mkdir($dir, 0775, true);
    if ($fixedName) {
        $target = $dir . '/' . basename($fixedName);
    } else {
        $slug   = $basename ? slugify($basename) : slugify(pathinfo((string)$file['name'], PATHINFO_FILENAME));
        $target = $dir . '/' . unique_name($dir, $slug, $ext);
    }
    if (!move_uploaded_file($file['tmp_name'], $target)) return null;
    $rel = ltrim(str_replace(realpath(ROOT) ?: ROOT, '', realpath($target) ?: $target), '/\\');
    return str_replace('\\','/',$rel);
}
function upload_image(array $file, string $dir, ?string $basename=null, ?string $fixedName=null): ?string {
    return upload_file($file, $dir, ALLOWED_IMG, $basename, 10*1024*1024, $fixedName);
}
function upload_audio(array $file, string $dir, ?string $basename=null): ?string {
    return upload_file($file, $dir, ALLOWED_AUD, $basename, 25*1024*1024);
}

/* ------------------------------------------------------- NORMALISATION ----- */
function s(string $v): string { return trim(strip_tags($v)); }
function new_id(string $p): string { return $p . substr(bin2hex(random_bytes(4)),0,6); }

/* Nettoie un fragment HTML éditable (textes des pages). */
function sanitize_fragment(string $html): string {
    $html = preg_replace('#<(script|style|iframe|object|embed)[^>]*>.*?</\1>#is','',$html);
    $html = strip_tags($html,'<br><strong><b><em><i><span><a><u>');
    $html = preg_replace('#\son\w+\s*=\s*("[^"]*"|\'[^\']*\'|[^\s>]+)#i','',$html);
    $html = preg_replace('#(href|src)\s*=\s*("|\')\s*javascript:[^"\']*\2#i','',$html);
    return trim((string)$html);
}

/* Construit une structure de données propre à partir du payload JSON envoyé
   par l'éditeur (admin.js) + fusionne les fichiers uploadés déjà résolus.
   $audioMap : uid => chemin relatif du nouveau mp3.
   $photoMap : galleryUid => [chemins relatifs des nouvelles photos].
   $hero     : chemin relatif si nouveau hero, sinon null. */
function build_from_payload(array $p, array $audioMap, array $photoMap, ?string $hero): array {
    $data = default_data();

    /* Site & réseaux */
    $st = $p['site'] ?? [];
    $data['site'] = [
        'nom'        => s((string)($st['nom'] ?? 'Jean Darbellay')),
        'citation'   => s((string)($st['citation'] ?? '')),
        'email'      => s((string)($st['email'] ?? '')),
        'telephone'  => s((string)($st['telephone'] ?? '')),
        'instagram'  => s((string)($st['instagram'] ?? '')),
        'facebook'   => s((string)($st['facebook'] ?? '')),
        'youtube'    => s((string)($st['youtube'] ?? '')),
    ];

    /* Agenda */
    foreach (($p['agenda'] ?? []) as $e) {
        $titre = s((string)($e['titre'] ?? ''));
        $date  = s((string)($e['date'] ?? ''));
        if ($titre==='' && $date==='') continue;
        $data['agenda'][] = [
            'id'    => !empty($e['id']) ? $e['id'] : new_id('ev'),
            'date'  => preg_match('/^\d{4}-\d{2}-\d{2}$/',$date) ? $date : $date,
            'titre' => $titre,
            'lieu'  => s((string)($e['lieu'] ?? '')),
            'heure' => s((string)($e['heure'] ?? '')),
            'note'  => s((string)($e['note'] ?? '')),
        ];
    }
    usort($data['agenda'], fn($a,$b)=>strcmp((string)$a['date'],(string)$b['date']));

    /* Audios par catégories */
    foreach (($p['audios']['categories'] ?? []) as $c) {
        $cat = ['id'=>!empty($c['id']) ? $c['id'] : new_id('cat'), 'titre'=>s((string)($c['titre'] ?? 'Catégorie')), 'tracks'=>[]];
        foreach (($c['tracks'] ?? []) as $t) {
            $titre = s((string)($t['titre'] ?? ''));
            $uid   = (string)($t['uid'] ?? '');
            $file  = s((string)($t['file'] ?? ''));
            if (isset($audioMap[$uid])) $file = $audioMap[$uid];   // nouveau mp3
            if ($titre==='' && $file==='') continue;
            $cat['tracks'][] = [
                'id'      => !empty($t['id']) ? $t['id'] : new_id('a'),
                'titre'   => $titre,
                'artiste' => s((string)($t['artiste'] ?? '')),
                'file'    => $file,
                'duree'   => s((string)($t['duree'] ?? '')),
            ];
        }
        $data['audios']['categories'][] = $cat;
    }

    /* Vidéos par catégories */
    foreach (($p['videos']['categories'] ?? []) as $c) {
        $cat = ['id'=>!empty($c['id']) ? $c['id'] : new_id('vcat'), 'titre'=>s((string)($c['titre'] ?? 'Catégorie')), 'items'=>[]];
        foreach (($c['items'] ?? []) as $v) {
            $titre = s((string)($v['titre'] ?? ''));
            $yt    = s((string)($v['youtube'] ?? ''));
            if ($titre==='' && $yt==='') continue;
            $cat['items'][] = ['id'=>!empty($v['id']) ? $v['id'] : new_id('v'), 'titre'=>$titre, 'youtube'=>$yt];
        }
        $data['videos']['categories'][] = $cat;
    }

    /* Photos par galeries (images existantes conservées + nouvelles ajoutées) */
    foreach (($p['photos']['galleries'] ?? []) as $g) {
        $guid = (string)($g['uid'] ?? '');
        $imgs = [];
        foreach (($g['images'] ?? []) as $src) { $src=s((string)$src); if ($src!=='') $imgs[]=$src; }
        if (isset($photoMap[$guid])) $imgs = array_merge($imgs, $photoMap[$guid]);
        $data['photos']['galleries'][] = [
            'id'     => !empty($g['id']) ? $g['id'] : new_id('g'),
            'titre'  => s((string)($g['titre'] ?? 'Galerie')),
            'date'   => s((string)($g['date'] ?? '')),
            'images' => $imgs,
        ];
    }

    /* Textes des pages (fragments HTML nettoyés) */
    $textes = [];
    foreach (($p['textes'] ?? []) as $k=>$v) {
        $k = preg_replace('/[^a-zA-Z0-9_.\-]/','',(string)$k);
        if ($k==='') continue;
        $textes[$k] = sanitize_fragment((string)$v);
    }
    $data['textes'] = $textes;

    /* Hero (photo d'accueil) — stockée à part dans site */
    if ($hero) $data['site']['hero'] = $hero;
    elseif (!empty($p['site']['hero'])) $data['site']['hero'] = s((string)$p['site']['hero']);

    return $data;
}
