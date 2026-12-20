/* ============================================================================
   ARAÇ OPSİYONLARI — ÇEVİRİLER
   ----------------------------------------------------------------------------
   Üst çubuğun araç başına ürettiği denetimler (şekil düzeltme, fosforlu
   düzleştirme, kısmi silme, RGB kipleri, lazer · spot · iletki opsiyonları)
   dil taramasının dışında kalmıştı: tarayıcı yalnız açılış ekranını, ayar
   panelini ve yan paneli geziyor, araçları tek tek seçmiyordu. Tarama
   araçları da gezecek biçimde genişletilince on altı çevrilmemiş metin
   çıktı; hepsi burada.
   ========================================================================= */
(function () {
  'use strict';
  function boot() {
    const api = window.proI18n; if (!api) return;
    const D = api.dict;

    Object.assign(D, {
      /* ---------------------------------------------- kalem opsiyonları */
      'Şekil düzelt': ['Fix shapes', 'Formen korrigieren', 'Corriger les formes', 'Corregir formas'],
      'Düzleştir': ['Straighten', 'Begradigen', 'Redresser', 'Enderezar'],
      '✂ Kısmi silme': ['✂ Partial erase', '✂ Teilweise löschen', '✂ Effacement partiel', '✂ Borrado parcial'],
      '15° yapış': ['Snap 15°', '15° einrasten', 'Aimant 15°', 'Ajuste 15°'],
      'Yazı boyutu': ['Text size', 'Schriftgröße', 'Taille du texte', 'Tamaño de texto'],

      /* ------------------------------------------------------ RGB kipleri */
      'Canlı RGB — renk zamanla döner': [
        'Live RGB — the colour cycles over time',
        'Live-RGB — die Farbe wechselt mit der Zeit',
        'RVB en direct — la couleur tourne avec le temps',
        'RGB en vivo — el color gira con el tiempo'],
      'RGB Akış — çizgi boyunca renk': [
        'RGB Flow — colour along the stroke',
        'RGB-Fluss — Farbe entlang des Strichs',
        'Flux RVB — couleur le long du trait',
        'Flujo RGB — color a lo largo del trazo'],
      'Kromatik — RGB ayrışması': [
        'Chromatic — RGB separation',
        'Chromatisch — RGB-Aufspaltung',
        'Chromatique — séparation RVB',
        'Cromático — separación RGB'],
      'Çift Hat — koyu çekirdek, parlak dış': [
        'Dual Line — dark core, bright edge',
        'Doppellinie — dunkler Kern, heller Rand',
        'Double trait — cœur sombre, bord clair',
        'Línea doble — núcleo oscuro, borde claro'],

      /* ------------------------------------------------------------ lazer */
      'Lazer rengi': ['Laser colour', 'Laserfarbe', 'Couleur du laser', 'Color del láser'],
      'İz süresi': ['Trail duration', 'Spurdauer', 'Durée de la traîne', 'Duración de la estela'],
      '✨ Parıltı': ['✨ Glow', '✨ Leuchten', '✨ Halo', '✨ Brillo'],
      'Özel renk': ['Custom colour', 'Eigene Farbe', 'Couleur personnalisée', 'Color personalizado'],

      /* ------------------------------------------------------------- spot */
      'Işık yarıçapı': ['Light radius', 'Lichtradius', 'Rayon de lumière', 'Radio de luz'],
      'Kenar yumuşaklığı': ['Edge softness', 'Kantenweichheit', 'Douceur du bord', 'Suavidad del borde'],

      /* --------------------------------------------------------- fosforlu */
      'Fosforlu rengi': ['Highlighter colour', 'Textmarkerfarbe', 'Couleur du surligneur', 'Color del marcador'],
      'Yazının altında': ['Behind writing', 'Hinter der Schrift', 'Sous l’écriture', 'Detrás del texto'],

      /* ------------------------------------------------ kısayollar (v4.9.3) */
      'Kaydır (El) — tuvali sürükle': ['Hand — pan the canvas', 'Hand — Leinwand schieben', 'Main — déplacer le canevas', 'Mano — desplazar el lienzo'],
      'Kopyala': ['Copy', 'Kopieren', 'Copier', 'Copiar'],
      'Kes': ['Cut', 'Ausschneiden', 'Couper', 'Cortar'],
      'Yapıştır': ['Paste', 'Einfügen', 'Coller', 'Pegar'],
      'Kaydet': ['Save', 'Speichern', 'Enregistrer', 'Guardar'],
      'Yeni sayfa': ['New page', 'Neue Seite', 'Nouvelle page', 'Nueva página'],
      'Dışa aktar / yazdır': ['Export / print', 'Exportieren / drucken', 'Exporter / imprimer', 'Exportar / imprimir'],
      'Çalışma alanına sığdır': ['Fit to workspace', 'An Arbeitsfläche anpassen', 'Ajuster à l’espace de travail', 'Ajustar al área de trabajo'],
      'Gerçek boyut (%100)': ['Actual size (100%)', 'Originalgröße (100 %)', 'Taille réelle (100 %)', 'Tamaño real (100 %)'],

      /* ------------------------------------------------------- spot (şekil) */
      'Işık şekli': ['Light shape', 'Lichtform', 'Forme de lumière', 'Forma de luz'],
      '● Daire': ['● Circle', '● Kreis', '● Cercle', '● Círculo'],
      '⬭ Elips': ['⬭ Ellipse', '⬭ Ellipse', '⬭ Ellipse', '⬭ Elipse'],
      '▭ Bant': ['▭ Band', '▭ Band', '▭ Bande', '▭ Banda'],
      '▯ Sütun': ['▯ Column', '▯ Spalte', '▯ Colonne', '▯ Columna'],
      'Karartma tonu': ['Dim tint', 'Abdunklungston', 'Teinte d’assombrissement', 'Tono de atenuación'],
      'Gece': ['Night', 'Nacht', 'Nuit', 'Noche'],
      'Siyah': ['Black', 'Schwarz', 'Noir', 'Negro'],
      'Sıcak': ['Warm', 'Warm', 'Chaud', 'Cálido'],
      'Mor': ['Purple', 'Violett', 'Violet', 'Morado'],

      /* ----------------------------------------------------------- iletki */
      'İletki': ['Protractor', 'Winkelmesser', 'Rapporteur', 'Transportador'],
      'Boyut': ['Size', 'Größe', 'Taille', 'Tamaño'],
      'Döndürme': ['Rotation', 'Drehung', 'Rotation', 'Rotación'],
      '◯ Tam daire': ['◯ Full circle', '◯ Vollkreis', '◯ Cercle entier', '◯ Círculo completo'],
      '∡ Açı oku': ['∡ Angle readout', '∡ Winkelanzeige', '∡ Lecture d’angle', '∡ Lectura de ángulo'],

      /* ------------------------------------------------ imleç figürleri */
      'Sanat Kalemleri': ['Art pens', 'Künstlerstifte', 'Crayons d’art', 'Lápices de arte'],
      'Dokular & Araçlar': ['Textures & tools', 'Texturen & Werkzeuge', 'Textures et outils', 'Texturas y herramientas'],
      'Sulu Boya': ['Watercolour', 'Aquarell', 'Aquarelle', 'Acuarela'],
      'Kömür': ['Charcoal', 'Kohle', 'Fusain', 'Carboncillo'],
      'Pastel': ['Pastel', 'Pastell', 'Pastel', 'Pastel'],
      'Airbrush': ['Airbrush', 'Airbrush', 'Aérographe', 'Aerógrafo'],
      'Nokta': ['Dot', 'Punkt', 'Point', 'Punto'],
      'Nişangâh': ['Crosshair', 'Fadenkreuz', 'Réticule', 'Retícula'],
      'Tebeşir': ['Chalk', 'Kreide', 'Craie', 'Tiza'],
      'Stylus': ['Stylus', 'Stylus', 'Stylet', 'Lápiz óptico'],
      'İnce Uç': ['Fine tip', 'Feine Spitze', 'Pointe fine', 'Punta fina'],
      'Marker': ['Marker', 'Marker', 'Marqueur', 'Marcador'],
      'Fırça': ['Brush', 'Pinsel', 'Pinceau', 'Pincel'],
      'Kurşun Kalem': ['Pencil', 'Bleistift', 'Crayon', 'Lápiz'],
      'Dolma Kalem': ['Fountain pen', 'Füller', 'Stylo plume', 'Pluma'],
      'Tükenmez': ['Ballpoint', 'Kugelschreiber', 'Stylo bille', 'Bolígrafo'],
      'Kapalı': ['Off', 'Aus', 'Désactivé', 'Desactivado'],
      'ÖNERİLEN': ['RECOMMENDED', 'EMPFOHLEN', 'RECOMMANDÉ', 'RECOMENDADO'],
      /* Karanlık mod kâğıt tonu — dil taramasında eksik çıktı */
      'Nötr': ['Neutral', 'Neutral', 'Neutre', 'Neutro'],
      /* Panel görünürlüğü: komşuları ("Hepsi görünür", "Sol gizli", "İkisi
         de gizli") çevriliydi, yalnız bu seçenek sözlükte yoktu. */
      'Üst gizli': ['Top hidden', 'Oben verborgen', 'Haut masqué', 'Superior oculta'],
      'Serin': ['Cool', 'Kühl', 'Froid', 'Frío'],
      'küçük ve net': ['small and sharp', 'klein und scharf', 'petit et net', 'pequeño y nítido'],
      'normal': ['normal', 'normal', 'normal', 'normal'],
      'büyük': ['large', 'groß', 'grand', 'grande'],
      'devasa (video/sunum için)': ['huge (for video/presentation)', 'riesig (für Video/Präsentation)',
        'énorme (vidéo/présentation)', 'enorme (vídeo/presentación)'],
      '✓ AKTİF': ['✓ ACTIVE', '✓ AKTIV', '✓ ACTIF', '✓ ACTIVO'],
    });
    if (api.reset) api.reset();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 103));
  else setTimeout(boot, 103);
})();
