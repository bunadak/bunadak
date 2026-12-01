/* ============================================================================
   RGB KALEM · METİN ARACI · ŞEKİL KÜTÜPHANESİ · KISAYOL PANELİ — ÇEVİRİLER
   ========================================================================= */
(function () {
  'use strict';
  function boot() {
    const api = window.proI18n; if (!api) return;
    const D = api.dict, DEL = api.elDict;

    Object.assign(D, {
      /* ------------------------------------------------------ RGB KALEM */
      'RGB Kalem': ['RGB Pen', 'RGB-Stift', 'Stylo RVB', 'Lápiz RGB'],
      'RGB kalem': ['RGB pen', 'RGB-Stift', 'stylo RVB', 'lápiz RGB'],
      'ışık kaleme aittir — kipler üst panelde': [
        'the light belongs to the pen — modes are in the top bar',
        'das Licht gehört zum Stift — die Modi stehen in der oberen Leiste',
        'la lumière appartient au stylo — les modes sont dans la barre du haut',
        'la luz pertenece al lápiz — los modos están en la barra superior'],
      'Sol raydaki RGB Kalem ile çizdiğin her çizgi, çizildiği andaki kipi kendi üzerinde taşır. Normal kalemlerle yazdıkların bundan etkilenmez; RGB ile yazdıkların sonradan kip değiştirsen de çizildikleri gibi kalır. Kip belgeye kaydedilir ve PNG/PDF çıktılarına da aynen gider — ekran kaydı alırken gördüğünle dosyaya giden birebir aynıdır. Aşağıdaki üç değer bütün kipler için ortak ince ayardır.': [
        'Every stroke you draw with the RGB Pen in the left rail carries the mode it was drawn in. What you write with the normal pens is unaffected; what you write with RGB stays as it was drawn even if you change the mode later. The mode is saved into the document and goes into PNG and PDF exports unchanged — what you record is what you get. The three values below are shared fine-tuning for all modes.',
        'Jeder Strich, den du mit dem RGB-Stift aus der linken Leiste ziehst, trägt den Modus, in dem er gezeichnet wurde. Was du mit den normalen Stiften schreibst, bleibt unberührt; was du mit RGB schreibst, bleibt so, wie es gezeichnet wurde, auch wenn du den Modus später änderst. Der Modus wird im Dokument gespeichert und landet unverändert in PNG- und PDF-Exporten — die Aufnahme zeigt dasselbe wie die Datei. Die drei Werte unten sind die gemeinsame Feinabstimmung aller Modi.',
        'Chaque trait tracé avec le stylo RVB de la barre de gauche porte le mode dans lequel il a été tracé. Ce que vous écrivez avec les stylos normaux n’est pas affecté ; ce que vous écrivez en RVB reste tel quel même si vous changez de mode ensuite. Le mode est enregistré dans le document et part tel quel dans les exports PNG et PDF — ce que vous enregistrez est ce que vous obtenez. Les trois valeurs ci-dessous sont le réglage fin commun à tous les modes.',
        'Cada trazo que dibujas con el lápiz RGB de la barra izquierda lleva el modo con el que se dibujó. Lo que escribes con los lápices normales no se ve afectado; lo que escribes con RGB permanece tal como se dibujó aunque cambies el modo después. El modo se guarda en el documento y va sin cambios a las exportaciones PNG y PDF — lo que grabas es lo que obtienes. Los tres valores de abajo son el ajuste fino común a todos los modos.'],

      /* ------------------------------------------------------- İMLEÇ */
      'İmleç': ['Cursor', 'Zeiger', 'Curseur', 'Cursor'],
      'Çizerken fare okunun yerine gerçek bir kalem görünür ve mürekkep tam ucundan çıkar. Kapalıyken uygulamanın kendi imleci kullanılır.': [
        'While you draw, a real pen replaces the mouse arrow and the ink comes out of its very tip. When off, the app’s own cursor is used.',
        'Beim Zeichnen ersetzt ein echter Stift den Mauszeiger und die Tinte kommt genau aus seiner Spitze. Aus: der eigene Zeiger der App wird verwendet.',
        'Pendant le dessin, un vrai stylo remplace la flèche de la souris et l’encre sort exactement de sa pointe. Désactivé : le curseur de l’application est utilisé.',
        'Mientras dibujas, un lápiz real sustituye a la flecha del ratón y la tinta sale justo de su punta. Desactivado: se usa el cursor propio de la aplicación.'],

      /* --------------------------------------------------- METİN ARACI */
      'El Yazısı': ['Handwritten', 'Handschrift', 'Manuscrit', 'Manuscrita'],
      'Düz': ['Plain', 'Schlicht', 'Simple', 'Simple'],
      'Daktilo': ['Typewriter', 'Schreibmaschine', 'Machine à écrire', 'Máquina de escribir'],
      'Sola hizala': ['Align left', 'Linksbündig', 'Aligner à gauche', 'Alinear a la izquierda'],
      'Ortala': ['Center', 'Zentrieren', 'Centrer', 'Centrar'],
      'Sağa hizala': ['Align right', 'Rechtsbündig', 'Aligner à droite', 'Alinear a la derecha'],

      /* ---------------------------------------------- ŞEKİL KÜTÜPHANESİ */
      'Çokgenler': ['Polygons', 'Vielecke', 'Polygones', 'Polígonos'],
      'Daire ve Yay': ['Circles & Arcs', 'Kreise und Bögen', 'Cercles et arcs', 'Círculos y arcos'],
      'Geometri': ['Geometry', 'Geometrie', 'Géométrie', 'Geometría'],
      'Üç Boyut': ['3D', '3D', '3D', '3D'],
      'Eğriler': ['Curves', 'Kurven', 'Courbes', 'Curvas'],
      'Grafik ve Tablo': ['Charts & Tables', 'Diagramme und Tabellen', 'Graphiques et tableaux', 'Gráficos y tablas'],
      'Semboller': ['Symbols', 'Symbole', 'Symboles', 'Símbolos'],
      'Diğer': ['Other', 'Sonstige', 'Autres', 'Otros'],
      'Eşleşen şekil yok.': ['No matching shape.', 'Keine passende Form.',
        'Aucune forme correspondante.', 'Ninguna forma coincide.'],

      /* -------------------------------------------------- KISAYOL PANELİ */
      'Araçlar': ['Tools', 'Werkzeuge', 'Outils', 'Herramientas'],
      'Görünüm': ['View', 'Ansicht', 'Affichage', 'Vista'],
      'Çizim ve Sayfa': ['Drawing & Pages', 'Zeichnung und Seiten', 'Dessin et pages', 'Dibujo y páginas'],
      'Sabit Kombinasyonlar': ['Fixed Combinations', 'Feste Kombinationen',
        'Combinaisons fixes', 'Combinaciones fijas'],
      'değiştirilemez': ['cannot be changed', 'nicht änderbar', 'non modifiable', 'no se puede cambiar'],
      'Eşleşen kısayol yok.': ['No matching shortcut.', 'Keine passende Tastenkombination.',
        'Aucun raccourci correspondant.', 'Ningún atajo coincide.'],
      'Tıkla, yeni tuşa bas': ['Click, then press a new key', 'Klicken, dann neue Taste drücken',
        'Cliquez, puis appuyez sur une touche', 'Haz clic y pulsa una tecla'],

      /* yeni eylem adları */
      'Spot ışığı aç/kapat': ['Toggle spotlight', 'Spotlight ein/aus',
        'Activer/désactiver le projecteur', 'Activar/desactivar el foco'],
      'Gerçek boyut (%100)': ['Actual size (100 %)', 'Originalgröße (100 %)',
        'Taille réelle (100 %)', 'Tamaño real (100 %)'],
      'Yan paneli aç/kapat': ['Toggle side panel', 'Seitenleiste ein/aus',
        'Afficher/masquer le panneau latéral', 'Mostrar/ocultar el panel lateral'],
      'RGB kalem — sıradaki kip': ['RGB pen — next mode', 'RGB-Stift — nächster Modus',
        'Stylo RVB — mode suivant', 'Lápiz RGB — modo siguiente'],
      'Tahtayı temizle': ['Clear the board', 'Tafel leeren', 'Effacer le tableau', 'Vaciar la pizarra'],

      /* sabit kombinasyon açıklamaları */
      'Geri al': ['Undo', 'Rückgängig', 'Annuler', 'Deshacer'],
      'Yinele': ['Redo', 'Wiederholen', 'Rétablir', 'Rehacer'],
      'Tümünü seç': ['Select all', 'Alles auswählen', 'Tout sélectionner', 'Seleccionar todo'],
      'Seçimi çoğalt': ['Duplicate selection', 'Auswahl duplizieren',
        'Dupliquer la sélection', 'Duplicar la selección'],
      'Grupla': ['Group', 'Gruppieren', 'Grouper', 'Agrupar'],
      'Grubu çöz': ['Ungroup', 'Gruppierung aufheben', 'Dissocier', 'Desagrupar'],
      'Komut paleti': ['Command palette', 'Befehlspalette', 'Palette de commandes', 'Paleta de comandos'],
      'Yer imi ekle / kaldır': ['Add / remove bookmark', 'Lesezeichen setzen / entfernen',
        'Ajouter / retirer un signet', 'Añadir / quitar marcador'],
      'Bir öne getir': ['Bring forward', 'Eine Ebene nach vorn', 'Avancer d’un plan', 'Traer adelante'],
      'Bir arkaya gönder': ['Send backward', 'Eine Ebene nach hinten', 'Reculer d’un plan', 'Enviar atrás'],
      'Kalemi incelt': ['Thinner pen', 'Stift dünner', 'Stylo plus fin', 'Lápiz más fino'],
      'Kalemi kalınlaştır': ['Thicker pen', 'Stift dicker', 'Stylo plus épais', 'Lápiz más grueso'],
      'Yakınlaştır / uzaklaştır': ['Zoom in / out', 'Vergrößern / verkleinern',
        'Zoom avant / arrière', 'Acercar / alejar'],
      'Kalem profiline geç': ['Switch to pen profile', 'Zu Stiftprofil wechseln',
        'Passer au profil de stylo', 'Cambiar al perfil de lápiz'],
      'Son iki kalem arasında geç': ['Swap the last two pens', 'Zwischen den letzten zwei Stiften wechseln',
        'Basculer entre les deux derniers stylos', 'Alternar entre los dos últimos lápices'],
      'Yazmaya başla (imlecin olduğu yerde)': ['Start typing (at the cursor)',
        'Mit dem Schreiben beginnen (an der Zeigerposition)',
        'Commencer à écrire (à l’emplacement du curseur)',
        'Empezar a escribir (en el cursor)'],
      'Vazgeç · kutuyu kapat': ['Cancel · close the box', 'Abbrechen · Feld schließen',
        'Annuler · fermer la zone', 'Cancelar · cerrar el cuadro'],
      'Tuvali kaydır': ['Pan the canvas', 'Leinwand verschieben',
        'Déplacer la toile', 'Desplazar el lienzo'],
      'Boşluk (basılı)': ['Space (held)', 'Leertaste (gehalten)',
        'Espace (maintenue)', 'Espacio (mantenido)'],
      'Sağ tuş (basılı)': ['Right button (held)', 'Rechte Taste (gehalten)',
        'Bouton droit (maintenu)', 'Botón derecho (mantenido)'],
      'Seçimi sil': ['Delete selection', 'Auswahl löschen',
        'Supprimer la sélection', 'Eliminar la selección'],
      'Önceki / sonraki sayfa': ['Previous / next page', 'Vorherige / nächste Seite',
        'Page précédente / suivante', 'Página anterior / siguiente'],
      'Önceki / sonraki yer imi': ['Previous / next bookmark', 'Vorheriges / nächstes Lesezeichen',
        'Signet précédent / suivant', 'Marcador anterior / siguiente'],
      'Sunum modu': ['Presentation mode', 'Präsentationsmodus', 'Mode présentation', 'Modo presentación'],
      'Tam ekran': ['Full screen', 'Vollbild', 'Plein écran', 'Pantalla completa'],
      'Hareket halkası': ['Gesture ring', 'Gestenring', 'Anneau de gestes', 'Anillo de gestos'],
      'Lazer işaretçi': ['Laser pointer', 'Laserpointer', 'Pointeur laser', 'Puntero láser'],
    });

    /* Yer tutucular örnek kelime içerir; örnekler de çevrilmeli, bu yüzden
       kalıpla değil tam metinle eşlenir. */
    Object.assign(D, {
      'Şekil ara — üçgen, küp, π': ['Search shapes — triangle, cube, π',
        'Formen suchen — Dreieck, Würfel, π', 'Rechercher — triangle, cube, π',
        'Buscar formas — triángulo, cubo, π'],
      'Kısayol ara — kalem, sayfa, geri al': ['Search shortcuts — pen, page, undo',
        'Kürzel suchen — Stift, Seite, rückgängig',
        'Rechercher un raccourci — stylo, page, annuler',
        'Buscar atajos — lápiz, página, deshacer'],
    });

    /* İmleç boyutu etiketleri — dördü de tek bir kalıpla. */
    api.rules.push(
      [/^(\d+) px — küçük ve net \(fabrika\)$/,
        ['$1 px — small and crisp (factory)', '$1 px — klein und scharf (Werk)',
          '$1 px — petit et net (usine)', '$1 px — pequeño y nítido (fábrica)']],
      [/^(\d+) px — normal$/,
        ['$1 px — normal', '$1 px — normal', '$1 px — normal', '$1 px — normal']],
      [/^(\d+) px — büyük$/,
        ['$1 px — large', '$1 px — groß', '$1 px — grand', '$1 px — grande']],
      [/^(\d+) px — devasa \(video\/sunum için\)$/,
        ['$1 px — huge (for video and presenting)', '$1 px — riesig (für Video und Präsentation)',
          '$1 px — énorme (pour la vidéo et la présentation)', '$1 px — enorme (para vídeo y presentación)']]
    );

    api.rules.push(
      [/^%(\d+) — fabrika ayarı$/,
        ['$1 % — factory setting', '$1 % — Werkseinstellung',
          '$1 % — réglage d’usine', '$1 % — ajuste de fábrica']],
      [/^RGB kalem: (.+)$/,
        ['RGB pen: $1', 'RGB-Stift: $1', 'Stylo RVB : $1', 'Lápiz RGB: $1']]
    );
    if (api.reset) api.reset();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 99));
  else setTimeout(boot, 99);
})();
