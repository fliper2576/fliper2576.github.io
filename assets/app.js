/* =========================================================================
   Pasafoto — motor compartido de todas las herramientas
   Todo ocurre en el navegador: ningún archivo sale del dispositivo.
   Script clásico + IIFE. Los motores pesados (HEIC, PSD, ZIP, PDF) se
   cargan solo cuando el usuario los necesita.
   ========================================================================= */
(function () {
  "use strict";

  var V = "20261223a";
  var LIB = "/lib/vendor/";
  var IS_IOS = /iP(hone|ad|od)/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  // Límite de píxeles por lienzo: Safari en iPhone no pasa de ~16,7 Mpx.
  var MAX_PX = IS_IOS ? 16000000 : 120000000;

  window.__BRAND__ = window.__BRAND__ || { name: "Pasafoto", url: "https://pasafoto.com" };
  // Idioma de la página: los textos se escriben como t("español", "english") y,
  // para el resto de idiomas, se buscan por su versión inglesa en I18N.
  var LANG = (document.documentElement.lang || "es").slice(0, 2);
  var EN = LANG === "en";
  var LI = { pt: 0, fr: 1, de: 2, it: 3 }[LANG];
  var I18N = {
    "Loading the TIFF reader (first time only)…": ["Carregando o leitor de TIFF (só na primeira vez)…", "Chargement du lecteur TIFF (la première fois seulement)…", "TIFF-Leser wird geladen (nur beim ersten Mal)…", "Caricamento del lettore TIFF (solo la prima volta)…"],
    "Reading the TIFF file…": ["Lendo o arquivo TIFF…", "Lecture du fichier TIFF…", "TIFF-Datei wird gelesen…", "Lettura del file TIFF…"],
    "This TIFF could not be read. It may use an unusual compression or be damaged.": ["Não foi possível ler este TIFF. Ele pode usar uma compressão incomum ou estar danificado.", "Impossible de lire ce TIFF. Il utilise peut-être une compression inhabituelle ou il est endommagé.", "Dieses TIFF konnte nicht gelesen werden. Es nutzt eventuell eine ungewöhnliche Kompression oder ist beschädigt.", "Impossibile leggere questo TIFF. Potrebbe usare una compressione insolita o essere danneggiato."],
    "Multi-page TIFF: the largest page was converted": ["TIFF com várias páginas: foi convertida a maior", "TIFF multipage : la plus grande page a été convertie", "Mehrseitiges TIFF: Die größte Seite wurde umgewandelt", "TIFF multipagina: è stata convertita la pagina più grande"],
    "Creating the icon sizes…": ["Criando os tamanhos do ícone…", "Création des tailles de l’icône…", "Icon-Größen werden erstellt…", "Creazione delle dimensioni dell’icona…"],
    "Sizes included: ": ["Tamanhos incluídos: ", "Tailles incluses : ", "Enthaltene Größen: ", "Dimensioni incluse: "],
    "Original JPG data kept: no quality loss": ["Dados JPG originais mantidos: sem perda de qualidade", "Données JPG d’origine conservées : aucune perte de qualité", "Originale JPG-Daten beibehalten: kein Qualitätsverlust", "Dati JPG originali mantenuti: nessuna perdita di qualità"],
    "This file is not a valid TTF or OTF font.": ["Este arquivo não é uma fonte TTF ou OTF válida.", "Ce fichier n’est pas une police TTF ou OTF valide.", "Diese Datei ist keine gültige TTF- oder OTF-Schrift.", "Questo file non è un font TTF o OTF valido."],
    "This file is already a web font: there is nothing to convert.": ["Este arquivo já é uma fonte web: não há nada para converter.", "Ce fichier est déjà une police web : il n’y a rien à convertir.", "Diese Datei ist bereits eine Webschrift: Es gibt nichts umzuwandeln.", "Questo file è già un font web: non c’è nulla da convertire."],
    "Compressing the font…": ["Comprimindo a fonte…", "Compression de la police…", "Schrift wird komprimiert…", "Compressione del font…"],
    " mipmap levels": [" níveis de mipmap", " niveaux de mipmap", " Mipmap-Stufen", " livelli di mipmap"],
    "width or height is not a multiple of 4: some games will reject it": ["largura ou altura não é múltiplo de 4: alguns jogos vão recusar", "largeur ou hauteur non multiple de 4 : certains jeux la refuseront", "Breite oder Höhe ist kein Vielfaches von 4: Manche Spiele lehnen das ab", "larghezza o altezza non multipla di 4: alcuni giochi la rifiuteranno"],
    " pages": [" páginas", " pages", " Seiten", " pagine"],
    "Reading the subtitles…": ["Lendo as legendas…", "Lecture des sous-titres…", "Untertitel werden gelesen…", "Lettura dei sottotitoli…"],
    "No subtitles with valid times were found in this file.": ["Não foram encontradas legendas com tempos válidos neste arquivo.", "Aucun sous-titre avec des temps valides n’a été trouvé dans ce fichier.", "In dieser Datei wurden keine Untertitel mit gültigen Zeiten gefunden.", "In questo file non sono stati trovati sottotitoli con tempi validi."],
    " subtitle": [" legenda", " sous-titre", " Untertitel", " sottotitolo"],
    " subtitles": [" legendas", " sous-titres", " Untertitel", " sottotitoli"],
    "position or style settings removed": ["ajustes de posição ou estilo removidos", "réglages de position ou de style supprimés", "Positions- oder Stilangaben entfernt", "impostazioni di posizione o stile rimosse"],
    "Loading the font reader (first time only)…": ["Carregando o leitor de fontes (só na primeira vez)…", "Chargement du lecteur de polices (la première fois seulement)…", "Schriftleser wird geladen (nur beim ersten Mal)…", "Caricamento del lettore di font (solo la prima volta)…"],
    "Unpacking the font…": ["Descompactando a fonte…", "Décompression de la police…", "Schrift wird entpackt…", "Decompressione del font…"],
    "This file is already a TTF or OTF font: there is nothing to convert.": ["Este arquivo já é uma fonte TTF ou OTF: não há nada para converter.", "Ce fichier est déjà une police TTF ou OTF : il n’y a rien à convertir.", "Diese Datei ist bereits eine TTF- oder OTF-Schrift: Es gibt nichts umzuwandeln.", "Questo file è già un font TTF o OTF: non c’è nulla da convertire."],
    "This file is not a valid WOFF or WOFF2 font.": ["Este arquivo não é uma fonte WOFF ou WOFF2 válida.", "Ce fichier n’est pas une police WOFF ou WOFF2 valide.", "Diese Datei ist keine gültige WOFF- oder WOFF2-Schrift.", "Questo file non è un font WOFF o WOFF2 valido."],
    "This font could not be unpacked. The file may be damaged.": ["Não foi possível descompactar esta fonte. O arquivo pode estar danificado.", "Impossible de décompresser cette police. Le fichier est peut-être endommagé.", "Diese Schrift konnte nicht entpackt werden. Die Datei ist möglicherweise beschädigt.", "Impossibile decomprimere questo font. Il file potrebbe essere danneggiato."],
    "Font collections are not supported.": ["Coleções de fontes não são compatíveis.", "Les collections de polices ne sont pas prises en charge.", "Schriftsammlungen werden nicht unterstützt.", "Le raccolte di font non sono supportate."],
    " glyphs": [" glifos", " glyphes", " Glyphen", " glifi"],
    "PostScript outlines: saved as OTF": ["Contornos PostScript: salva como OTF", "Contours PostScript : enregistrée en OTF", "PostScript-Konturen: als OTF gespeichert", "Contorni PostScript: salvato come OTF"],
    "Loading the file reader (first time only)…": ["Carregando o leitor do arquivo (só na primeira vez)…", "Chargement du lecteur de fichier (la première fois seulement)…", "Dateileser wird geladen (nur beim ersten Mal)…", "Caricamento del lettore di file (solo la prima volta)…"],
    "Largest size extracted. The icon contains: ": ["Extraído o maior tamanho. O ícone contém: ", "Plus grande taille extraite. L’icône contient : ", "Größte Größe extrahiert. Das Icon enthält: ", "Estratta la dimensione più grande. L’icona contiene: "],
    "This DDS uses BC6H or BC7 compression, which is not supported yet.": ["Este DDS usa compressão BC6H ou BC7, que ainda não é compatível.", "Ce DDS utilise la compression BC6H ou BC7, pas encore prise en charge.", "Diese DDS nutzt BC6H- oder BC7-Kompression, die noch nicht unterstützt wird.", "Questo DDS usa la compressione BC6H o BC7, non ancora supportata."],
    "This subtitle file has no text.": ["Este arquivo de legendas não tem texto.", "Ce fichier de sous-titres ne contient pas de texte.", "Diese Untertiteldatei enthält keinen Text.", "Questo file di sottotitoli non contiene testo."],
    "Loading the audio and video engine (about 35 MB, first time only)…": ["Carregando o motor de áudio e vídeo (cerca de 35 MB, só na primeira vez)…", "Chargement du moteur audio et vidéo (environ 35 Mo, la première fois seulement)…", "Audio- und Video-Engine wird geladen (etwa 35 MB, nur beim ersten Mal)…", "Caricamento del motore audio e video (circa 35 MB, solo la prima volta)…"],
    "Large file: this can take several minutes and may run out of memory…": ["Arquivo grande: pode levar vários minutos e ficar sem memória…", "Fichier volumineux : cela peut prendre plusieurs minutes et saturer la mémoire…", "Große Datei: Das kann mehrere Minuten dauern und den Speicher erschöpfen…", "File grande: può richiedere diversi minuti ed esaurire la memoria…"],
    "This file has no audio that can be read. It may be damaged or copy-protected.": ["Este arquivo não tem áudio legível. Pode estar danificado ou protegido contra cópia.", "Ce fichier ne contient pas d’audio lisible. Il est peut-être endommagé ou protégé contre la copie.", "Diese Datei enthält kein lesbares Audio. Sie ist eventuell beschädigt oder kopiergeschützt.", "Questo file non ha audio leggibile. Potrebbe essere danneggiato o protetto da copia."],
    "This video could not be read. It may be damaged or copy-protected.": ["Não foi possível ler este vídeo. Pode estar danificado ou protegido contra cópia.", "Impossible de lire cette vidéo. Elle est peut-être endommagée ou protégée contre la copie.", "Dieses Video konnte nicht gelesen werden. Es ist eventuell beschädigt oder kopiergeschützt.", "Impossibile leggere questo video. Potrebbe essere danneggiato o protetto da copia."],
    "The conversion ran out of memory. Try a smaller file.": ["A conversão ficou sem memória. Tente com um arquivo menor.", "La conversion a manqué de mémoire. Essayez avec un fichier plus petit.", "Der Umwandlung ging der Speicher aus. Versuche eine kleinere Datei.", "La conversione ha esaurito la memoria. Prova con un file più piccolo."],
    "Original video copied without re-encoding": ["Vídeo original copiado sem recodificar", "Vidéo d’origine copiée sans réencodage", "Originalvideo ohne Neukodierung übernommen", "Video originale copiato senza ricodifica"],
    "image": ["imagem", "image", "Bild", "immagine"],
    "The engine could not be loaded": ["Não foi possível carregar o motor", "Impossible de charger le moteur", "Die Engine konnte nicht geladen werden", "Impossibile caricare il motore"],
    "✓ Copied: ": ["✓ Copiado: ", "✓ Copié : ", "✓ Kopiert: ", "✓ Copiato: "],
    "Could not copy": ["Não foi possível copiar", "Copie impossible", "Kopieren nicht möglich", "Impossibile copiare"],
    "Loading the HEIC engine (first time only)…": ["Carregando o motor HEIC (só na primeira vez)…", "Chargement du moteur HEIC (la première fois seulement)…", "HEIC-Engine wird geladen (nur beim ersten Mal)…", "Caricamento del motore HEIC (solo la prima volta)…"],
    "Decoding HEIC photo…": ["Decodificando foto HEIC…", "Décodage de la photo HEIC…", "HEIC-Foto wird dekodiert…", "Decodifica della foto HEIC…"],
    "Loading the PSD reader (first time only)…": ["Carregando o leitor de PSD (só na primeira vez)…", "Chargement du lecteur PSD (la première fois seulement)…", "PSD-Leser wird geladen (nur beim ersten Mal)…", "Caricamento del lettore PSD (solo la prima volta)…"],
    "Reading the PSD file…": ["Lendo o arquivo PSD…", "Lecture du fichier PSD…", "PSD-Datei wird gelesen…", "Lettura del file PSD…"],
    "unknown": ["desconhecido", "inconnu", "unbekannt", "sconosciuto"],
    "This file could not be read (": ["Não foi possível ler este arquivo (", "Impossible de lire ce fichier (", "Diese Datei konnte nicht gelesen werden (", "Impossibile leggere questo file ("],
    "Your browser cannot open AVIF. Try Chrome, Edge, Firefox or Safari 16+.": ["Seu navegador não abre AVIF. Tente no Chrome, Edge, Firefox ou Safari 16+.", "Votre navigateur ne peut pas ouvrir l’AVIF. Essayez Chrome, Edge, Firefox ou Safari 16+.", "Dein Browser kann AVIF nicht öffnen. Versuche Chrome, Edge, Firefox oder Safari 16+.", "Il tuo browser non apre gli AVIF. Prova Chrome, Edge, Firefox o Safari 16+."],
    "This browser cannot open TIFF files. Try Safari.": ["Este navegador não abre arquivos TIFF. Tente no Safari.", "Ce navigateur n’ouvre pas les fichiers TIFF. Essayez Safari.", "Dieser Browser kann keine TIFF-Dateien öffnen. Versuche Safari.", "Questo browser non apre i file TIFF. Prova Safari."],
    "This PSD could not be read. Save it in Photoshop with “Maximize Compatibility” enabled and try again.": ["Não foi possível ler este PSD. Salve-o no Photoshop com “Maximizar compatibilidade” ativado e tente de novo.", "Impossible de lire ce PSD. Enregistrez-le dans Photoshop avec « Optimiser la compatibilité » activé et réessayez.", "Diese PSD konnte nicht gelesen werden. Speichere sie in Photoshop mit aktivierter Option „Kompatibilität maximieren“ und versuche es erneut.", "Impossibile leggere questo PSD. Salvalo in Photoshop con «Massimizza compatibilità» attivo e riprova."],
    "This HEIC photo could not be read. It may be damaged or use an unusual variant.": ["Não foi possível ler esta foto HEIC. Ela pode estar danificada ou usar uma variante incomum.", "Impossible de lire cette photo HEIC. Elle est peut-être endommagée ou utilise une variante inhabituelle.", "Dieses HEIC-Foto konnte nicht gelesen werden. Es ist eventuell beschädigt oder nutzt eine ungewöhnliche Variante.", "Impossibile leggere questa foto HEIC. Potrebbe essere danneggiata o usare una variante insolita."],
    "This file does not look like a supported image.": ["Este arquivo não parece ser uma imagem compatível.", "Ce fichier ne semble pas être une image prise en charge.", "Diese Datei scheint kein unterstütztes Bild zu sein.", "Questo file non sembra un’immagine supportata."],
    "Reduced to ": ["Reduzida para ", "Réduite à ", "Verkleinert auf ", "Ridotta a "],
    " px due to the browser memory limit": [" px pelo limite de memória do navegador", " px à cause de la limite de mémoire du navigateur", " px wegen des Speicherlimits des Browsers", " px per il limite di memoria del browser"],
    "The image is too large for this device.": ["A imagem é grande demais para este dispositivo.", "L’image est trop grande pour cet appareil.", "Das Bild ist zu groß für dieses Gerät.", "L’immagine è troppo grande per questo dispositivo."],
    "The image could not be created (not enough memory).": ["Não foi possível gerar a imagem (memória insuficiente).", "Impossible de créer l’image (mémoire insuffisante).", "Das Bild konnte nicht erstellt werden (zu wenig Speicher).", "Impossibile creare l’immagine (memoria insufficiente)."],
    "Your browser cannot create ": ["Seu navegador não consegue criar imagens ", "Votre navigateur ne peut pas créer d’images ", "Dein Browser kann keine ", "Il tuo browser non può creare immagini "],
    " images. Try Chrome, Edge or Firefox.": [". Tente no Chrome, Edge ou Firefox.", ". Essayez Chrome, Edge ou Firefox.", "-Bilder erstellen. Versuche Chrome, Edge oder Firefox.", ". Prova Chrome, Edge o Firefox."],
    "Converting…": ["Convertendo…", "Conversion…", "Wird umgewandelt…", "Conversione…"],
    "PSD without composite image: layers flattened approximately": ["PSD sem imagem composta: camadas mescladas de forma aproximada", "PSD sans image composite : calques aplatis de façon approximative", "PSD ohne Kompositbild: Ebenen näherungsweise zusammengefügt", "PSD senza immagine composita: livelli uniti in modo approssimativo"],
    "Already optimized: original kept": ["Já estava otimizada: o original foi mantido", "Déjà optimisée : l’original est conservé", "Bereits optimiert: Original beibehalten", "Era già ottimizzata: si mantiene l’originale"],
    "Processing ": ["Processando ", "Traitement ", "Verarbeite ", "Elaborazione "],
    " of ": [" de ", " sur ", " von ", " di "],
    " file ready": [" arquivo pronto", " fichier prêt", " Datei fertig", " file pronto"],
    " files ready": [" arquivos prontos", " fichiers prêts", " Dateien fertig", " file pronti"],
    "Download all as ZIP (": ["Baixar tudo em ZIP (", "Tout télécharger en ZIP (", "Alle als ZIP herunterladen (", "Scarica tutto in ZIP ("],
    "Queued": ["Na fila", "En attente", "In Warteschlange", "In coda"],
    "Download": ["Baixar", "Télécharger", "Herunterladen", "Scarica"],
    "Remove file": ["Remover arquivo", "Retirer le fichier", "Datei entfernen", "Rimuovi file"],
    "View full size": ["Ver em tamanho real", "Voir en taille réelle", "In voller Größe ansehen", "Vedi a grandezza intera"],
    "Preview of ": ["Prévia de ", "Aperçu de ", "Vorschau von ", "Anteprima di "],
    "Download ": ["Baixar ", "Télécharger ", "Herunterladen: ", "Scarica "],
    "This file could not be converted. Check that it is a valid image.": ["Não foi possível converter este arquivo. Verifique se é uma imagem válida.", "Impossible de convertir ce fichier. Vérifiez qu’il s’agit d’une image valide.", "Diese Datei konnte nicht umgewandelt werden. Prüfe, ob es ein gültiges Bild ist.", "Impossibile convertire questo file. Controlla che sia un’immagine valida."],
    "Preparing ZIP…": ["Preparando ZIP…", "Préparation du ZIP…", "ZIP wird erstellt…", "Preparazione dello ZIP…"],
    "Preparing ZIP… ": ["Preparando ZIP… ", "Préparation du ZIP… ", "ZIP wird erstellt… ", "Preparazione dello ZIP… "],
    "The ZIP could not be created. Download the files one by one.": ["Não foi possível criar o ZIP. Baixe os arquivos um por um.", "Impossible de créer le ZIP. Téléchargez les fichiers un par un.", "Das ZIP konnte nicht erstellt werden. Lade die Dateien einzeln herunter.", "Impossibile creare lo ZIP. Scarica i file uno alla volta."],
    "Create PDF (": ["Criar PDF (", "Créer le PDF (", "PDF erstellen (", "Crea PDF ("],
    " page)": [" página)", " page)", " Seite)", " pagina)"],
    " pages)": [" páginas)", " pages)", " Seiten)", " pagine)"],
    "Move up": ["Subir", "Monter", "Nach oben", "Sposta su"],
    "Move down": ["Descer", "Descendre", "Nach unten", "Sposta giù"],
    "Remove": ["Remover", "Retirer", "Entfernen", "Rimuovi"],
    "This image cannot be read": ["Não é possível ler esta imagem", "Impossible de lire cette image", "Dieses Bild kann nicht gelesen werden", "Impossibile leggere questa immagine"],
    "Loading the PDF generator…": ["Carregando o gerador de PDF…", "Chargement du générateur de PDF…", "PDF-Generator wird geladen…", "Caricamento del generatore di PDF…"],
    "Adding page ": ["Adicionando a página ", "Ajout de la page ", "Seite wird hinzugefügt: ", "Aggiunta della pagina "],
    "None of the images could be read.": ["Nenhuma imagem pôde ser lida.", "Aucune image n’a pu être lue.", "Keines der Bilder konnte gelesen werden.", "Non è stato possibile leggere nessuna immagine."],
    "images-pasafoto": ["imagens-pasafoto", "images-pasafoto", "bilder-pasafoto", "immagini-pasafoto"],
    "Download again ": ["Baixar de novo ", "Télécharger à nouveau ", "Erneut herunterladen: ", "Scarica di nuovo "],
    "✓ PDF created with ": ["✓ PDF criado com ", "✓ PDF créé avec ", "✓ PDF erstellt mit ", "✓ PDF creato con "],
    " page. ": [" página. ", " page. ", " Seite. ", " pagina. "],
    " pages. ": [" páginas. ", " pages. ", " Seiten. ", " pagine. "],
    "The PDF could not be created. Try fewer or smaller images.": ["Não foi possível criar o PDF. Tente com menos imagens ou imagens menores.", "Impossible de créer le PDF. Essayez avec moins d’images ou des images plus petites.", "Das PDF konnte nicht erstellt werden. Versuche es mit weniger oder kleineren Bildern.", "Impossibile creare il PDF. Prova con meno immagini o immagini più piccole."],
    "Copy ": ["Copiar ", "Copier ", "Kopieren: ", "Copia "],
    "Analyzing the image…": ["Analisando a imagem…", "Analyse de l’image…", "Bild wird analysiert…", "Analisi dell’immagine…"],
    "The image is fully transparent.": ["A imagem é totalmente transparente.", "L’image est entièrement transparente.", "Das Bild ist vollständig transparent.", "L’immagine è completamente trasparente."],
    "This image could not be analyzed.": ["Não foi possível analisar esta imagem.", "Impossible d’analyser cette image.", "Dieses Bild konnte nicht analysiert werden.", "Impossibile analizzare questa immagine."],
    "Copy": ["Copiar", "Copier", "Kopieren", "Copia"],
    "color-palette.png": ["paleta-de-cores.png", "palette-de-couleurs.png", "farbpalette.png", "palette-colori.png"],
    "Your browser is too old for this tool. Update it or try Chrome, Firefox, Edge or Safari.": ["Seu navegador é antigo demais para esta ferramenta. Atualize-o ou use Chrome, Firefox, Edge ou Safari.", "Votre navigateur est trop ancien pour cet outil. Mettez-le à jour ou essayez Chrome, Firefox, Edge ou Safari.", "Dein Browser ist zu alt für dieses Tool. Aktualisiere ihn oder versuche Chrome, Firefox, Edge oder Safari.", "Il tuo browser è troppo vecchio per questo strumento. Aggiornalo o prova Chrome, Firefox, Edge o Safari."],
    "The cookie notice isn't available yet. Try again in a few seconds.": ["O aviso de cookies ainda não está disponível. Tente de novo em alguns segundos.", "La bannière cookies n’est pas encore disponible. Réessayez dans quelques secondes.", "Der Cookie-Hinweis ist noch nicht verfügbar. Versuche es in ein paar Sekunden erneut.", "L’avviso sui cookie non è ancora disponibile. Riprova tra qualche secondo."]
  };
  function t(es, en) {
    if (LANG === "es") return es;
    if (LI === undefined) return en;
    var row = I18N[en];
    return row ? row[LI] : en;
  }

  /* ---------- utilidades ---------------------------------------------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function safe(fn, label) { try { fn(); } catch (e) { console.error("[pasafoto] " + label, e); } }
  function fmtBytes(n) {
    if (n < 1024) return n + " B";
    if (n < 1048576) return Math.round(n / 1024) + " KB";
    return (n / 1048576).toFixed(n < 10485760 ? 2 : 1).replace(".", EN ? "." : ",") + " MB";
  }
  function baseName(name) { return (name || "image").replace(/\.[^.]+$/, "") || "image"; }
  // Salidas que no son imágenes: extensión y etiqueta.
  var FILE_OUT = { "application/x-subrip": ["srt", "SRT"], "text/vtt": ["vtt", "VTT"], "font/ttf": ["ttf", "TTF"], "font/otf": ["otf", "OTF"],
    "text/plain": ["txt", "TXT"], "audio/mpeg": ["mp3", "MP3"], "video/mp4": ["mp4", "MP4"], "audio/wav": ["wav", "WAV"], "font/woff2": ["woff2", "WOFF2"], "application/x-dds": ["dds", "DDS"] };
  function extFor(type) { if (FILE_OUT[type]) return FILE_OUT[type][0]; return type === "image/jpeg" ? "jpg" : type === "image/png" ? "png" : type === "image/webp" ? "webp" : type === "image/x-icon" ? "ico" : "img"; }
  function labelFor(type) { if (FILE_OUT[type]) return FILE_OUT[type][1]; return type === "image/jpeg" ? "JPG" : type === "image/png" ? "PNG" : type === "image/webp" ? "WebP" : type === "image/x-icon" ? "ICO" : t("imagen", "image"); }
  function nextFrame() { return new Promise(function (ok) { setTimeout(ok, 16); }); }

  var loading = {};
  function loadScript(src) {
    if (loading[src]) return loading[src];
    loading[src] = new Promise(function (ok, err) {
      var s = document.createElement("script");
      s.src = src + "?v=" + V;
      s.onload = function () { ok(); };
      s.onerror = function () { delete loading[src]; err(new Error(t("No se pudo cargar el motor", "The engine could not be loaded"))); };
      document.head.appendChild(s);
    });
    return loading[src];
  }
  function saveBlob(blob, name) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 15000);
  }
  var toastTimer;
  function toast(msg) {
    var t = $(".toast");
    if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("is-on"); }, 1800);
  }
  function copyText(text) {
    var done = function () { toast(t("✓ Copiado: ", "✓ Copied: ") + (text.length > 40 ? text.slice(0, 40) + "…" : text)); };
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).then(done, fallback);
    fallback();
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); done(); } catch (e) { toast(t("No se pudo copiar", "Could not copy")); }
      ta.remove();
    }
  }
  var webpOK = null;
  function canEncodeWebp() {
    if (webpOK === null) {
      try { var c = document.createElement("canvas"); c.width = c.height = 1; webpOK = c.toDataURL("image/webp").indexOf("data:image/webp") === 0; }
      catch (e) { webpOK = false; }
    }
    return webpOK;
  }

  /* ---------- detección de formato por contenido ---------------------- */
  async function sniff(file) {
    var head = new Uint8Array(await file.slice(0, 64).arrayBuffer());
    var s = "";
    for (var i = 0; i < head.length; i++) s += String.fromCharCode(head[i]);
    if (s.slice(4, 8) === "ftyp") {
      var brands = s.slice(8, 32);
      if (/avi[fs]/.test(s.slice(8, 12))) return "avif";
      if (/hei[cxsm]|hev[cxsm]|mif1|msf1/.test(brands)) return "heic";
      if (/avi[fs]/.test(brands)) return "avif";
    }
    if (s.slice(0, 4) === "8BPS") return "psd";
    if (s.slice(0, 4) === "II*\x00" || s.slice(0, 4) === "MM\x00*") return "tiff";
    if (s.slice(0, 4) === "DDS ") return "dds";
    if (s.slice(0, 4) === "\x76\x2F\x31\x01") return "exr";
    if (s.slice(0, 4) === "icns") return "icns";
    if (s.slice(0, 4) === "\x00\x00\x01\x00" && head[4]) return "ico";
    if ((head[0] === 0xFF && head[1] === 0x0A) || s.slice(4, 8) === "JXL ") return "jxl";
    if (/\.pcx$/i.test(file.name) && head[0] === 10) return "pcx";
    if (/\.(tga|icb|vda|vst)$/i.test(file.name)) return "tga"; // TGA no lleva firma al principio
    if (head[0] === 0x89 && s.slice(1, 4) === "PNG") return "png";
    if (head[0] === 0xFF && head[1] === 0xD8) return "jpg";
    if (s.slice(0, 4) === "RIFF" && s.slice(8, 12) === "WEBP") return "webp";
    if (s.slice(0, 3) === "GIF") return "gif";
    if (s.slice(0, 2) === "BM") return "bmp";
    if (/svg/i.test(file.type) || /\.svgz?$/i.test(file.name) || /^\s*(﻿)?\s*(<\?xml|<svg|<!--|<!DOCTYPE svg)/i.test(s)) return "svg";
    if (/\.hei[cf]$/i.test(file.name)) return "heic";
    if (/\.psd$/i.test(file.name)) return "psd";
    if (/\.avif$/i.test(file.name)) return "avif";
    if (/\.tiff?$/i.test(file.name)) return "tiff";
    return "other";
  }

  /* ---------- decodificadores ----------------------------------------- */
  function decodeNative(blob) {
    var viaImg = function () {
      return new Promise(function (ok, err) {
        var u = URL.createObjectURL(blob);
        var im = new Image();
        im.onload = function () {
          if (!im.naturalWidth) { URL.revokeObjectURL(u); return err(new Error("decode")); }
          ok({ img: im, w: im.naturalWidth, h: im.naturalHeight, close: function () { URL.revokeObjectURL(u); } });
        };
        im.onerror = function () { URL.revokeObjectURL(u); err(new Error("decode")); };
        im.src = u;
      });
    };
    if (!window.createImageBitmap) return viaImg();
    return createImageBitmap(blob, { imageOrientation: "from-image" }).then(function (b) {
      return { img: b, w: b.width, h: b.height, close: function () { if (b.close) b.close(); } };
    }, viaImg);
  }

  async function decodeHeic(file, stage) {
    try { return await decodeNative(file); } catch (e) { /* el navegador no lo lee: usamos el motor */ }
    stage(t("Preparando el motor HEIC (solo la primera vez)…", "Loading the HEIC engine (first time only)…"));
    await loadScript(LIB + "heic-to.js");
    stage(t("Decodificando foto HEIC…", "Decoding HEIC photo…"));
    var bmp = await window.HeicTo({ blob: file, type: "bitmap" });
    return { img: bmp, w: bmp.width, h: bmp.height, close: function () { if (bmp.close) bmp.close(); } };
  }

  async function decodePsd(file, stage) {
    stage(t("Preparando el lector PSD (solo la primera vez)…", "Loading the PSD reader (first time only)…"));
    await loadScript(LIB + "ag-psd.js");
    stage(t("Leyendo el archivo PSD…", "Reading the PSD file…"));
    var buf = await file.arrayBuffer();
    var psd = window.agPsd.readPsd(buf, { skipLayerImageData: true, skipThumbnail: true });
    if (psd.canvas && psd.canvas.width) {
      return { img: psd.canvas, w: psd.canvas.width, h: psd.canvas.height, close: function () {} };
    }
    // Sin imagen compuesta: aplanamos las capas visibles (aproximado).
    psd = window.agPsd.readPsd(buf, { skipThumbnail: true });
    var c = document.createElement("canvas");
    c.width = psd.width; c.height = psd.height;
    var ctx = c.getContext("2d");
    (function draw(layers) {
      (layers || []).forEach(function (l) {
        if (l.hidden) return;
        if (l.children) return draw(l.children);
        if (l.canvas) { ctx.globalAlpha = l.opacity == null ? 1 : l.opacity; ctx.drawImage(l.canvas, l.left || 0, l.top || 0); }
      });
    })(psd.children);
    ctx.globalAlpha = 1;
    return { img: c, w: c.width, h: c.height, close: function () {}, approx: true };
  }

  // Usamos siempre el lector propio (mismo resultado en todos los navegadores, y elige la página
  // más grande); si no entiende el archivo, probamos el del navegador (solo Safari abre TIFF).
  // Con «page» (PDF) devuelve esa página del documento, sin contar miniaturas.
  async function decodeTiff(file, stage, page) {
    try { return await decodeTiffUtif(file, stage, page); }
    catch (e) { if (page) throw e; return await decodeNative(file); }
  }

  async function decodeTiffUtif(file, stage, page) {
    stage(t("Preparando el lector TIFF (solo la primera vez)…", "Loading the TIFF reader (first time only)…"));
    await loadScript(LIB + "pako-inflate.min.js");
    await loadScript(LIB + "utif.js");
    stage(t("Leyendo el archivo TIFF…", "Reading the TIFF file…"));
    var buf = await file.arrayBuffer();
    var ifds = window.UTIF.decode(buf);
    // La primera página que sea una imagen de verdad (algunos TIFF guardan antes una miniatura).
    var pages = ifds.filter(function (p) { return p.t256 && p.t257; });
    if (!pages.length) throw new Error("tiff");
    var pg = pages.reduce(function (a, b) { return b.t256[0] * b.t257[0] > a.t256[0] * a.t257[0] ? b : a; }, pages[0]);
    if (page !== undefined) {
      var full = pages.filter(function (p) { return !(p.t254 && p.t254[0] & 1); });
      if (full.length) pages = full;
      pg = pages[page];
    }
    window.UTIF.decodeImage(buf, pg, ifds);
    var rgba = window.UTIF.toRGBA8(pg);
    var c = document.createElement("canvas");
    c.width = pg.width; c.height = pg.height;
    c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(rgba.buffer, rgba.byteOffset, rgba.length), pg.width, pg.height), 0, 0);
    return { img: c, w: c.width, h: c.height, close: function () { c.width = c.height = 0; }, pages: pages.length };
  }

  async function decodeSvg(file) {
    var text = await file.text();
    var doc = new DOMParser().parseFromString(text, "image/svg+xml");
    var svg = doc.documentElement;
    if (!svg || svg.nodeName.toLowerCase() !== "svg" || doc.getElementsByTagName("parsererror").length) throw new Error("svg");
    var num = function (v) { return v && !/%/.test(v) ? parseFloat(v) : NaN; };
    var w = num(svg.getAttribute("width")), h = num(svg.getAttribute("height"));
    var vb = (svg.getAttribute("viewBox") || "").trim().split(/[\s,]+/).map(Number);
    var hasVb = vb.length === 4 && vb[2] > 0 && vb[3] > 0;
    if (!(w > 0 && h > 0)) {
      if (hasVb) {
        if (w > 0) h = w * vb[3] / vb[2];
        else if (h > 0) w = h * vb[2] / vb[3];
        else { w = vb[2]; h = vb[3]; }
      } else { w = w > 0 ? w : 512; h = h > 0 ? h : 512; }
    }
    if (!hasVb) svg.setAttribute("viewBox", "0 0 " + w + " " + h);
    svg.setAttribute("width", w); svg.setAttribute("height", h);
    svg.setAttribute("preserveAspectRatio", svg.getAttribute("preserveAspectRatio") || "xMidYMid meet");
    if (!svg.getAttribute("xmlns")) svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    var blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" });
    return new Promise(function (ok, err) {
      var u = URL.createObjectURL(blob);
      var im = new Image();
      im.onload = function () { ok({ img: im, w: w, h: h, close: function () { URL.revokeObjectURL(u); }, vector: true }); };
      im.onerror = function () { URL.revokeObjectURL(u); err(new Error("svg")); };
      im.src = u;
    });
  }

  // ICO, ICNS, TGA, DDS y PCX: lectores propios en assets/formats.js.
  async function decodeOwn(file, kind, stage) {
    stage(t("Preparando el lector del archivo (solo la primera vez)…", "Loading the file reader (first time only)…"));
    await loadScript("/assets/formats.js");
    var r = window.PFFormats[kind](new Uint8Array(await file.arrayBuffer())), dec;
    if (r.png) dec = await decodeNative(new Blob([r.png], { type: "image/png" }));
    else dec = fromPixels(new ImageData(r.rgba, r.w, r.h));
    if (r.sizes && r.sizes.length > 1) dec.note = t("Se ha extraído el tamaño más grande. El icono contiene: ", "Largest size extracted. The icon contains: ") + r.sizes.join(", ") + " px";
    return dec;
  }
  function fromPixels(data) {
    var c = document.createElement("canvas");
    c.width = data.width; c.height = data.height;
    c.getContext("2d").putImageData(data, 0, 0);
    return { img: c, w: c.width, h: c.height, close: function () { c.width = c.height = 0; } };
  }

  var jxlReady = null;
  async function decodeJxl(file, stage) {
    try { return await decodeNative(file); } catch (e) { /* solo Safari lo abre: usamos el motor */ }
    stage(t("Preparando el lector del archivo (solo la primera vez)…", "Loading the file reader (first time only)…"));
    if (!jxlReady) {
      jxlReady = import(LIB + "jxl_dec.js?v=" + V).then(function (m) {
        return m.default({ noInitialRun: true, locateFile: function (f) { return LIB + f + "?v=" + V; } });
      });
      jxlReady.catch(function () { jxlReady = null; });
    }
    var data = (await jxlReady).decode(await file.arrayBuffer());
    if (!data) throw new Error("jxl");
    return fromPixels(data);
  }

  // EXR: luz lineal en coma flotante → sRGB de 8 bits, con la exposición que elija el usuario.
  async function decodeExr(file, stage, opts) {
    stage(t("Preparando el lector del archivo (solo la primera vez)…", "Loading the file reader (first time only)…"));
    await loadScript(LIB + "exr.js");
    var r = window.PFExr.parse(await file.arrayBuffer()), gain = Math.pow(2, opts && opts.exposure || 0), n = r.w * r.h;
    var img = new ImageData(r.w, r.h), d = img.data, f = r.data;
    var enc = function (x) { x = x * gain; return !(x > 0) ? 0 : x >= 1 ? 255 : 255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055); };
    for (var i = 0; i < n; i++) {
      var s = i * r.ch, o = ((r.h - 1 - Math.floor(i / r.w)) * r.w + i % r.w) * 4, // el lector entrega las filas de abajo arriba
         a = r.ch === 4 ? Math.min(1, Math.max(0, f[s + 3])) : 1, k = a > 0 && a < 1 ? 1 / a : 1; // alfa premultiplicado
      d[o] = enc(f[s] * k);
      d[o + 1] = r.ch === 1 ? d[o] : enc(f[s + 1] * k);
      d[o + 2] = r.ch === 1 ? d[o] : r.ch === 2 ? 0 : enc(f[s + 2] * k);
      d[o + 3] = a * 255;
    }
    return fromPixels(img);
  }

  var KIND_NAMES = { exr: "EXR", ico: "ICO", icns: "ICNS", tga: "TGA", dds: "DDS", pcx: "PCX", jxl: "JPEG XL",
    heic: "HEIC", psd: "PSD", svg: "SVG", avif: "AVIF", webp: "WebP", png: "PNG", jpg: "JPG", gif: "GIF", bmp: "BMP", tiff: "TIFF", other: t("desconocido", "unknown") };

  async function decodeAny(file, stage, page, opts) {
    var kind = await sniff(file);
    var dec;
    try {
      if (kind === "heic") dec = await decodeHeic(file, stage);
      else if (kind === "psd") dec = await decodePsd(file, stage);
      else if (kind === "svg") dec = await decodeSvg(file);
      else if (kind === "tiff") dec = await decodeTiff(file, stage, page);
      else if (kind === "jxl") dec = await decodeJxl(file, stage);
      else if (kind === "exr") dec = await decodeExr(file, stage, opts);
      else if (/^(ico|icns|tga|dds|pcx)$/.test(kind)) dec = await decodeOwn(file, kind, stage);
      else dec = await decodeNative(file);
    } catch (e) {
      var msg = t("No se ha podido leer este archivo (", "This file could not be read (") + KIND_NAMES[kind] + ").";
      if (kind === "avif") msg = t("Tu navegador no puede abrir AVIF. Prueba con Chrome, Edge, Firefox o Safari 16 o posterior.", "Your browser cannot open AVIF. Try Chrome, Edge, Firefox or Safari 16+.");
      else if (kind === "tiff") msg = t("No se ha podido leer este TIFF. Puede usar una compresión poco común o estar dañado.", "This TIFF could not be read. It may use an unusual compression or be damaged.");
      else if (kind === "psd") msg = t("No se ha podido leer este PSD. Guárdalo en Photoshop con «Maximizar compatibilidad» activado y vuelve a probar.", "This PSD could not be read. Save it in Photoshop with “Maximize Compatibility” enabled and try again.");
      else if (kind === "heic") msg = t("No se ha podido leer esta foto HEIC. Puede estar dañada o usar una variante poco común.", "This HEIC photo could not be read. It may be damaged or use an unusual variant.");
      else if (e && e.bc7) msg = t("Este DDS usa compresión BC6H o BC7, que todavía no es compatible.", "This DDS uses BC6H or BC7 compression, which is not supported yet.");
      else if (kind === "other") msg = t("Este archivo no parece una imagen compatible.", "This file does not look like a supported image.");
      var err = new Error(msg); err.human = true; throw err;
    }
    dec.kind = kind;
    return dec;
  }

  /* ---------- dibujo y codificación ----------------------------------- */
  function fitPixels(w, h) {
    var note = "";
    if (w * h > MAX_PX) {
      var k = Math.sqrt(MAX_PX / (w * h));
      w = Math.floor(w * k); h = Math.floor(h * k);
      note = t("Reducida a ", "Reduced to ") + w + "×" + h + t(" px por el límite de memoria del navegador", " px due to the browser memory limit");
    }
    return { w: Math.max(1, Math.round(w)), h: Math.max(1, Math.round(h)), note: note };
  }

  function drawToCanvas(dec, tw, th, bg) {
    var src = dec.img, sw = dec.w, sh = dec.h;
    // Reducción por pasos para que las miniaturas grandes no salgan dentadas.
    if (!dec.vector) {
      while (sw / 2 >= tw && sh / 2 >= th && sw > 64) {
        var tmp = document.createElement("canvas");
        tmp.width = Math.round(sw / 2); tmp.height = Math.round(sh / 2);
        var tc = tmp.getContext("2d");
        tc.imageSmoothingQuality = "high";
        tc.drawImage(src, 0, 0, tmp.width, tmp.height);
        if (src !== dec.img) { src.width = src.height = 0; }
        src = tmp; sw = tmp.width; sh = tmp.height;
      }
    }
    var c = document.createElement("canvas");
    c.width = tw; c.height = th;
    var ctx = c.getContext("2d");
    if (!ctx) throw Object.assign(new Error(t("La imagen es demasiado grande para este dispositivo.", "The image is too large for this device.")), { human: true });
    if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, tw, th); }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(src, 0, 0, tw, th);
    if (src !== dec.img && src.width) { src.width = src.height = 0; }
    return c;
  }

  function canvasToBlob(c, type, q) {
    return new Promise(function (ok, err) {
      c.toBlob(function (b) {
        if (!b) return err(Object.assign(new Error(t("No se ha podido generar la imagen (memoria insuficiente).", "The image could not be created (not enough memory).")), { human: true }));
        if (b.type !== type) return err(Object.assign(new Error(t("Tu navegador no puede crear imágenes ", "Your browser cannot create ") + labelFor(type) + t(". Prueba con Chrome, Edge o Firefox.", " images. Try Chrome, Edge or Firefox.")), { human: true }));
        ok(b);
      }, type, q);
    });
  }

  /* ---------- lectura de opciones ------------------------------------- */
  function readOpts(form) {
    var o = {};
    if (!form) return o;
    var get = function (n) { var el = form.elements[n]; return el ? el.value : undefined; };
    var q = get("quality"); if (q != null) o.q = Math.min(1, Math.max(0.1, Number(q) / 100));
    var out = get("format"); if (out) o.format = out;
    var bg = get("bg");
    if (bg === "custom") bg = get("bgcolor") || "#ffffff";
    if (bg) o.bg = bg;
    var sc = get("scale"); if (sc) o.scale = Number(sc);
    var ex = get("exposure"); if (ex) o.exposure = Number(ex);
    var dm = get("dds"); if (dm) o.dds = dm;
    var br = get("bitrate"); if (br) o.bitrate = Number(br);
    var md = get("maxdim"); if (md) o.maxdim = Number(md);
    var unit = get("unit"); if (unit) o.unit = unit;
    o.width = Number(get("width")) || 0;
    o.height = Number(get("height")) || 0;
    o.pct = Number(get("pct")) || 100;
    var lock = form.elements.lock; o.lock = lock ? lock.checked : true;
    o.page = get("page"); o.orient = get("orient"); o.margin = get("margin") != null ? Number(get("margin")) : 0;
    return o;
  }

  function wireOptionsUI(form) {
    if (!form) return;
    $$("input[type=range]", form).forEach(function (r) {
      var out = form.querySelector('output[for="' + r.id + '"]');
      var upd = function () { if (out) out.textContent = r.value + (r.dataset.suffix || ""); };
      r.addEventListener("input", upd); upd();
    });
    var color = form.elements.bgcolor;
    if (color) color.addEventListener("input", function () {
      var radio = form.querySelector('input[name="bg"][value="custom"]');
      if (radio) radio.checked = true;
    });
    var unit = form.querySelectorAll('input[name="unit"]');
    var syncUnit = function () {
      var v = (form.querySelector('input[name="unit"]:checked') || {}).value;
      $$("[data-unit]", form).forEach(function (el) { el.hidden = el.getAttribute("data-unit") !== v; });
    };
    Array.prototype.forEach.call(unit, function (u) { u.addEventListener("change", syncUnit); });
    if (unit.length) syncUnit();
    var fmt = form.elements.format;
    var syncFmt = function () {
      var v = fmt && (fmt.value || (form.querySelector('input[name="format"]:checked') || {}).value);
      $$("[data-for-format]", form).forEach(function (el) {
        var list = el.getAttribute("data-for-format").split(" ");
        el.hidden = list.indexOf(v) === -1;
      });
    };
    if (fmt) {
      $$('[name="format"]', form).forEach(function (el) { el.addEventListener("change", syncFmt); });
      syncFmt();
    }
    if (!canEncodeWebp()) {
      $$('option[value="image/webp"], input[value="image/webp"]', form).forEach(function (el) {
        el.disabled = true;
        if (el.tagName === "OPTION") el.textContent += " (no disponible en este navegador)";
      });
    }
  }

  /* ---------- cálculo del formato y tamaño de salida ------------------ */
  function resolveOut(card, opts, kind) {
    var fixed = card.getAttribute("data-out");
    var t = fixed || opts.format || "same";
    if (t === "same") {
      t = kind === "png" ? "image/png" : kind === "webp" ? "image/webp" :
        (kind === "svg" || kind === "psd" || kind === "gif") ? "image/png" : "image/jpeg";
      if (t === "image/webp" && !canEncodeWebp()) t = "image/png";
    }
    return t;
  }

  function targetSize(dec, opts, mode) {
    var w = dec.w, h = dec.h;
    if (opts.scale) { w *= opts.scale; h *= opts.scale; }
    if (mode === "compress" && opts.maxdim) {
      var k = Math.min(1, opts.maxdim / Math.max(w, h)); w *= k; h *= k;
    }
    if (mode === "resize") {
      if (opts.unit === "pct") { w = dec.w * opts.pct / 100; h = dec.h * opts.pct / 100; }
      else {
        var tw = opts.width, th = opts.height;
        if (tw && th) {
          if (opts.lock) { var f = Math.min(tw / dec.w, th / dec.h); w = dec.w * f; h = dec.h * f; }
          else { w = tw; h = th; }
        } else if (tw) { w = tw; h = opts.lock ? dec.h * tw / dec.w : dec.h; }
        else if (th) { h = th; w = opts.lock ? dec.w * th / dec.h : dec.w; }
      }
    }
    return fitPixels(w, h);
  }

  // ICO con varios tamaños dentro (16 a 256 px), cada uno guardado como PNG con transparencia.
  var ICO_SIZES = [16, 24, 32, 48, 64, 128, 256];
  async function makeIco(dec, stage) {
    stage(t("Creando los tamaños del icono…", "Creating the icon sizes…"));
    var big = Math.max(dec.w, dec.h);
    var sizes = ICO_SIZES.filter(function (s) { return s <= Math.max(big, 16); });
    var pngs = [];
    for (var i = 0; i < sizes.length; i++) {
      var s = sizes[i];
      var k = s / big, w = Math.max(1, Math.round(dec.w * k)), h = Math.max(1, Math.round(dec.h * k));
      var inner = drawToCanvas(dec, w, h, null);
      var c = document.createElement("canvas");
      c.width = c.height = s;
      c.getContext("2d").drawImage(inner, Math.floor((s - w) / 2), Math.floor((s - h) / 2));
      inner.width = inner.height = 0;
      pngs.push(new Uint8Array(await (await canvasToBlob(c, "image/png")).arrayBuffer()));
      c.width = c.height = 0;
      await nextFrame();
    }
    var head = new DataView(new ArrayBuffer(6 + 16 * pngs.length));
    head.setUint16(2, 1, true); head.setUint16(4, pngs.length, true);
    var offset = head.byteLength;
    pngs.forEach(function (p, n) {
      var e = 6 + 16 * n, s = sizes[n];
      head.setUint8(e, s >= 256 ? 0 : s); head.setUint8(e + 1, s >= 256 ? 0 : s);
      head.setUint16(e + 4, 1, true); head.setUint16(e + 6, 32, true);
      head.setUint32(e + 8, p.length, true); head.setUint32(e + 12, offset, true);
      offset += p.length;
    });
    return { blob: new Blob([head.buffer].concat(pngs), { type: "image/x-icon" }), w: sizes[sizes.length - 1], h: sizes[sizes.length - 1],
      note: t("Tamaños incluidos: ", "Sizes included: ") + sizes.join(", ") + " px" };
  }

  /* ---------- subtítulos (SRT y WebVTT) --------------------------------- */
  function human(msg) { return Object.assign(new Error(msg), { human: true }); }

  // UTF-8 o UTF-16 según su marca; si no es UTF-8 válido, Windows-1252 (típico de SRT antiguos).
  async function readText(file) {
    var u = new Uint8Array(await file.arrayBuffer());
    if (u[0] === 0xFF && u[1] === 0xFE) return new TextDecoder("utf-16le").decode(u);
    if (u[0] === 0xFE && u[1] === 0xFF) return new TextDecoder("utf-16be").decode(u);
    try { return new TextDecoder("utf-8", { fatal: true }).decode(u); }
    catch (e) { return new TextDecoder("windows-1252").decode(u); }
  }

  var CUE_TIME = /^\s*(?:(\d+):)?(\d{1,2}):(\d{1,2})[.,](\d{1,3})\s*-->\s*(?:(\d+):)?(\d{1,2}):(\d{1,2})[.,](\d{1,3})(.*)$/;
  function parseCues(text) {
    var isVtt = /^\uFEFF?WEBVTT/.test(text);
    var lines = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").split("\n");
    var ms = function (h, m, s, f) { return ((+(h || 0)) * 60 + (+m)) * 60000 + (+s) * 1000 + (+(f + "00").slice(0, 3)); };
    var cues = [], extras = false;
    for (var i = 0; i < lines.length; i++) {
      if (isVtt && /^(STYLE|REGION)\b/.test(lines[i])) extras = true;
      var m = CUE_TIME.exec(lines[i]);
      if (!m) continue;
      var body = [], j = i + 1;
      for (; j < lines.length; j++) {
        if (isVtt ? !lines[j].trim() : CUE_TIME.test(lines[j])) break;
        body.push(lines[j]);
      }
      if (!isVtt) {
        // En SRT, antes del siguiente tiempo van el número del subtítulo y una línea en blanco.
        if (j < lines.length && body.length && /^\s*\d+\s*$/.test(body[body.length - 1])) body.pop();
        body = body.filter(function (l) { return l.trim(); });
      }
      if (m[9].trim()) extras = true;
      cues.push({ a: ms(m[1], m[2], m[3], m[4]), b: ms(m[5], m[6], m[7], m[8]), text: body.join("\n") });
      i = j - 1;
    }
    return { cues: cues, extras: extras };
  }
  function stamp(n, sep) {
    var p = function (v, l) { v = String(v); while (v.length < l) v = "0" + v; return v; };
    return p(Math.floor(n / 3600000), 2) + ":" + p(Math.floor(n / 60000) % 60, 2) + ":" + p(Math.floor(n / 1000) % 60, 2) + sep + p(n % 1000, 3);
  }

  async function convertSubs(file, out, stage) {
    stage(t("Leyendo los subtítulos…", "Reading the subtitles…"));
    var doc = parseCues(await readText(file)), cues = doc.cues, lost = doc.extras, body;
    if (!cues.length) throw human(t("No se han encontrado subtítulos con tiempos válidos en este archivo.", "No subtitles with valid times were found in this file."));
    if (out === "text/plain") {
      var said = [];
      cues.forEach(function (c) {
        c.text.replace(/\{\\[^}]*\}/g, "").replace(/<v(?:\.[^\s>]*)?\s+([^>]+)>/g, "$1: ").replace(/<\/?[a-z\d][^>]*>/gi, "")
          .replace(/&(lrm|rlm);/g, "").replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&")
          .split("\n").forEach(function (l) { // los subtítulos automáticos repiten la línea anterior
            l = l.replace(/\s+/g, " ").trim();
            if (l && l !== said[said.length - 1]) said.push(l);
          });
      });
      if (!said.length) throw human(t("Este archivo de subtítulos no tiene texto.", "This subtitle file has no text."));
      body = said.join("\r\n") + "\r\n"; lost = false;
    } else if (out === "text/vtt") {
      cues = cues.slice().sort(function (x, y) { return x.a - y.a; }); // WebVTT exige orden de inicio
      body = "WEBVTT\n\n" + cues.map(function (c) {
        var top = /\{\\an[789]\}/.test(c.text);
        var txt = c.text.replace(/\{\\[^}]*\}/g, function (x) { if (!/^\{\\an[1-9]\}$/.test(x)) lost = true; return ""; })
          .replace(/<\/?font\b[^>]*>/gi, function () { lost = true; return ""; })
          .replace(/&(?!(?:amp|lt|gt|nbsp|lrm|rlm|#\d+|#x[\da-f]+);)/gi, "&amp;")
          .replace(/<(\/?)([biu])>/gi, function (x, s, n) { return "\u0001" + s + n.toLowerCase() + "\u0002"; })
          .replace(/</g, "&lt;").replace(/>/g, "&gt;")
          .replace(/\u0001/g, "<").replace(/\u0002/g, ">");
        return stamp(c.a, ".") + " --> " + stamp(c.b, ".") + (top ? " line:0" : "") + "\n" + txt;
      }).join("\n\n") + "\n";
    } else {
      body = cues.map(function (c, i) {
        var txt = c.text.replace(/<(\/?)([biu])(?:\.[^>]*)?>/g, "\u0001$1$2\u0002")
          .replace(/<v(?:\.[^\s>]*)?\s+([^>]+)>/g, "$1: ") // quién habla (transcripciones de Teams)
          .replace(/<\/v>/g, "")
          .replace(/<[^>]*>/g, function () { lost = true; return ""; })
          .replace(/\u0001/g, "<").replace(/\u0002/g, ">")
          .replace(/&(lrm|rlm);/g, "").replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
        return (i + 1) + "\r\n" + stamp(c.a, ",") + " --> " + stamp(c.b, ",") + "\r\n" + txt.replace(/\n/g, "\r\n");
      }).join("\r\n\r\n") + "\r\n";
    }
    return { blob: new Blob([body], { type: out }), type: out,
      info: cues.length + (cues.length === 1 ? t(" subtítulo", " subtitle") : t(" subtítulos", " subtitles")),
      note: lost ? t("se han quitado ajustes de posición o estilo", "position or style settings removed") : "" };
  }

  /* ---------- fuentes web (WOFF y WOFF2) -------------------------------- */
  // WOFF 1: cada tabla va comprimida con zlib; se rehace el índice de la fuente original.
  function unpackWoff(u8) {
    var v = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    var n = v.getUint16(12), tables = [], size = 12 + 16 * n;
    for (var i = 0; i < n; i++) {
      var p = 44 + 20 * i;
      var off = v.getUint32(p + 4), comp = v.getUint32(p + 8), orig = v.getUint32(p + 12);
      if (off + comp > u8.length) throw new Error("woff");
      var data = u8.subarray(off, off + comp);
      if (comp < orig) data = window.pako.inflate(data);
      if (data.length !== orig) throw new Error("woff");
      tables.push({ tag: v.getUint32(p), sum: v.getUint32(p + 16), data: data });
    }
    tables.sort(function (a, b) { return a.tag - b.tag; });
    tables.forEach(function (x) { x.off = size; size += (x.data.length + 3) & ~3; });
    var res = new Uint8Array(size), o = new DataView(res.buffer);
    var pow = Math.floor(Math.log(n) / Math.LN2), range = Math.pow(2, pow) * 16;
    o.setUint32(0, v.getUint32(4)); o.setUint16(4, n); o.setUint16(6, range); o.setUint16(8, pow); o.setUint16(10, n * 16 - range);
    tables.forEach(function (x, k) {
      var q = 12 + 16 * k;
      o.setUint32(q, x.tag); o.setUint32(q + 4, x.sum); o.setUint32(q + 8, x.off); o.setUint32(q + 12, x.data.length);
      res.set(x.data, x.off);
    });
    return res;
  }
  function glyphCount(u8) {
    var v = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), n = v.getUint16(4);
    for (var i = 0; i < n; i++) if (v.getUint32(12 + 16 * i) === 0x6D617870) return v.getUint16(v.getUint32(12 + 16 * i + 8) + 4); // «maxp»
    throw new Error("font");
  }
  var fontSeq = 0;
  async function convertFont(file, stage) {
    var u8 = new Uint8Array(await file.arrayBuffer());
    var tag = String.fromCharCode(u8[0], u8[1], u8[2], u8[3]);
    if (tag === "OTTO" || tag === "true" || tag === "\x00\x01\x00\x00") throw human(t("Este archivo ya es una fuente TTF u OTF: no hay nada que convertir.", "This file is already a TTF or OTF font: there is nothing to convert."));
    if (tag !== "wOF2" && tag !== "wOFF") throw human(t("Este archivo no es una fuente WOFF o WOFF2 válida.", "This file is not a valid WOFF or WOFF2 font."));
    if (String.fromCharCode(u8[4], u8[5], u8[6], u8[7]) === "ttcf") throw human(t("Las colecciones de fuentes no son compatibles.", "Font collections are not supported."));
    stage(t("Preparando el lector de fuentes (solo la primera vez)…", "Loading the font reader (first time only)…"));
    await loadScript(LIB + (tag === "wOF2" ? "woff2-decode.js" : "pako-inflate.min.js"));
    stage(t("Descomprimiendo la fuente…", "Unpacking the font…"));
    await nextFrame();
    var ttf, glyphs;
    try {
      ttf = tag === "wOF2" ? await window.PFWoff2.decompress(u8) : unpackWoff(u8);
      glyphs = glyphCount(ttf);
    } catch (e) { throw human(t("No se ha podido descomprimir esta fuente. Puede estar dañada.", "This font could not be unpacked. The file may be damaged.")); }
    var otf = ttf[0] === 0x4F; // «OTTO»: contornos PostScript
    var fam = "";
    try { // muestra «Aa» con la propia fuente
      var face = new FontFace("pf-font-" + (++fontSeq), ttf.slice().buffer);
      await face.load(); document.fonts.add(face); fam = "pf-font-" + fontSeq;
    } catch (e) { /* sin vista previa */ }
    var type = otf ? "font/otf" : "font/ttf";
    return { blob: new Blob([ttf], { type: type }), type: type, font: fam, info: glyphs + t(" glifos", " glyphs"),
      note: otf ? t("Contornos PostScript: se guarda como OTF", "PostScript outlines: saved as OTF") : "" };
  }

  /* ---------- audio y vídeo (ffmpeg.wasm de un solo hilo) ---------------- */
  var ff = null, ffLog = [], ffStage = null;
  async function getFfmpeg(stage) {
    if (ff) return ff;
    stage(t("Preparando el motor de audio y vídeo (unos 35 MB, solo la primera vez)…", "Loading the audio and video engine (about 35 MB, first time only)…"));
    await loadScript(LIB + "ffmpeg/ffmpeg.js");
    var f = new window.FFmpegWASM.FFmpeg();
    f.on("log", function (e) { ffLog.push(e.message); });
    f.on("progress", function (e) { if (ffStage && e.progress > 0 && e.progress <= 1) ffStage(t("Convirtiendo…", "Converting…") + " " + Math.round(e.progress * 100) + " %"); });
    var base = location.origin + LIB + "ffmpeg/ffmpeg-core";
    try { await f.load({ coreURL: base + ".js?v=" + V, wasmURL: base + ".wasm?v=" + V }); }
    catch (e) { f.terminate(); throw human(t("No se pudo cargar el motor", "The engine could not be loaded")); }
    return (ff = f);
  }
  async function convertMedia(file, out, opts, stage) {
    var f = await getFfmpeg(stage), video = out === "video/mp4", wav = out === "audio/wav", dst = video ? "out.mp4" : wav ? "out.wav" : "out.mp3";
    var src = "in." + ((/\.([a-z0-9]{1,5})$/i.exec(file.name) || [0, "bin"])[1]).toLowerCase();
    var unread = video ? t("No se ha podido leer este vídeo. Puede estar dañado o protegido contra copia.", "This video could not be read. It may be damaged or copy-protected.") :
      t("Este archivo no tiene audio que se pueda leer. Puede estar dañado o protegido contra copia.", "This file has no audio that can be read. It may be damaged or copy-protected.");
    stage(file.size > 200 * 1048576 ? t("Archivo grande: puede tardar varios minutos y quedarse sin memoria…", "Large file: this can take several minutes and may run out of memory…") : t("Convirtiendo…", "Converting…"));
    try {
      await f.writeFile(src, new Uint8Array(await file.arrayBuffer()));
      ffLog = [];
      await f.exec(["-hide_banner", "-i", src]); // solo lee la ficha del archivo
      var info = ffLog.join("\n"), dur = /Duration: (\d+):(\d+):(\d+)/.exec(info), copied = false, args = ["-i", src];
      if (!(video ? /Stream #.*Video:/ : /Stream #.*Audio:/).test(info)) throw human(unread);
      if (video) {
        copied = /Video: h264\b[^\n]*yuvj?420p\b/.test(info);
        args.push("-map", "0:v:0", "-map", "0:a:0?");
        args = args.concat(copied ? ["-c:v", "copy"] : ["-c:v", "libx264", "-preset", "veryfast", "-crf", "21", "-pix_fmt", "yuv420p", "-vf", (/Video:[^\n]*(top|bottom) first/.test(info) ? "yadif," : "") + "scale=trunc(iw/2)*2:trunc(ih/2)*2"]);
        args = args.concat(/Audio: aac\b/.test(info) ? ["-c:a", "copy"] : ["-c:a", "aac", "-b:a", "160k", "-ar", "44100"], ["-movflags", "+faststart"]);
      } else if (wav) args.push("-map", "0:a:0", "-vn", "-c:a", /pcm_s24|\(24 bit\)/.test(info) ? "pcm_s24le" : /pcm_(f32|f64|s32)/.test(info) ? "pcm_f32le" : "pcm_s16le"); // misma calidad que el original
      else args.push("-map", "0:a:0", "-vn", "-c:a", "libmp3lame", "-b:a", (opts.bitrate || 128) + "k", "-ar", /\b48000 Hz/.test(info) ? "48000" : "44100");
      ffStage = stage;
      var code = await f.exec(args.concat(["-y", dst]));
      ffStage = null;
      if (code !== 0) throw human(unread);
      var data = await f.readFile(dst);
      if (data.length < 200) throw human(unread);
      return { blob: new Blob([data], { type: out }), type: out,
        info: dur ? (+dur[1] ? +dur[1] + ":" : "") + (+dur[1] ? dur[2] : +dur[2]) + ":" + dur[3] + (+dur[1] ? " h" : " min") : labelFor(out),
        note: copied ? t("Vídeo original copiado sin recomprimir", "Original video copied without re-encoding") : "" };
    } catch (e) {
      if (e && e.human) throw e;
      if (ff) { ff.terminate(); ff = null; } // sin memoria: el motor queda inservible y se vuelve a cargar
      throw human(t("La conversión se ha quedado sin memoria. Prueba con un archivo más pequeño.", "The conversion ran out of memory. Try a smaller file."));
    } finally {
      ffStage = null;
      if (ff) for (var i = 0; i < 2; i++) try { await ff.deleteFile(i ? dst : src); } catch (e) { /* no existía */ }
    }
  }

  // TTF u OTF → WOFF2 con el compresor de Google.
  async function packFont(file, stage) {
    var u8 = new Uint8Array(await file.arrayBuffer()), tag = String.fromCharCode(u8[0], u8[1], u8[2], u8[3]);
    if (tag === "wOF2" || tag === "wOFF") throw human(t("Este archivo ya es una fuente web: no hay nada que convertir.", "This file is already a web font: there is nothing to convert."));
    if (tag === "ttcf") throw human(t("Las colecciones de fuentes no son compatibles.", "Font collections are not supported."));
    var bad = t("Este archivo no es una fuente TTF u OTF válida.", "This file is not a valid TTF or OTF font.");
    if (tag !== "OTTO" && tag !== "true" && tag !== "\x00\x01\x00\x00") throw human(bad);
    stage(t("Preparando el lector de fuentes (solo la primera vez)…", "Loading the font reader (first time only)…"));
    await loadScript(LIB + "woff2-encode.js");
    stage(t("Comprimiendo la fuente…", "Compressing the font…"));
    await nextFrame();
    var out, glyphs, fam = "";
    try { glyphs = glyphCount(u8); out = await window.PFWoff2c.compress(u8); } catch (e) { throw human(bad); }
    try {
      var face = new FontFace("pf-font-" + (++fontSeq), out.slice().buffer);
      await face.load(); document.fonts.add(face); fam = "pf-font-" + fontSeq;
    } catch (e) { /* sin vista previa */ }
    return { blob: new Blob([out], { type: "font/woff2" }), type: "font/woff2", font: fam, info: glyphs + t(" glifos", " glyphs") };
  }

  async function processFile(card, file, opts, stage) {
    var mode = card.getAttribute("data-mode");
    var fixed = card.getAttribute("data-out");
    if (fixed === "font/ttf") return convertFont(file, stage);
    if (fixed === "font/woff2") return packFont(file, stage);
    if (fixed === "audio/mpeg" || fixed === "video/mp4" || fixed === "audio/wav") return convertMedia(file, fixed, opts, stage);
    if (FILE_OUT[fixed] && fixed !== "application/x-dds") return convertSubs(file, fixed, stage);
    var dec = await decodeAny(file, stage, undefined, opts);
    try {
      // JFIF y JPG son el mismo formato: se conservan los datos y solo cambia la extensión.
      if (card.hasAttribute("data-keep-jpg") && dec.kind === "jpg")
        return { blob: new Blob([file], { type: "image/jpeg" }), w: dec.w, h: dec.h, type: "image/jpeg",
          note: t("Datos JPG originales: sin pérdida de calidad", "Original JPG data kept: no quality loss") };
      stage(t("Convirtiendo…", "Converting…"));
      await nextFrame();
      var out = resolveOut(card, opts, dec.kind);
      if (out === "application/x-dds") {
        await loadScript("/assets/formats.js");
        var pic = drawToCanvas(dec, dec.w, dec.h, null);
        var tex = window.PFFormats.makeDds({ w: dec.w, h: dec.h, rgba: pic.getContext("2d").getImageData(0, 0, dec.w, dec.h).data }, opts.dds);
        pic.width = pic.height = 0;
        return { blob: new Blob([tex.bytes], { type: out }), type: out, info: dec.w + "×" + dec.h + " px · " + tex.kind + " · " + tex.levels + t(" niveles de mipmap", " mipmap levels"),
          note: tex.kind !== "BGRA" && (dec.w % 4 || dec.h % 4) ? t("el ancho o el alto no es múltiplo de 4: algunos juegos la rechazarán", "width or height is not a multiple of 4: some games will reject it") : "" };
      }
      if (out === "image/x-icon") {
        var ico = await makeIco(dec, stage);
        ico.type = out;
        return ico;
      }
      var size = targetSize(dec, opts, mode);
      var bg = null;
      if (out === "image/jpeg") bg = (opts.bg && opts.bg !== "transparent") ? opts.bg : "#ffffff";
      else if (opts.bg && opts.bg !== "transparent" && card.hasAttribute("data-bg-any")) bg = opts.bg;
      var c = drawToCanvas(dec, size.w, size.h, bg);
      var q = out === "image/png" ? undefined : (opts.q || 0.92);
      var blob = await canvasToBlob(c, out, q);
      c.width = c.height = 0;
      var res = { blob: blob, w: size.w, h: size.h, type: out, note: size.note || (dec.approx ? t("PSD sin imagen compuesta: capas aplanadas de forma aproximada", "PSD without composite image: layers flattened approximately") :
        dec.note ? dec.note : dec.pages > 1 ? t("TIFF de varias páginas: se ha convertido la más grande", "Multi-page TIFF: the largest page was converted") : "") };
      // Compresor: si no ganamos nada, devolvemos el original intacto.
      if (mode === "compress" && blob.size >= file.size && size.w === dec.w && size.h === dec.h &&
          ((out === "image/jpeg" && dec.kind === "jpg") || (out === "image/png" && dec.kind === "png") || (out === "image/webp" && dec.kind === "webp"))) {
        res.blob = file; res.kept = true; res.note = t("Ya estaba optimizada: se mantiene el original", "Already optimized: original kept");
      }
      return res;
    } finally { dec.close(); }
  }

  // Tras un resultado: hueco de anuncio y recomendación (si la página tiene).
  function revealAfter(card) {
    $$("[data-ad-after], [data-aff]", card).forEach(function (el) { el.hidden = false; });
  }

  /* ---------- herramienta por lotes (convertir / comprimir / redimensionar) */
  function initBatch(card) {
    var form = $("[data-options]", card);
    var results = $("[data-results]", card);
    var list = $("[data-file-list]", card);
    var bar = $("[data-progress-bar]", card);
    var ptext = $("[data-progress-text]", card);
    var ppct = $("[data-progress-pct]", card);
    var zipBtn = $("[data-zip]", card);
    var rerunBtn = $("[data-rerun]", card);
    var adAfter = $("[data-ad-after]", card);
    var mode = card.getAttribute("data-mode");
    var items = [];
    var running = false;
    var uid = 0;

    wireOptionsUI(form);

    function updateProgress() {
      var total = items.length;
      var done = items.filter(function (i) { return i.status === "done" || i.status === "error"; }).length;
      var ok = items.filter(function (i) { return i.status === "done"; }).length;
      var pct = total ? Math.round(done / total * 100) : 0;
      bar.style.width = pct + "%";
      ppct.textContent = pct + " %";
      ptext.textContent = done < total ? t("Procesando ", "Processing ") + Math.min(done + 1, total) + t(" de ", " of ") + total + "…" :
        ok + t(" de ", " of ") + total + (total === 1 ? t(" archivo listo", " file ready") : t(" archivos listos", " files ready"));
      if (zipBtn) {
        zipBtn.hidden = ok < 2;
        zipBtn.textContent = t("Descargar todo en ZIP (", "Download all as ZIP (") + ok + ")";
      }
      if (done === total && ok > 0) revealAfter(card);
    }

    function rowFor(item) {
      var li = document.createElement("li");
      li.className = "file-row";
      li.setAttribute("data-status", "queued");
      li.innerHTML =
        '<div class="file-thumb"></div>' +
        '<div class="file-info"><p class="file-name"></p><p class="file-meta">' + t("En cola", "Queued") + '</p><div class="bar is-indeterminate"><span></span></div></div>' +
        '<div class="file-actions"><a class="btn btn-sm dl" href="#">' + t("Descargar", "Download") + '</a>' +
        '<button type="button" class="icon-btn rm" aria-label="' + t("Quitar archivo", "Remove file") + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>';
      $(".file-name", li).textContent = item.file.name;
      $(".file-name", li).title = item.file.name;
      $(".rm", li).addEventListener("click", function () {
        if (item.status === "working") return;
        if (item.url) URL.revokeObjectURL(item.url);
        items = items.filter(function (i) { return i !== item; });
        li.remove();
        if (!items.length) reset(); else updateProgress();
      });
      $(".dl", li).addEventListener("click", function (e) {
        e.preventDefault();
        if (item.result) saveBlob(item.result.blob, item.outName);
      });
      return li;
    }

    function setRow(item) {
      var li = item.row;
      li.setAttribute("data-status", item.status);
      var meta = $(".file-meta", li);
      if (item.status === "done") {
        var r = item.result;
        var thumb = $(".file-thumb", li);
        thumb.innerHTML = "";
        var a = document.createElement("a");
        a.href = item.url; a.target = "_blank"; a.rel = "noopener";
        a.title = t("Ver a tamaño completo", "View full size");
        if (FILE_OUT[r.type]) {
          var tag = document.createElement("span");
          tag.textContent = r.font ? "Aa" : labelFor(r.type);
          tag.style.cssText = r.font ? "font:28px '" + r.font + "'" : "font-weight:700;font-size:.85rem";
          thumb.appendChild(tag);
        } else {
          var img = document.createElement("img");
          img.alt = t("Vista previa de ", "Preview of ") + item.outName; img.src = item.url; img.loading = "lazy";
          a.appendChild(img); thumb.appendChild(a);
        }
        var html = fmtBytes(item.file.size) + " → <b>" + fmtBytes(r.blob.size) + "</b> · " + (r.info || r.w + "×" + r.h + " px");
        if (mode === "compress" && !r.kept) {
          var saved = Math.round((1 - r.blob.size / item.file.size) * 100);
          html += saved > 0 ? ' <span class="saving">−' + saved + " %</span>" : ' <span class="saving">+' + (-saved) + " %</span>";
        }
        meta.innerHTML = html;
        if (r.note) { var n = document.createElement("span"); n.textContent = " · " + r.note; meta.appendChild(n); }
        var dl = $(".dl", li);
        dl.textContent = t("Descargar ", "Download ") + labelFor(r.type);
        dl.href = item.url; dl.setAttribute("download", item.outName);
      } else if (item.status === "error") {
        meta.textContent = item.error;
      }
    }

    function uniqueName(name) {
      var used = {};
      items.forEach(function (i) { if (i.outName && i.status === "done") used[i.outName.toLowerCase()] = 1; });
      if (!used[name.toLowerCase()]) return name;
      var b = baseName(name), e = name.slice(b.length), n = 2;
      while (used[(b + "-" + n + e).toLowerCase()]) n++;
      return b + "-" + n + e;
    }

    async function run() {
      if (running) return;
      running = true;
      var opts = readOpts(form);
      try {
        for (;;) {
          var item = items.filter(function (i) { return i.status === "queued"; })[0];
          if (!item) break;
          item.status = "working";
          item.row.setAttribute("data-status", "working");
          var meta = $(".file-meta", item.row);
          var stage = function (t) { meta.textContent = t; };
          updateProgress();
          try {
            var r = await processFile(card, item.file, opts, stage);
            if (item.url) URL.revokeObjectURL(item.url);
            item.result = r;
            item.url = URL.createObjectURL(r.blob);
            item.status = "done";
            item.outName = uniqueName(r.kept ? item.file.name : baseName(item.file.name) + "." + extFor(r.type));
          } catch (e) {
            console.error("[pasafoto]", e);
            item.status = "error";
            item.error = e && e.human ? e.message : t("No se ha podido convertir este archivo. Comprueba que es una imagen válida.", "This file could not be converted. Check that it is a valid image.");
          }
          setRow(item);
          updateProgress();
          await nextFrame();
        }
      } finally { running = false; }
    }

    function addFiles(fileList) {
      var files = Array.prototype.slice.call(fileList || []);
      if (!files.length) return;
      results.hidden = false;
      card.classList.add("is-compact");
      if (rerunBtn) rerunBtn.hidden = true;
      files.forEach(function (f) {
        var item = { id: ++uid, file: f, status: "queued" };
        item.row = rowFor(item);
        items.push(item);
        list.appendChild(item.row);
      });
      updateProgress();
      run();
    }

    function reset() {
      items.forEach(function (i) { if (i.url) URL.revokeObjectURL(i.url); });
      items = [];
      list.innerHTML = "";
      results.hidden = true;
      card.classList.remove("is-compact");
      $$("[data-ad-after], [data-aff]", card).forEach(function (el) { el.hidden = true; });
    }

    if (zipBtn) zipBtn.addEventListener("click", async function () {
      var done = items.filter(function (i) { return i.status === "done"; });
      if (!done.length) return;
      var label = zipBtn.textContent;
      zipBtn.disabled = true;
      zipBtn.textContent = t("Preparando ZIP…", "Preparing ZIP…");
      try {
        await loadScript(LIB + "jszip.min.js");
        var zip = new window.JSZip();
        done.forEach(function (i) { zip.file(i.outName, i.result.blob); });
        var blob = await zip.generateAsync({ type: "blob", compression: "STORE" }, function (m) {
          zipBtn.textContent = t("Preparando ZIP… ", "Preparing ZIP… ") + Math.round(m.percent) + " %";
        });
        saveBlob(blob, card.getAttribute("data-zipname") || "pasafoto.zip");
      } catch (e) {
        console.error("[pasafoto]", e);
        toast(t("No se ha podido crear el ZIP. Descarga los archivos uno a uno.", "The ZIP could not be created. Download the files one by one."));
      } finally {
        zipBtn.disabled = false;
        zipBtn.textContent = label;
      }
    });

    if (rerunBtn) rerunBtn.addEventListener("click", function () {
      rerunBtn.hidden = true;
      items.forEach(function (i) {
        if (i.status === "done" || i.status === "error") {
          i.status = "queued";
          i.row.setAttribute("data-status", "queued");
          $(".file-meta", i.row).textContent = t("En cola", "Queued");
          i.outName = null;
        }
      });
      updateProgress();
      run();
    });
    if (form) form.addEventListener("change", function () {
      if (rerunBtn && items.some(function (i) { return i.status === "done" || i.status === "error"; })) rerunBtn.hidden = false;
    });
    $("[data-clear]", card).addEventListener("click", reset);

    return addFiles;
  }

  /* ---------- imágenes a PDF ------------------------------------------ */
  function initPdf(card) {
    var form = $("[data-options]", card);
    var results = $("[data-results]", card);
    var list = $("[data-file-list]", card);
    var makeBtn = $("[data-make-pdf]", card);
    var status = $("[data-pdf-status]", card);
    var bar = $("[data-progress-bar]", card);
    var adAfter = $("[data-ad-after]", card);
    var items = [];
    var busy = false;
    wireOptionsUI(form);

    function count(list) { return list.reduce(function (n, i) { return n + (i.bad ? 0 : i.pages || 1); }, 0); }
    function renumber() {
      $$(".file-row", list).forEach(function (li, i) { $(".pdf-num", li).textContent = i + 1; });
      makeBtn.textContent = t("Crear PDF (", "Create PDF (") + count(items) + (count(items) === 1 ? t(" página)", " page)") : t(" páginas)", " pages)"));
      makeBtn.disabled = !items.length;
    }
    function move(item, dir) {
      var i = items.indexOf(item), j = i + dir;
      if (j < 0 || j >= items.length) return;
      items.splice(i, 1); items.splice(j, 0, item);
      if (dir < 0) list.insertBefore(item.row, items[j + 1].row);
      else list.insertBefore(item.row, items[j - 1].row.nextSibling);
      renumber();
    }
    function addFiles(fileList) {
      var files = Array.prototype.slice.call(fileList || []);
      if (!files.length) return;
      results.hidden = false;
      card.classList.add("is-compact");
      files.forEach(function (f) {
        var item = { file: f };
        var li = document.createElement("li");
        li.className = "file-row";
        li.setAttribute("data-status", "done");
        li.innerHTML = '<div class="pdf-num"></div><div class="file-thumb"></div>' +
          '<div class="file-info"><p class="file-name"></p><p class="file-meta"></p></div>' +
          '<div class="file-actions">' +
          '<button type="button" class="icon-btn up" aria-label="' + t("Subir", "Move up") + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button>' +
          '<button type="button" class="icon-btn down" aria-label="' + t("Bajar", "Move down") + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12l7 7 7-7"/></svg></button>' +
          '<button type="button" class="icon-btn rm" aria-label="' + t("Quitar", "Remove") + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>';
        $(".file-name", li).textContent = f.name;
        $(".file-meta", li).textContent = fmtBytes(f.size);
        $(".up", li).addEventListener("click", function () { move(item, -1); });
        $(".down", li).addEventListener("click", function () { move(item, 1); });
        $(".rm", li).addEventListener("click", function () {
          if (busy) return;
          items.splice(items.indexOf(item), 1); li.remove();
          if (item.thumb) URL.revokeObjectURL(item.thumb);
          if (!items.length) { results.hidden = true; card.classList.remove("is-compact"); }
          renumber();
        });
        item.row = li;
        items.push(item);
        list.appendChild(li);
        // miniatura
        decodeAny(f, function () {}, 0).then(function (dec) {
          item.pages = dec.kind === "tiff" && dec.pages || 1;
          renumber();
          var s = fitPixels(Math.min(160, dec.w), Math.min(160, dec.w) * dec.h / dec.w);
          var c = drawToCanvas(dec, s.w, s.h, "#ffffff");
          dec.close();
          $(".file-meta", li).textContent = fmtBytes(f.size) + " · " + dec.w + "×" + dec.h + " px" + (item.pages > 1 ? " · " + item.pages + t(" páginas", " pages") : "");
          return canvasToBlob(c, "image/jpeg", 0.7);
        }).then(function (b) {
          item.thumb = URL.createObjectURL(b);
          var img = document.createElement("img"); img.alt = ""; img.src = item.thumb;
          $(".file-thumb", li).appendChild(img);
        }).catch(function (e) {
          $(".file-meta", li).textContent = e && e.human ? e.message : t("No se puede leer esta imagen", "This image cannot be read");
          item.bad = true;
        });
      });
      renumber();
    }
    makeBtn.addEventListener("click", async function () {
      if (busy || !items.length) return;
      busy = true;
      makeBtn.disabled = true;
      var opts = readOpts(form);
      var q = opts.q || 0.85;
      try {
        status.textContent = t("Preparando el generador de PDF…", "Loading the PDF generator…");
        await loadScript(LIB + "jspdf.umd.min.js");
        var JsPDF = window.jspdf.jsPDF;
        var doc = null;
        var good = items.filter(function (i) { return !i.bad; });
        var sizes = { a4: [210, 297], letter: [215.9, 279.4] };
        var todo = [];
        good.forEach(function (i) { for (var k = 0; k < (i.pages || 1); k++) todo.push({ file: i.file, page: k }); });
        for (var n = 0; n < todo.length; n++) {
          status.textContent = t("Añadiendo página ", "Adding page ") + (n + 1) + t(" de ", " of ") + todo.length + "…";
          bar.style.width = Math.round(n / todo.length * 100) + "%";
          await nextFrame();
          var dec = await decodeAny(todo[n].file, function () {}, todo[n].page);
          var land = dec.w > dec.h;
          var pw, ph, m = opts.margin || 0;
          if (opts.page === "fit") { pw = dec.w * 25.4 / 96 + 2 * m; ph = dec.h * 25.4 / 96 + 2 * m; }
          else {
            var base = sizes[opts.page] || sizes.a4;
            var o = opts.orient === "auto" ? (land ? "l" : "p") : opts.orient;
            pw = o === "l" ? base[1] : base[0]; ph = o === "l" ? base[0] : base[1];
          }
          var aw = pw - 2 * m, ah = ph - 2 * m;
          var f = Math.min(aw / dec.w, ah / dec.h);
          var iw = dec.w * f, ih = dec.h * f;
          // Resolución de incrustado: ~300 ppp del tamaño impreso, sin superar el original.
          var px = Math.min(1, (iw / 25.4 * 300) / dec.w);
          var s = fitPixels(dec.w * px, dec.h * px);
          var c = drawToCanvas(dec, s.w, s.h, "#ffffff");
          dec.close();
          var data = c.toDataURL("image/jpeg", q);
          c.width = c.height = 0;
          var orient = pw > ph ? "l" : "p";
          if (!doc) doc = new JsPDF({ unit: "mm", format: [pw, ph], orientation: orient, compress: true });
          else doc.addPage([pw, ph], orient);
          doc.addImage(data, "JPEG", (pw - iw) / 2, (ph - ih) / 2, iw, ih, undefined, "FAST");
        }
        if (!doc) throw Object.assign(new Error(t("Ninguna imagen se ha podido leer.", "None of the images could be read.")), { human: true });
        bar.style.width = "100%";
        var blob = doc.output("blob");
        var name = (good.length === 1 ? baseName(good[0].file.name) : t("imagenes-pasafoto", "images-pasafoto")) + ".pdf";
        saveBlob(blob, name);
        status.innerHTML = "";
        var a = document.createElement("a");
        a.className = "btn btn-ghost btn-sm"; a.href = URL.createObjectURL(blob); a.download = name;
        a.textContent = t("Volver a descargar ", "Download again ") + name + " (" + fmtBytes(blob.size) + ")";
        status.appendChild(document.createTextNode(t("✓ PDF creado con ", "✓ PDF created with ") + todo.length + (todo.length === 1 ? t(" página. ", " page. ") : t(" páginas. ", " pages. "))));
        status.appendChild(a);
        revealAfter(card);
      } catch (e) {
        console.error("[pasafoto]", e);
        status.textContent = e && e.human ? e.message : t("No se ha podido crear el PDF. Prueba con menos imágenes o más pequeñas.", "The PDF could not be created. Try fewer or smaller images.");
      } finally {
        busy = false;
        makeBtn.disabled = !items.length;
      }
    });
    $("[data-clear]", card).addEventListener("click", function () {
      items.forEach(function (i) { if (i.thumb) URL.revokeObjectURL(i.thumb); });
      items = []; list.innerHTML = ""; status.textContent = ""; bar.style.width = "0";
      results.hidden = true; card.classList.remove("is-compact");
      $$("[data-ad-after], [data-aff]", card).forEach(function (el) { el.hidden = true; });
      renumber();
    });
    return addFiles;
  }

  /* ---------- paleta de colores --------------------------------------- */
  function toHex(c) { return "#" + c.map(function (v) { return ("0" + v.toString(16)).slice(-2); }).join("").toUpperCase(); }
  function lum(c) { return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255; }

  // Corte por la mediana: determinista, rápido y fiel a los colores dominantes.
  function medianCut(px, n) {
    var boxes = [px];
    function stats(b) {
      var mn = [255, 255, 255], mx = [0, 0, 0];
      for (var i = 0; i < b.length; i++) for (var k = 0; k < 3; k++) {
        var v = b[i][k]; if (v < mn[k]) mn[k] = v; if (v > mx[k]) mx[k] = v;
      }
      var r = [mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]];
      var ch = r[0] >= r[1] && r[0] >= r[2] ? 0 : r[1] >= r[2] ? 1 : 2;
      return { ch: ch, range: r[ch] };
    }
    while (boxes.length < n) {
      var best = -1, bi = -1, bst = null;
      for (var i = 0; i < boxes.length; i++) {
        if (boxes[i].length < 2) continue;
        var st = stats(boxes[i]);
        var score = st.range * Math.sqrt(boxes[i].length);
        if (score > best) { best = score; bi = i; bst = st; }
      }
      if (bi < 0 || bst.range === 0) break;
      var box = boxes[bi], ch = bst.ch;
      box.sort(function (a, b) { return a[ch] - b[ch]; });
      var mid = box.length >> 1;
      boxes.splice(bi, 1, box.slice(0, mid), box.slice(mid));
    }
    var total = px.length;
    return boxes.filter(function (b) { return b.length; }).map(function (b) {
      var s = [0, 0, 0];
      for (var i = 0; i < b.length; i++) { s[0] += b[i][0]; s[1] += b[i][1]; s[2] += b[i][2]; }
      return { rgb: [Math.round(s[0] / b.length), Math.round(s[1] / b.length), Math.round(s[2] / b.length)], share: b.length / total };
    }).sort(function (a, b) { return b.share - a.share; });
  }

  function initPalette(card) {
    var form = $("[data-options]", card);
    var results = $("[data-results]", card);
    var view = $("[data-palette-canvas]", card);
    var grid = $("[data-swatches]", card);
    var picked = $("[data-picked]", card);
    var adAfter = $("[data-ad-after]", card);
    var pixels = null;
    var colors = [];
    wireOptionsUI(form);

    function render() {
      if (!pixels) return;
      var n = Number(form.elements.colors.value) || 6;
      colors = medianCut(pixels.slice(), n);
      grid.innerHTML = "";
      colors.forEach(function (c) {
        var hex = toHex(c.rgb);
        var b = document.createElement("button");
        b.type = "button"; b.className = "swatch";
        b.setAttribute("aria-label", t("Copiar ", "Copy ") + hex);
        b.innerHTML = '<span class="swatch-color"></span><span class="swatch-info"><span class="swatch-hex"></span><br><span class="swatch-rgb"></span></span>';
        var sc = $(".swatch-color", b);
        sc.style.background = hex;
        sc.style.color = lum(c.rgb) > 0.6 ? "#111" : "#fff";
        sc.textContent = Math.max(1, Math.round(c.share * 100)) + " %";
        $(".swatch-hex", b).textContent = hex;
        $(".swatch-rgb", b).textContent = "rgb(" + c.rgb.join(", ") + ")";
        b.addEventListener("click", function () { copyText(hex); });
        grid.appendChild(b);
      });
    }

    async function load(fileList) {
      var f = fileList && fileList[0];
      if (!f) return;
      results.hidden = false;
      card.classList.add("is-compact");
      grid.innerHTML = '<p class="opt-note">' + t("Analizando la imagen…", "Analyzing the image…") + '</p>';
      try {
        var dec = await decodeAny(f, function (t) { grid.innerHTML = '<p class="opt-note"></p>'; grid.firstChild.textContent = t; });
        var s = fitPixels(Math.min(1000, dec.w), Math.min(1000, dec.w) * dec.h / dec.w);
        var c = drawToCanvas(dec, s.w, s.h, null);
        view.width = c.width; view.height = c.height;
        var vctx = view.getContext("2d", { willReadFrequently: true });
        vctx.clearRect(0, 0, view.width, view.height);
        vctx.drawImage(c, 0, 0);
        var ss = fitPixels(Math.min(180, dec.w), Math.min(180, dec.w) * dec.h / dec.w);
        var small = drawToCanvas(dec, ss.w, ss.h, null);
        dec.close();
        var d = small.getContext("2d").getImageData(0, 0, small.width, small.height).data;
        pixels = [];
        for (var i = 0; i < d.length; i += 4) if (d[i + 3] > 125) pixels.push([d[i], d[i + 1], d[i + 2]]);
        if (!pixels.length) throw Object.assign(new Error(t("La imagen es totalmente transparente.", "The image is fully transparent.")), { human: true });
        render();
        revealAfter(card);
      } catch (e) {
        console.error("[pasafoto]", e);
        pixels = null;
        grid.innerHTML = '<p class="notice"></p>';
        grid.firstChild.textContent = e && e.human ? e.message : t("No se ha podido analizar esta imagen.", "This image could not be analyzed.");
      }
    }

    form.addEventListener("input", render);
    view.addEventListener("click", function (e) {
      var r = view.getBoundingClientRect();
      var x = Math.floor((e.clientX - r.left) * view.width / r.width);
      var y = Math.floor((e.clientY - r.top) * view.height / r.height);
      var p = view.getContext("2d").getImageData(x, y, 1, 1).data;
      var hex = toHex([p[0], p[1], p[2]]);
      picked.innerHTML = '<i></i><span></span><button type="button" class="btn btn-ghost btn-sm">' + t("Copiar", "Copy") + '</button>';
      $("i", picked).style.background = hex;
      $("span", picked).textContent = hex + " · rgb(" + p[0] + ", " + p[1] + ", " + p[2] + ")";
      $("button", picked).addEventListener("click", function () { copyText(hex); });
      copyText(hex);
    });
    $("[data-copy-hex]", card).addEventListener("click", function () {
      if (colors.length) copyText(colors.map(function (c) { return toHex(c.rgb); }).join(", "));
    });
    $("[data-copy-css]", card).addEventListener("click", function () {
      if (!colors.length) return;
      copyText(":root {\n" + colors.map(function (c, i) { return "  --color-" + (i + 1) + ": " + toHex(c.rgb) + ";"; }).join("\n") + "\n}");
    });
    $("[data-dl-palette]", card).addEventListener("click", function () {
      if (!colors.length) return;
      var W = 1200, H = 420, cw = W / colors.length;
      var c = document.createElement("canvas"); c.width = W; c.height = H;
      var ctx = c.getContext("2d");
      ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, H);
      colors.forEach(function (col, i) {
        var hex = toHex(col.rgb);
        ctx.fillStyle = hex; ctx.fillRect(i * cw, 0, Math.ceil(cw), 330);
        ctx.fillStyle = "#121722"; ctx.font = "600 26px system-ui, sans-serif"; ctx.textAlign = "center";
        ctx.fillText(hex, i * cw + cw / 2, 382);
      });
      canvasToBlob(c, "image/png").then(function (b) { saveBlob(b, t("paleta-de-colores.png", "color-palette.png")); });
    });
    $("[data-clear]", card).addEventListener("click", function () {
      pixels = null; colors = []; grid.innerHTML = ""; picked.innerHTML = "";
      results.hidden = true; card.classList.remove("is-compact");
      $$("[data-ad-after], [data-aff]", card).forEach(function (el) { el.hidden = true; });
    });
    return load;
  }

  /* ---------- zona de soltar + pegar ---------------------------------- */
  function initTool(card) {
    var mode = card.getAttribute("data-mode");
    var add = mode === "pdf" ? initPdf(card) : mode === "palette" ? initPalette(card) : initBatch(card);
    var dz = $("[data-dropzone]", card);
    var input = $("input[type=file]", dz);
    input.addEventListener("change", function () { add(input.files); input.value = ""; });
    ["dragenter", "dragover"].forEach(function (ev) {
      dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.add("is-over"); });
    });
    ["dragleave", "dragend"].forEach(function (ev) {
      dz.addEventListener(ev, function () { dz.classList.remove("is-over"); });
    });
    dz.addEventListener("drop", function (e) {
      e.preventDefault(); dz.classList.remove("is-over");
      if (e.dataTransfer && e.dataTransfer.files.length) add(e.dataTransfer.files);
    });
    // Que soltar fuera de la zona no abra la imagen en la pestaña.
    window.addEventListener("dragover", function (e) { e.preventDefault(); });
    window.addEventListener("drop", function (e) {
      e.preventDefault();
      if (e.dataTransfer && e.dataTransfer.files.length) add(e.dataTransfer.files);
    });
    document.addEventListener("paste", function (e) {
      var t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      var files = e.clipboardData && e.clipboardData.files;
      if (files && files.length) { e.preventDefault(); add(files); }
    });
    if (!window.Blob || !window.URL || !document.createElement("canvas").getContext) {
      var n = $("[data-unsupported]", card);
      n.textContent = t("Tu navegador es demasiado antiguo para esta herramienta. Actualízalo o prueba con Chrome, Firefox, Edge o Safari.", "Your browser is too old for this tool. Update it or try Chrome, Firefox, Edge or Safari.");
      n.hidden = false;
    }
  }

  /* ---------- tema claro / oscuro ------------------------------------- */
  function initTheme() {
    var btn = $("[data-theme-toggle]");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var root = document.documentElement;
      var cur = root.getAttribute("data-theme") ||
        (window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      var next = cur === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("pf-theme", next); } catch (e) { /* sin almacenamiento */ }
    });
  }

  /* ---------- consentimiento de cookies (RGPD) ------------------------ */
  // El aviso lo muestra la plataforma certificada de Google (AdSense ›
  // Privacidad y mensajes). «Configurar cookies» reabre ese mismo aviso.
  // Las páginas sin anuncios (legales, contacto, «Sobre») no cargan ese aviso: allí el
  // botón lleva a la portada del idioma, que lo abre al ver #cookies.
  function initConsent() {
    var hasNotice = !!$('script[src*="adsbygoogle.js"]');
    $$("[data-cookie-settings]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!hasNotice) { location.href = $(".brand").getAttribute("href") + "#cookies"; return; }
        window.googlefc = window.googlefc || {};
        window.googlefc.callbackQueue = window.googlefc.callbackQueue || [];
        if (window.googlefc.showRevocationMessage) {
          window.googlefc.callbackQueue.push(window.googlefc.showRevocationMessage);
        } else {
          toast(t("El aviso de cookies aún no está disponible. Inténtalo en unos segundos.", "The cookie notice isn't available yet. Try again in a few seconds."));
        }
      });
    });
    if (hasNotice && location.hash === "#cookies") {
      window.googlefc = window.googlefc || {};
      window.googlefc.callbackQueue = window.googlefc.callbackQueue || [];
      window.googlefc.callbackQueue.push({ CONSENT_API_READY: function () { window.googlefc.showRevocationMessage(); } });
    }
  }

  /* ---------- formulario de contacto (abre el correo del usuario) ----- */
  function initContact() {
    var f = $("[data-contact-form]");
    if (!f) return;
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var to = f.getAttribute("data-to");
      var subject = "[Pasafoto] " + f.elements.asunto.value;
      var body = f.elements.mensaje.value + "\n\n— " + f.elements.nombre.value;
      location.href = "mailto:" + to + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
    });
  }

  /* ---------- selector de idioma: se cierra al pulsar fuera ---------- */
  function initLangMenu() {
    document.addEventListener("click", function (e) {
      $$(".lang-menu[open]").forEach(function (d) { if (!d.contains(e.target)) d.removeAttribute("open"); });
    });
  }

  function boot() {
    safe(initTheme, "tema");
    safe(initLangMenu, "idioma");
    safe(initConsent, "cookies");
    safe(initContact, "contacto");
    $$("[data-tool]").forEach(function (card) { safe(function () { initTool(card); }, "herramienta"); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
