/* ============================================================================
   ÇEKİM MODLARI ve RGB IŞIKLANDIRMA ÇEVİRİLERİ
   Kısa etiketler metin düğümü sözlüğüne, uzun açıklamalar eleman düzeyi
   sözlüğe girer (gerekçe: pro-i18n.js · walkEl).
   ========================================================================= */
(function () {
  'use strict';
  function boot() {
    const api = window.proI18n; if (!api) return;
    const D = api.dict, DEL = api.elDict;

    Object.assign(D, {
      // -------------------------------------------------- TEMA STÜDYOSU
      'Tema Stüdyosu': ['Theme Studio', 'Theme Studio', 'Studio de thème', 'Estudio de temas'],
      'kendi paletini kur — hazır temalar korunur': [
        'build your own palette — the built-in themes are kept',
        'baue deine eigene Palette — die mitgelieferten Themes bleiben erhalten',
        'composez votre propre palette — les thèmes fournis sont conservés',
        'crea tu propia paleta — los temas incluidos se conservan'],
      '🎛️ Özel Tema': ['🎛️ Custom Theme', '🎛️ Eigenes Theme', '🎛️ Thème personnalisé', '🎛️ Tema personalizado'],
      'Kapalı — yukarıdaki hazır temalar geçerli': [
        'Off — the built-in themes above apply', 'Aus — die obigen mitgelieferten Themes gelten',
        'Désactivé — les thèmes ci-dessus s’appliquent', 'Desactivado — se aplican los temas de arriba'],
      'Açık — renkler senin paletinden geliyor': [
        'On — the colours come from your palette', 'Ein — die Farben kommen aus deiner Palette',
        'Activé — les couleurs viennent de votre palette', 'Activado — los colores vienen de tu paleta'],
      '🎨 Dört Renk': ['🎨 Four Colours', '🎨 Vier Farben', '🎨 Quatre couleurs', '🎨 Cuatro colores'],
      'Vurgu · İkinci vurgu · Zemin · Metin. Gerisi bu dörtlüden türetilir.': [
        'Accent · Second accent · Surface · Text. Everything else is derived from these four.',
        'Akzent · Zweitakzent · Fläche · Text. Alles andere wird daraus abgeleitet.',
        'Accent · Second accent · Fond · Texte. Tout le reste en découle.',
        'Acento · Segundo acento · Fondo · Texto. Todo lo demás se deriva de estos cuatro.'],
      'Vurgu': ['Accent', 'Akzent', 'Accent', 'Acento'],
      'İkinci': ['Second', 'Zweit', 'Second', 'Segundo'],
      'Zemin': ['Surface', 'Fläche', 'Fond', 'Fondo'],
      'Metin': ['Text', 'Text', 'Texte', 'Texto'],
      '🧭 Renk Harmonisi': ['🧭 Colour Harmony', '🧭 Farbharmonie', '🧭 Harmonie des couleurs', '🧭 Armonía de color'],
      'Tamamlayıcı': ['Complementary', 'Komplementär', 'Complémentaire', 'Complementario'],
      'Analog': ['Analogous', 'Analog', 'Analogue', 'Análogo'],
      'Üçlü': ['Triadic', 'Triadisch', 'Triadique', 'Triádico'],
      'Bölünmüş': ['Split', 'Geteilt', 'Divisé', 'Dividido'],
      '📶 Derinlik': ['📶 Depth', '📶 Tiefe', '📶 Profondeur', '📶 Profundidad'],
      '🫧 Yumuşaklık': ['🫧 Softness', '🫧 Weichheit', '🫧 Douceur', '🫧 Suavidad'],
      '✅ Okunabilirlik': ['✅ Readability', '✅ Lesbarkeit', '✅ Lisibilité', '✅ Legibilidad'],
      'Gövde metni': ['Body text', 'Fließtext', 'Texte courant', 'Texto principal'],
      'İkincil metin': ['Secondary text', 'Sekundärtext', 'Texte secondaire', 'Texto secundario'],
      'Vurgu üstü yazı': ['Text on accent', 'Text auf Akzent', 'Texte sur l’accent', 'Texto sobre el acento'],
      'Zayıf': ['Weak', 'Schwach', 'Faible', 'Débil'],
      '⚡ Okunur yap': ['⚡ Make readable', '⚡ Lesbar machen', '⚡ Rendre lisible', '⚡ Hacer legible'],
      '💾 Temalarım': ['💾 My Themes', '💾 Meine Themes', '💾 Mes thèmes', '💾 Mis temas'],
      'Henüz kayıtlı tema yok.': ['No saved themes yet.', 'Noch keine gespeicherten Themes.',
        'Aucun thème enregistré pour l’instant.', 'Aún no hay temas guardados.'],
      'Tema adı': ['Theme name', 'Theme-Name', 'Nom du thème', 'Nombre del tema'],
      'Kaydet': ['Save', 'Speichern', 'Enregistrer', 'Guardar'],
      '🔗 Tema Kodu': ['🔗 Theme Code', '🔗 Theme-Code', '🔗 Code du thème', '🔗 Código del tema'],
      'Kopyala': ['Copy', 'Kopieren', 'Copier', 'Copiar'],
      'Uygula': ['Apply', 'Anwenden', 'Appliquer', 'Aplicar'],
      'Sıfırla': ['Reset', 'Zurücksetzen', 'Réinitialiser', 'Restablecer'],
      'WCAG 2.1 bağıntı oranı.': ['WCAG 2.1 contrast ratio.', 'WCAG-2.1-Kontrastverhältnis.',
        'Rapport de contraste WCAG 2.1.', 'Relación de contraste WCAG 2.1.'],
      'gövde metni için alt sınır (4.5:1),': [
        'is the floor for body text (4.5:1),', 'ist die Untergrenze für Fließtext (4,5:1),',
        'est le minimum pour le texte courant (4,5:1),', 'es el mínimo para el texto principal (4,5:1),'],
      'en iyi okunurluk (7:1). Zayıf çıkan bir çift varsa metni ya da zemini biraz daha ayırmak gerekir.': [
        'is the best readability (7:1). If a pair comes out weak, the text and the surface need to be pulled a little further apart.',
        'ist die beste Lesbarkeit (7:1). Fällt ein Paar schwach aus, müssen Text und Fläche etwas weiter auseinander.',
        'correspond à la meilleure lisibilité (7:1). Si une paire est faible, il faut écarter un peu plus le texte et le fond.',
        'es la mejor legibilidad (7:1). Si un par sale débil, hay que separar un poco más el texto y el fondo.'],
      // ----------------------------------------------------- ÇEKİM MODLARI
      'Çekim Modları': ['Capture Modes', 'Aufnahmemodi', 'Modes de cadrage', 'Modos de encuadre'],
      'kadrajı çizerken gör — tuvale çizilmez': [
        'see the frame while you draw — never drawn onto the canvas',
        'den Bildausschnitt beim Zeichnen sehen — wird nie auf die Leinwand gezeichnet',
        'voir le cadrage pendant le dessin — jamais dessiné sur la toile',
        've el encuadre mientras dibujas — nunca se dibuja en el lienzo'],
      'kadraj yok': ['no frame', 'kein Ausschnitt', 'aucun cadrage', 'sin encuadre'],
      'kendi ölçün': ['your own size', 'eigene Größe', 'votre propre taille', 'tu propio tamaño'],
      'Özel': ['Custom', 'Benutzerdefiniert', 'Personnalisé', 'Personalizado'],
      'Instagram Gönderi': ['Instagram Post', 'Instagram-Beitrag', 'Publication Instagram', 'Publicación de Instagram'],
      'Instagram Dikey': ['Instagram Portrait', 'Instagram Hochformat', 'Instagram portrait', 'Instagram vertical'],
      'Sinema 21:9': ['Cinema 21:9', 'Kino 21:9', 'Cinéma 21:9', 'Cine 21:9'],
      '🌓 Çerçeve Dışını Karart': ['🌓 Dim Outside the Frame', '🌓 Außerhalb abdunkeln',
        '🌓 Assombrir hors cadre', '🌓 Oscurecer fuera del encuadre'],
      '📏 Kılavuzlar': ['📏 Guides', '📏 Hilfslinien', '📏 Repères', '📏 Guías'],
      'Üçte bir': ['Thirds', 'Drittel', 'Tiers', 'Tercios'],
      'Merkez': ['Center', 'Mitte', 'Centre', 'Centro'],
      'Güvenli alan': ['Safe area', 'Sicherer Bereich', 'Zone sûre', 'Zona segura'],
      'Etiket': ['Label', 'Beschriftung', 'Étiquette', 'Etiqueta'],
      '📐 Özel Ölçü': ['📐 Custom Size', '📐 Eigene Größe', '📐 Taille personnalisée', '📐 Tamaño personalizado'],
      'Oranı kilitle': ['Lock the ratio', 'Seitenverhältnis sperren', 'Verrouiller le rapport', 'Bloquear la proporción'],
      '🎯 Kadraj Eylemleri': ['🎯 Frame Actions', '🎯 Ausschnitt-Aktionen', '🎯 Actions de cadrage', '🎯 Acciones de encuadre'],
      'Sığdır': ['Fit', 'Einpassen', 'Ajuster', 'Ajustar'],
      'PNG indir': ['Download PNG', 'PNG herunterladen', 'Télécharger le PNG', 'Descargar PNG'],

      // -------------------------------------------------- RGB IŞIKLANDIRMA
      'RGB Işıklandırma': ['RGB Lighting', 'RGB-Beleuchtung', 'Éclairage RGB', 'Iluminación RGB'],
      'çalışma alanının çevresinde ambiyans ışığı': [
        'ambient light around the work area', 'Umgebungslicht rund um den Arbeitsbereich',
        'lumière d’ambiance autour de la zone de travail', 'luz ambiental alrededor del área de trabajo'],
      'ışık yok': ['no light', 'kein Licht', 'aucune lumière', 'sin luz'],
      'Sabit': ['Static', 'Statisch', 'Fixe', 'Fijo'],
      'tek renk, sakin': ['one color, calm', 'eine Farbe, ruhig', 'une couleur, calme', 'un color, tranquilo'],
      'Nefes': ['Breathe', 'Atmen', 'Respiration', 'Respiración'],
      'parlayıp söner': ['brightens and fades', 'wird heller und verblasst', 's’éclaire puis s’estompe', 'se ilumina y se atenúa'],
      'Dalga': ['Wave', 'Welle', 'Vague', 'Onda'],
      'iki renk süpürme': ['a sweep between two colors', 'ein Verlauf zwischen zwei Farben',
        'un balayage entre deux couleurs', 'un barrido entre dos colores'],
      'Gökkuşağı': ['Rainbow', 'Regenbogen', 'Arc-en-ciel', 'Arcoíris'],
      'renk çemberi': ['the full color wheel', 'der volle Farbkreis', 'la roue chromatique complète', 'la rueda de color completa'],
      'Kalemi İzle': ['Follow the Pen', 'Dem Stift folgen', 'Suivre le stylo', 'Seguir el lápiz'],
      'seçili kalem rengi': ['the selected pen’s color', 'die Farbe des gewählten Stifts',
        'la couleur du stylo sélectionné', 'el color del lápiz seleccionado'],
      'Tepkili': ['Reactive', 'Reaktiv', 'Réactif', 'Reactivo'],
      'çizerken canlanır': ['comes alive as you draw', 'wird beim Zeichnen lebendig',
        's’anime pendant que vous dessinez', 'cobra vida mientras dibujas'],
      '🎨 Işık Rengi': ['🎨 Light Color', '🎨 Lichtfarbe', '🎨 Couleur de la lumière', '🎨 Color de la luz'],
      '💡 Yoğunluk': ['💡 Intensity', '💡 Intensität', '💡 Intensité', '💡 Intensidad'],
      '📐 Yayılma': ['📐 Spread', '📐 Ausbreitung', '📐 Diffusion', '📐 Difusión'],
      '⏱️ Hız': ['⏱️ Speed', '⏱️ Geschwindigkeit', '⏱️ Vitesse', '⏱️ Velocidad'],
      '🗺️ Kapsam': ['🗺️ Scope', '🗺️ Umfang', '🗺️ Portée', '🗺️ Alcance'],
      'Çerçeve': ['Frame', 'Rahmen', 'Cadre', 'Marco'],
      'Paneller': ['Panels', 'Panels', 'Panneaux', 'Paneles'],
      'İkisi': ['Both', 'Beide', 'Les deux', 'Ambos'],
    });

    /* Bu iki paragraf .set-row DIŞINDA duran bağımsız .d bloklarıdır; eleman
       düzeyi seçicisine (SELD) takılmazlar, tek metin düğümü olarak gelirler.
       Bu yüzden hem eleman hem metin sözlüğüne yazılıyorlar. */
    const IKI_PARAGRAF = {
      'Dört renk seçersin; yüzey basamakları, çizgi tonu ve ikincil metin bunlardan tutarlı biçimde türetilir — böylece hangi rengi seçersen seç palet dağılmaz. Her değişiklikte okunabilirlik WCAG bağıntı oranıyla denetlenir. Kapattığın an seçili hazır tema aynen geri gelir; karanlık mod açıkken o öncelikli olur.': [
        'You pick four colours; the surface steps, the line tone and the secondary text are derived from them consistently — so whatever colour you choose, the palette never falls apart. Every change is checked for readability with the WCAG contrast ratio. The moment you switch it off, the selected built-in theme returns exactly as it was; while dark mode is on, dark mode takes priority.',
        'Du wählst vier Farben; die Flächenstufen, der Linienton und der Sekundärtext werden daraus konsistent abgeleitet — welche Farbe du auch wählst, die Palette fällt nie auseinander. Jede Änderung wird mit dem WCAG-Kontrastverhältnis auf Lesbarkeit geprüft. Sobald du es ausschaltest, kehrt das gewählte mitgelieferte Theme unverändert zurück; bei aktivem Dunkelmodus hat dieser Vorrang.',
        'Vous choisissez quatre couleurs ; les paliers de surface, le ton des traits et le texte secondaire en découlent de façon cohérente — quelle que soit la couleur choisie, la palette ne se désagrège jamais. Chaque modification est vérifiée en lisibilité avec le rapport de contraste WCAG. Dès que vous le désactivez, le thème fourni sélectionné revient à l’identique ; lorsque le mode sombre est actif, c’est lui qui prime.',
        'Eliges cuatro colores; los escalones de superficie, el tono de las líneas y el texto secundario se derivan de ellos de forma coherente — elijas el color que elijas, la paleta nunca se descompone. Cada cambio se comprueba en legibilidad con la relación de contraste WCAG. En cuanto lo desactivas, el tema incluido seleccionado vuelve exactamente como estaba; mientras el modo oscuro está activo, este tiene prioridad.'],
      'Beğendiğin paleti adlandırıp sakla; tek dokunuşla geri dön. Kayıtlı temalar bu bilgisayarda tutulur.': [
        'Name a palette you like and keep it; return to it with a single tap. Saved themes are kept on this computer.',
        'Benenne eine Palette, die dir gefällt, und behalte sie; mit einem Tipp kehrst du zurück. Gespeicherte Themes bleiben auf diesem Computer.',
        'Nommez une palette qui vous plaît et conservez-la ; revenez-y d’une seule touche. Les thèmes enregistrés restent sur cet ordinateur.',
        'Ponle nombre a una paleta que te guste y consérvala; vuelve a ella con un solo toque. Los temas guardados se quedan en este ordenador.'],
      'İkinci vurguyu, vurgunun renk çemberindeki konumundan üretir. Tamamlayıcı en yüksek kontrastı, analog en sakin uyumu verir.': [
        'Derives the second accent from where the accent sits on the colour wheel. Complementary gives the highest contrast, analogous the calmest harmony.',
        'Leitet den Zweitakzent aus der Position des Akzents im Farbkreis ab. Komplementär ergibt den höchsten Kontrast, analog die ruhigste Harmonie.',
        'Déduit le second accent de la position de l’accent sur la roue chromatique. Complémentaire donne le contraste le plus fort, analogue l’harmonie la plus douce.',
        'Deriva el segundo acento de la posición del acento en la rueda de color. Complementario da el mayor contraste; análogo, la armonía más tranquila.'],
      'Paletini tek bir kod olarak kopyala, başka bir makinede yapıştır. Kod yalnız renkleri taşır — hiçbir çizim ya da kişisel veri içermez.': [
        'Copy your palette as a single code and paste it on another machine. The code carries only the colours — no drawings and no personal data.',
        'Kopiere deine Palette als einen einzigen Code und füge sie auf einem anderen Rechner ein. Der Code enthält nur die Farben — keine Zeichnungen, keine persönlichen Daten.',
        'Copiez votre palette sous forme d’un seul code et collez-la sur une autre machine. Le code ne transporte que les couleurs — aucun dessin ni donnée personnelle.',
        'Copia tu paleta como un único código y pégalo en otro equipo. El código solo lleva los colores — ningún dibujo ni dato personal.'],
      'Seçtiğin platformun gerçek en-boy oranında bir kadraj çerçevesi çizilir; dışı karartılır. Böylece dikey video için yazarken kenarların kırpılıp kırpılmayacağını çizim anında görürsün. Çerçeve yalnız kılavuzdur: tuvale çizilmez, kayda ve PDF/PNG dışa aktarmaya karışmaz, sunum moduna girince kendiliğinden gizlenir.': [
        'A frame is drawn at the real aspect ratio of the platform you pick, and everything outside it is dimmed. So while writing for a vertical video you can see, as you draw, whether the edges will be cropped. The frame is only a guide: it is never drawn onto the canvas, it does not touch recordings or PDF/PNG exports, and it hides itself when you enter presentation mode.',
        'Es wird ein Rahmen im echten Seitenverhältnis der gewählten Plattform gezeichnet, alles außerhalb wird abgedunkelt. So siehst du beim Schreiben für ein Hochformat-Video schon während des Zeichnens, ob die Ränder beschnitten werden. Der Rahmen ist nur eine Hilfe: Er wird nie auf die Leinwand gezeichnet, berührt weder Aufnahmen noch PDF-/PNG-Exporte und blendet sich im Präsentationsmodus selbst aus.',
        'Un cadre est tracé au rapport d’image réel de la plateforme choisie, et tout ce qui l’entoure est assombri. Ainsi, en écrivant pour une vidéo verticale, vous voyez pendant le dessin si les bords seront rognés. Le cadre n’est qu’un repère : il n’est jamais dessiné sur la toile, n’affecte ni les enregistrements ni les exports PDF/PNG, et se masque de lui-même en mode présentation.',
        'Se dibuja un marco con la proporción real de la plataforma que elijas y todo lo de fuera se oscurece. Así, al escribir para un vídeo vertical, ves mientras dibujas si los bordes se recortarán. El marco es solo una guía: nunca se dibuja en el lienzo, no afecta a las grabaciones ni a las exportaciones PDF/PNG y se oculta solo al entrar en modo presentación.'],
      'Hedef piksel ölçüsü. Oran kilidi açıkken bir kenarı değiştirince diğeri oranı koruyacak şekilde kendiliğinden güncellenir.': [
        'The target pixel size. With the ratio lock on, changing one side updates the other automatically to keep the ratio.',
        'Die Zielgröße in Pixeln. Bei aktiver Seitenverhältnis-Sperre wird die andere Seite automatisch angepasst.',
        'La taille cible en pixels. Avec le verrou de rapport activé, modifier un côté met l’autre à jour automatiquement.',
        'El tamaño objetivo en píxeles. Con el bloqueo de proporción activo, cambiar un lado actualiza el otro automáticamente.'],
      'Üçte bir kuralı kompozisyonu dengeler. Güvenli alan, platformun kendi arayüzünün (beğeni, açıklama, paylaş) üstüne geleceği bölgeyi gösterir — ölçülmüş yaklaşık değerlerdir, platformlar arayüzünü değiştirebilir.': [
        'The rule of thirds balances the composition. The safe area shows where the platform’s own interface (likes, caption, share) will sit on top — these are measured approximations and platforms can change their layout.',
        'Die Drittelregel sorgt für eine ausgewogene Komposition. Der sichere Bereich zeigt, wo die Oberfläche der Plattform (Likes, Beschreibung, Teilen) darüberliegt — gemessene Näherungswerte, Plattformen können ihr Layout ändern.',
        'La règle des tiers équilibre la composition. La zone sûre indique où l’interface de la plateforme (mentions j’aime, légende, partage) viendra se superposer — ce sont des approximations mesurées, les plateformes peuvent changer leur mise en page.',
        'La regla de los tercios equilibra la composición. La zona segura muestra dónde se situará la interfaz de la plataforma (me gusta, descripción, compartir) — son aproximaciones medidas y las plataformas pueden cambiar su diseño.'],
      '“Sığdır” tuvali tam kadraja oturtur. “PNG indir” kadrajı HEDEF çözünürlükte dışa aktarır — ekran görüntüsü değildir, belge o piksel ölçüsüne göre yeniden taranır, yani çizgiler 1080×1920’de de keskin kalır.': [
        '“Fit” seats the canvas exactly into the frame. “Download PNG” exports the frame at the TARGET resolution — it is not a screenshot: the document is re-rasterized at that pixel size, so the strokes stay sharp even at 1080×1920.',
        '„Einpassen“ setzt die Leinwand genau in den Rahmen. „PNG herunterladen“ exportiert den Ausschnitt in der ZIELAUFLÖSUNG — kein Screenshot: Das Dokument wird in dieser Pixelgröße neu gerastert, die Striche bleiben auch bei 1080×1920 scharf.',
        '« Ajuster » place la toile exactement dans le cadre. « Télécharger le PNG » exporte le cadrage à la résolution CIBLE — ce n’est pas une capture d’écran : le document est rematricé à cette taille, les tracés restent nets même en 1080×1920.',
        '«Ajustar» encaja el lienzo exactamente en el marco. «Descargar PNG» exporta el encuadre a la resolución OBJETIVO — no es una captura de pantalla: el documento se vuelve a rasterizar a ese tamaño, así los trazos siguen nítidos incluso a 1080×1920.'],
      'Ekranın kenarlarından içeri doğru yumuşak bir renk taşması. Gece çalışmasında ve video çekiminde tahtayı stüdyo gibi gösterir. Tamamen görsel bir katmandır: tuvale çizilmez, dışa aktarmaya karışmaz ve animasyonlar ekran kartında döndüğü için çizim hızına dokunmaz. Kapalıyken katman tamamen kaldırılır — sıfır maliyet.': [
        'A soft colour bleed inward from the edges of the screen. It makes the board look like a studio for night work and video recording. It is purely a visual layer: never drawn onto the canvas, never part of an export, and because the animations run on the graphics card it does not touch drawing speed. When off, the layer is removed entirely — zero cost.',
        'Ein weicher Farbschimmer von den Bildschirmrändern nach innen. Für Nachtarbeit und Videoaufnahmen wirkt die Tafel wie ein Studio. Eine rein visuelle Schicht: nie auf der Leinwand, nie im Export, und da die Animationen auf der Grafikkarte laufen, bleibt die Zeichengeschwindigkeit unberührt. Ausgeschaltet wird die Schicht vollständig entfernt — null Kosten.',
        'Un léger débordement de couleur depuis les bords de l’écran vers l’intérieur. Le tableau prend des airs de studio pour le travail de nuit et l’enregistrement vidéo. Couche purement visuelle : jamais dessinée sur la toile, jamais dans un export, et comme les animations tournent sur la carte graphique, la vitesse de dessin n’est pas affectée. Désactivée, la couche est entièrement retirée — coût nul.',
        'Un suave derrame de color desde los bordes de la pantalla hacia dentro. Hace que la pizarra parezca un estudio para el trabajo nocturno y la grabación de vídeo. Es una capa puramente visual: nunca se dibuja en el lienzo, nunca entra en una exportación y, como las animaciones corren en la tarjeta gráfica, no afecta a la velocidad de dibujo. Desactivada, la capa se elimina por completo — coste cero.'],
      'Dalga kipinde iki renk arasında süpürme yapılır; diğer kiplerde yalnız birincisi kullanılır. “Kalemi İzle” kipinde renk seçili kalemden gelir.': [
        'In Wave mode it sweeps between two colours; the other modes use only the first. In “Follow the Pen” the colour comes from the selected pen.',
        'Im Wellen-Modus wird zwischen zwei Farben übergeblendet; die anderen Modi nutzen nur die erste. Bei „Dem Stift folgen“ kommt die Farbe vom gewählten Stift.',
        'En mode Vague, un balayage se fait entre deux couleurs ; les autres modes n’utilisent que la première. En « Suivre le stylo », la couleur vient du stylo sélectionné.',
        'En modo Onda se hace un barrido entre dos colores; los demás modos solo usan el primero. En «Seguir el lápiz» el color viene del lápiz seleccionado.'],
      'Yalnız çalışma alanının çevresi mi, yoksa üst panel ve araç rayının kenarları da mı ışısın.': [
        'Whether only the work area glows, or the edges of the top panel and tool rail too.',
        'Ob nur der Arbeitsbereich leuchtet oder auch die Ränder von oberer Leiste und Werkzeugleiste.',
        'Si seule la zone de travail s’illumine, ou aussi les bords du panneau supérieur et de la barre d’outils.',
        'Si solo brilla el área de trabajo, o también los bordes del panel superior y la barra de herramientas.'],
    };
    Object.assign(DEL, IKI_PARAGRAF);
    Object.assign(D, IKI_PARAGRAF);

    /* Değişen sayılar: desen kuralları */
    api.rules.push(
      [/^%(\d+) — kadraj dışı bu oranda koyulaşır$/,
        ['$1% — everything outside the frame darkens by this much',
         '$1 % — außerhalb des Rahmens um so viel dunkler',
         '$1 % — tout hors cadre s’assombrit d’autant',
         '$1 % — todo lo de fuera se oscurece en esa medida']],
      [/^Kapalı — çerçeve dışı karartılmaz$/,
        ['Off — nothing outside the frame is dimmed', 'Aus — außerhalb des Rahmens wird nicht abgedunkelt',
         'Désactivé — rien n’est assombri hors cadre', 'Desactivado — nada se oscurece fuera del marco']],
      [/^%(\d+) — ışığın parlaklığı$/,
        ['$1% — the brightness of the light', '$1 % — die Helligkeit des Lichts',
         '$1 % — la luminosité de la lumière', '$1 % — el brillo de la luz']],
      [/^(\d+) px — kenardan içeri taşma mesafesi$/,
        ['$1 px — how far it bleeds inward from the edge', '$1 px — wie weit es vom Rand nach innen reicht',
         '$1 px — distance de débordement depuis le bord', '$1 px — cuánto se derrama hacia dentro desde el borde']],
      [/^(\d+) puan — yüzeyler arasındaki aydınlık farkı; (.+)$/,
        ['$1 points — the lightness step between surfaces; $2',
         '$1 Punkte — der Helligkeitsabstand zwischen Flächen; $2',
         '$1 points — l’écart de luminosité entre les surfaces ; $2',
         '$1 puntos — el salto de luminosidad entre superficies; $2']],
      [/^%(\d+) — ikincil metnin zemine karışma oranı$/,
        ['$1% — how far the secondary text blends into the surface',
         '$1 % — wie stark der Sekundärtext mit der Fläche verschmilzt',
         '$1 % — à quel point le texte secondaire se fond dans le fond',
         '$1 % — cuánto se funde el texto secundario con el fondo']],
      [/^düz ve sakin$/, ['flat and calm', 'flach und ruhig', 'plat et calme', 'plano y tranquilo']],
      [/^dengeli$/, ['balanced', 'ausgewogen', 'équilibré', 'equilibrado']],
      [/^belirgin katmanlı$/, ['clearly layered', 'deutlich geschichtet', 'nettement étagé', 'claramente estratificado']],
      [/^tam tur ([\d.,]+) sn$/,
        ['full cycle $1 s', 'voller Zyklus $1 s', 'cycle complet $1 s', 'ciclo completo $1 s']]
    );
    if (api.reset) api.reset();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 95));
  else setTimeout(boot, 95);
})();
