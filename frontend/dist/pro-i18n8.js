/* ============================================================================
   IŞIKLI MÜREKKEP · KAYDA TEMİZ KADRAJ · ÇEVRE IŞIĞI — ÇEVİRİLER
   ----------------------------------------------------------------------------
   Kısa etiketler metin düğümü sözlüğüne (D), uzun açıklamalar eleman düzeyi
   sözlüğe (DEL) girer. Hangi paragrafın hangisine gittiği, pro-i18n.js
   içindeki SELD seçicisine bağlıdır: ".set-row .d" içindekiler DEL'e,
   bölüm altındaki serbest paragraflar tek metin düğümü oldukları için D'ye.
   ========================================================================= */
(function () {
  'use strict';
  function boot() {
    const api = window.proI18n; if (!api) return;
    const D = api.dict, DEL = api.elDict;

    Object.assign(D, {
      /* ------------------------------------------------ IŞIKLI MÜREKKEP */
      'Işıklı Mürekkep': ['Glowing Ink', 'Leuchtende Tinte', 'Encre lumineuse', 'Tinta luminosa'],
      'çizginin kendisi ışır — dışa aktarmaya da yansır': [
        'the stroke itself glows — and it carries into exports',
        'der Strich selbst leuchtet — und das wird mit exportiert',
        'le trait lui-même brille — et cela se retrouve à l’export',
        'el trazo mismo brilla — y eso se refleja al exportar'],
      'Işık çizgiye aittir: kalemi çektiğin yer parlar. Efekt motorun çizgi çizme hattına girdiği için ekranda ne görüyorsan PNG ve PDF çıktılarında da aynısı olur — ekran kaydı alırken gördüğünle dosyaya giden birebir aynıdır. Belgeye hiçbir şey yazılmaz: kaydedilen veri her zaman ham çizgidir, kipi kapattığın an çizimlerin olduğu gibi geri gelir.': [
        'The light belongs to the stroke: wherever you draw, it glows. The effect sits inside the engine’s drawing path, so whatever you see on screen is exactly what lands in PNG and PDF exports — what you record is what you get. Nothing is written into the document: the saved data is always the raw stroke, and the moment you turn the mode off your drawings come back untouched.',
        'Das Licht gehört zum Strich: wo du zeichnest, leuchtet es. Der Effekt liegt im Zeichenpfad der Engine, deshalb landet genau das, was du am Bildschirm siehst, auch in PNG- und PDF-Exporten — die Aufnahme zeigt dasselbe wie die Datei. Ins Dokument wird nichts geschrieben: gespeichert wird immer der rohe Strich, und sobald du den Modus abschaltest, sind deine Zeichnungen unverändert zurück.',
        'La lumière appartient au trait : là où vous dessinez, ça brille. L’effet se trouve dans le chemin de dessin du moteur, donc ce que vous voyez à l’écran est exactement ce qui part dans les exports PNG et PDF — ce que vous enregistrez est ce que vous obtenez. Rien n’est écrit dans le document : les données enregistrées sont toujours le trait brut, et dès que vous coupez le mode, vos dessins reviennent intacts.',
        'La luz pertenece al trazo: donde dibujas, brilla. El efecto está dentro de la ruta de dibujo del motor, así que lo que ves en pantalla es exactamente lo que va a las exportaciones PNG y PDF — lo que grabas es lo que obtienes. No se escribe nada en el documento: los datos guardados son siempre el trazo en bruto, y en cuanto apagas el modo tus dibujos vuelven intactos.'],

      'düz mürekkep': ['plain ink', 'einfache Tinte', 'encre simple', 'tinta lisa'],
      'kendi renginde hale': ['a halo in its own colour', 'Halo in der eigenen Farbe',
        'un halo dans sa propre couleur', 'un halo en su propio color'],
      'Tüp': ['Tube', 'Röhre', 'Tube', 'Tubo'],
      'hale + parlak çekirdek': ['halo + bright core', 'Halo + heller Kern',
        'halo + cœur lumineux', 'halo + núcleo brillante'],
      'RGB Akış': ['RGB Flow', 'RGB-Fluss', 'Flux RVB', 'Flujo RGB'],
      'çizgi boyunca renk': ['colour runs along the stroke', 'Farbe läuft am Strich entlang',
        'la couleur court le long du trait', 'el color recorre el trazo'],
      'Canlı RGB': ['Live RGB', 'Lebendiges RGB', 'RVB vivant', 'RGB vivo'],
      'renk zamanla döner': ['the colour cycles over time', 'die Farbe wandert mit der Zeit',
        'la couleur tourne avec le temps', 'el color gira con el tiempo'],
      'Kromatik': ['Chromatic', 'Chromatisch', 'Chromatique', 'Cromático'],
      'RGB ayrışması': ['RGB fringing', 'RGB-Aufspaltung', 'aberration RVB', 'aberración RGB'],
      'Çift Hat': ['Double Line', 'Doppellinie', 'Double trait', 'Doble trazo'],
      'koyu çekirdek, parlak dış': ['dark core, bright outline', 'dunkler Kern, heller Rand',
        'cœur sombre, contour clair', 'núcleo oscuro, contorno claro'],

      '✨ Parlaklık': ['✨ Brightness', '✨ Helligkeit', '✨ Luminosité', '✨ Brillo'],
      '🤍 Çekirdek': ['🤍 Core', '🤍 Kern', '🤍 Cœur', '🤍 Núcleo'],
      '⏱️ Dönüş Hızı': ['⏱️ Cycle Speed', '⏱️ Umlaufgeschwindigkeit',
        '⏱️ Vitesse de rotation', '⏱️ Velocidad de giro'],
      '🖍️ Fosforluya da uygula': ['🖍️ Apply to the highlighter too',
        '🖍️ Auch auf den Textmarker anwenden', '🖍️ Appliquer aussi au surligneur',
        '🖍️ Aplicar también al resaltador'],
      'Işıklı mürekkep kapalı': ['Glowing ink off', 'Leuchtende Tinte aus',
        'Encre lumineuse désactivée', 'Tinta luminosa desactivada'],

      /* Üst çubuk düğmesi ve hızlı panel */
      'çizginin kendisi ışır': ['the stroke itself glows', 'der Strich selbst leuchtet',
        'le trait lui-même brille', 'el trazo mismo brilla'],
      'Parlaklık': ['Brightness', 'Helligkeit', 'Luminosité', 'Brillo'],
      'Tüm ayarlar →': ['All settings →', 'Alle Einstellungen →',
        'Tous les réglages →', 'Todos los ajustes →'],

      /* -------------------------------------------- KAYDA TEMİZ KADRAJ */
      '🎥 Çizerken Kılavuzları Gizle': ['🎥 Hide Guides While Drawing',
        '🎥 Hilfslinien beim Zeichnen ausblenden',
        '🎥 Masquer les repères pendant le dessin',
        '🎥 Ocultar guías al dibujar'],
      'Kenar çizgisi': ['Frame outline', 'Rahmenlinie', 'Contour du cadre', 'Borde del encuadre'],

      /* --------------------------------------------------- ÇEVRE IŞIĞI */
      'Çevre Işığı (RGB)': ['Ambient Light (RGB)', 'Umgebungslicht (RGB)',
        'Lumière d’ambiance (RVB)', 'Luz ambiental (RGB)'],
      'ekranın kenarında ambiyans — çizgiye dokunmaz': [
        'ambience at the screen edge — it never touches the stroke',
        'Ambiente am Bildschirmrand — der Strich bleibt unberührt',
        'ambiance au bord de l’écran — sans toucher au trait',
        'ambiente en el borde de la pantalla — no toca el trazo'],
      'Çizgilerin kendisi ışısın istiyorsan aradığın yer burası değil: Kalem Ayarları › Işıklı Mürekkep. Oradaki efektler mürekkebe işler ve PNG/PDF çıktılarına da yansır; bu bölüm yalnız ekran kenarını boyar.': [
        'If you want the strokes themselves to glow, this is not the place: look under Pen Settings › Glowing Ink. Those effects go into the ink itself and carry into PNG and PDF exports; this section only paints the screen edge.',
        'Wenn die Striche selbst leuchten sollen, bist du hier falsch: schau unter Stift-Einstellungen › Leuchtende Tinte. Jene Effekte gehen in die Tinte selbst und landen auch in PNG- und PDF-Exporten; dieser Abschnitt färbt nur den Bildschirmrand.',
        'Si vous voulez que les traits eux-mêmes brillent, ce n’est pas ici : voyez Réglages du stylo › Encre lumineuse. Ces effets entrent dans l’encre même et se retrouvent à l’export PNG et PDF ; cette section ne colore que le bord de l’écran.',
        'Si quieres que los trazos mismos brillen, no es aquí: mira en Ajustes del lápiz › Tinta luminosa. Esos efectos entran en la tinta misma y se reflejan en las exportaciones PNG y PDF; esta sección solo pinta el borde de la pantalla.'],
    });

    Object.assign(DEL, {
      'Fosforlu kalem kâğıdı çarparak boyar; üstüne hale eklemek metni okunmaz hâle getirebilir. Bu yüzden fabrika ayarında efektin dışında tutulur.': [
        'The highlighter paints by multiplying onto the page; adding a halo on top can make the text underneath unreadable. That is why it stays outside the effect by default.',
        'Der Textmarker färbt multiplizierend auf die Seite; ein Halo darüber kann den Text darunter unlesbar machen. Deshalb bleibt er standardmäßig außerhalb des Effekts.',
        'Le surligneur peint en multipliant sur la page ; ajouter un halo par-dessus peut rendre le texte illisible. C’est pourquoi il reste hors de l’effet par défaut.',
        'El resaltador pinta multiplicando sobre la página; añadir un halo encima puede volver ilegible el texto. Por eso queda fuera del efecto de fábrica.'],

      'Bu kadraj ekran kaydı için kullanılır ve ekranda duran her çizgi kaydın içine girer. Bu yüzden kalem kâğıda değdiği an bütün kılavuzlar kaybolur; geriye yalnız kadraj dışının karartması kalır — kayda giren tek şey odur ve zaten kadrajı anlatan, istenen görüntüdür. Kalemi kaldırınca kılavuzlar geri gelir.': [
        'This frame is for screen recording, and every line left on screen ends up inside the recording. So the guides disappear the moment the pen touches the page and come back when you lift it — clean while you draw, visible while you compose.',
        'Dieser Rahmen dient der Bildschirmaufnahme, und jede Linie auf dem Bildschirm landet in der Aufnahme. Deshalb verschwinden die Hilfslinien, sobald der Stift die Seite berührt, und kehren beim Abheben zurück — sauber beim Zeichnen, sichtbar beim Einrichten.',
        'Ce cadre sert à l’enregistrement d’écran, et chaque ligne laissée à l’écran se retrouve dans l’enregistrement. Les repères disparaissent donc dès que le stylo touche la page et reviennent quand vous le levez — propre pendant le dessin, visible pendant le cadrage.',
        'Este encuadre es para grabar pantalla, y cada línea que quede en pantalla acaba dentro de la grabación. Por eso las guías desaparecen en cuanto el lápiz toca la página y vuelven al levantarlo — limpio al dibujar, visible al componer.'],

      'Üçte bir kuralı kompozisyonu dengeler. Güvenli alan, platformun kendi arayüzünün (beğeni, açıklama, paylaş) üstüne geleceği bölgeyi gösterir — ölçülmüş yaklaşık değerlerdir, platformlar arayüzünü değiştirebilir. Hepsi fabrika ayarında KAPALIDIR: kadraj kutudan çıktığı gibi kayıt için temizdir.': [
        'The rule of thirds balances the composition. The safe area shows the edges the platform’s own interface (likes, caption, username) covers. Both are OFF by default: out of the box the frame is clean enough to record.',
        'Die Drittelregel balanciert die Komposition. Der sichere Bereich zeigt die Ränder, die die Oberfläche der Plattform (Likes, Bildtext, Nutzername) verdeckt. Beide sind standardmäßig AUS: ab Werk ist der Rahmen aufnahmebereit sauber.',
        'La règle des tiers équilibre la composition. La zone sûre montre les bords que l’interface de la plateforme (mentions j’aime, légende, nom d’utilisateur) recouvre. Les deux sont DÉSACTIVÉS par défaut : tel quel, le cadre est propre pour l’enregistrement.',
        'La regla de los tercios equilibra la composición. El área segura muestra los bordes que cubre la interfaz de la plataforma (me gusta, descripción, nombre de usuario). Ambas están DESACTIVADAS de fábrica: tal cual, el encuadre está limpio para grabar.'],
    });

    api.rules.push(
      [/^%(\d+) — halenin yarıçapı ve gücü$/,
        ['$1 % — the halo’s radius and strength', '$1 % — Radius und Stärke des Halos',
          '$1 % — rayon et force du halo', '$1 % — radio y fuerza del halo']],
      [/^%(\d+) — çekirdeğin açıklığı ve inceliği$/,
        ['$1 % — how light and thin the core is', '$1 % — wie hell und dünn der Kern ist',
          '$1 % — clarté et finesse du cœur', '$1 % — claridad y finura del núcleo']],
      [/^%(\d+) — renk çemberindeki dönüş hızı$/,
        ['$1 % — speed around the colour wheel', '$1 % — Tempo auf dem Farbkreis',
          '$1 % — vitesse sur la roue chromatique', '$1 % — velocidad en la rueda de color']],
      [/^Işıklı Mürekkep — (.+) \(Ctrl\+L\)$/,
        ['Glowing Ink — $1 (Ctrl+L)', 'Leuchtende Tinte — $1 (Strg+L)',
          'Encre lumineuse — $1 (Ctrl+L)', 'Tinta luminosa — $1 (Ctrl+L)']],
      [/^Işıklı mürekkep: (.+)$/,
        ['Glowing ink: $1', 'Leuchtende Tinte: $1', 'Encre lumineuse : $1', 'Tinta luminosa: $1']]
    );
    if (api.reset) api.reset();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 98));
  else setTimeout(boot, 98);
})();
