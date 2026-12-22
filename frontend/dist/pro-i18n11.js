/* v5 arayüzünün çevirileri — her satır: Türkçe|İngilizce|Almanca|Fransızca|İspanyolca */
(function () {
  'use strict';
  const L = `
Kapat|Close|Schließen|Fermer|Cerrar
Boya Kovası|Paint bucket|Farbeimer|Pot de peinture|Cubo de pintura
Boya kovası|Paint bucket|Farbeimer|Pot de peinture|Cubo de pintura
Renk Damlalığı|Eyedropper|Pipette|Pipette|Cuentagotas
Renk damlalığı|Eyedropper|Pipette|Pipette|Cuentagotas
Yaslanan Cetvel|Edge ruler|Anlegelineal|Règle guide|Regla guía
Yaslanan cetvel|Edge ruler|Anlegelineal|Règle guide|Regla guía
Simetri|Symmetry|Symmetrie|Symétrie|Simetría
Çalışma Bandı|Study tape|Lernband|Ruban de révision|Cinta de estudio
Çalışma bandı|Study tape|Lernband|Ruban de révision|Cinta de estudio
Çizimi Oynat|Replay drawing|Zeichnung abspielen|Rejouer le dessin|Reproducir dibujo
Çizimi oynat|Replay drawing|Zeichnung abspielen|Rejouer le dessin|Reproducir dibujo
Stüdyo|Studio|Studio|Studio|Estudio
Stüdyo araçları|Studio tools|Studio-Werkzeuge|Outils du studio|Herramientas de estudio
Özel kalemler|Special pens|Spezialstifte|Stylos spéciaux|Lápices especiales
Çizgi biçimi|Line style|Linienart|Style de ligne|Estilo de línea
Kapalı alanı tek dokunuşla boyar, küçük boşlukları kendisi kapatır.|Fills a closed area with one tap and closes small gaps by itself.|Füllt eine geschlossene Fläche mit einem Tipp und schließt kleine Lücken selbst.|Remplit une zone fermée d'un geste et comble les petits trous.|Rellena un área cerrada con un toque y cierra los huecos pequeños.
Fotoğraftan veya çizimden renk alır.|Picks a colour from a photo or drawing.|Nimmt eine Farbe aus Foto oder Zeichnung auf.|Prélève une couleur sur une photo ou un dessin.|Toma un color de una foto o un dibujo.
Kenarına yaslanan her kalem dümdüz çizer.|Every pen draws perfectly straight along its edge.|Jeder Stift zeichnet an der Kante ganz gerade.|Tout stylo trace bien droit le long du bord.|Cualquier lápiz traza recto junto al borde.
Bir çiz, aynada ya da 12 dilimde çoğalsın.|Draw once and it repeats in a mirror or in 12 slices.|Einmal zeichnen, gespiegelt oder in 12 Segmenten wiederholt.|Dessinez une fois, répété en miroir ou en 12 parts.|Dibuja una vez y se repite en espejo o en 12 partes.
Cevabın üstünü ört, dokununca açılsın.|Cover the answer, tap to reveal it.|Antwort abdecken, zum Aufdecken antippen.|Cachez la réponse, touchez pour la révéler.|Tapa la respuesta y toca para verla.
Çizimin baştan oynar, video olarak kaydedilir.|Plays your drawing from the start and saves it as a video.|Spielt die Zeichnung von Anfang an ab und speichert sie als Video.|Rejoue votre dessin depuis le début et l'enregistre en vidéo.|Reproduce tu dibujo desde el inicio y lo guarda como vídeo.
Keçeli|Felt tip|Filzstift|Feutre|Rotulador
Teknik|Technical|Technisch|Technique|Técnico
Kaligrafi|Calligraphy|Kalligrafie|Calligraphie|Caligrafía
Fırça|Brush|Pinsel|Pinceau|Pincel
Püskürtme|Airbrush|Airbrush|Aérographe|Aerógrafo
Dolgun ve eşit|Full and even|Satt und gleichmäßig|Plein et régulier|Lleno y uniforme
İnce, sabit çizgi|Thin, constant line|Feine, gleiche Linie|Ligne fine et constante|Línea fina y constante
Keski uç|Chisel tip|Keilspitze|Pointe biseautée|Punta biselada
Kıl dokusu|Bristle texture|Borstenstruktur|Texture de poils|Textura de cerdas
Yumuşak püskürtme|Soft spray|Weicher Sprühnebel|Pulvérisation douce|Rociado suave
Düz çizgi|Solid line|Durchgezogen|Ligne pleine|Línea continua
Kesik çizgi|Dashed line|Gestrichelt|Ligne tiretée|Línea discontinua
Noktalı çizgi|Dotted line|Gepunktet|Ligne pointillée|Línea de puntos
Taralı|Hatched|Schraffiert|Hachuré|Rayado
Çapraz|Crosshatch|Kreuzschraffur|Croisé|Cruzado
Ayna|Mirror|Spiegel|Miroir|Espejo
Dörtlü|Four-way|Vierfach|Quadruple|Cuádruple
6 dilim|6 slices|6 Segmente|6 parts|6 partes
8 dilim|8 slices|8 Segmente|8 parts|8 partes
12 dilim|12 slices|12 Segmente|12 parts|12 partes
Merkezi seç|Set centre|Mitte wählen|Choisir le centre|Elegir centro
Simetriyi kapat|Turn off symmetry|Symmetrie ausschalten|Désactiver la symétrie|Desactivar simetría
Simetri merkezinin olacağı yere tıkla|Click where the centre of symmetry should be|Klicke auf die gewünschte Symmetriemitte|Cliquez à l'endroit du centre de symétrie|Haz clic donde irá el centro de simetría
Bant genişliği|Tape width|Bandbreite|Largeur du ruban|Ancho de la cinta
Hepsini aç|Reveal all|Alle aufdecken|Tout révéler|Mostrar todo
Hepsini kapat|Cover all|Alle abdecken|Tout cacher|Tapar todo
Oynat|Play|Abspielen|Lire|Reproducir
Duraklat|Pause|Pause|Pause|Pausar
Video olarak kaydet|Save as video|Als Video speichern|Enregistrer en vidéo|Guardar como vídeo
Kaydediliyor…|Recording…|Aufnahme läuft…|Enregistrement…|Grabando…
Bu bilgisayarda video kaydı desteklenmiyor|Video recording is not supported on this computer|Videoaufnahme wird auf diesem Computer nicht unterstützt|L'enregistrement vidéo n'est pas pris en charge sur cet ordinateur|La grabación de vídeo no es compatible con este equipo
Oynatılacak çizim yok. Önce bir şey çiz.|Nothing to replay yet. Draw something first.|Noch nichts zum Abspielen. Zeichne zuerst etwas.|Rien à rejouer. Dessinez d'abord quelque chose.|Aún no hay nada que reproducir. Dibuja algo primero.
Burada kapalı bir alan yok. Önce çevresini çiz.|There is no closed area here. Draw its outline first.|Hier ist keine geschlossene Fläche. Zeichne zuerst den Umriss.|Pas de zone fermée ici. Tracez d'abord son contour.|Aquí no hay un área cerrada. Dibuja antes su contorno.
Kapalı bir alan bulunamadı. Çizgideki boşluğu kapatıp yeniden dene.|No closed area found. Close the gap in the line and try again.|Keine geschlossene Fläche gefunden. Schließe die Lücke und versuche es erneut.|Aucune zone fermée trouvée. Fermez le trou et réessayez.|No se encontró un área cerrada. Cierra el hueco e inténtalo de nuevo.
Mürekkebi uca yapıştır|Keep ink at the tip|Tinte an der Spitze halten|Coller l'encre à la pointe|Pegar la tinta a la punta
Son birkaç pikseli ekran kartı çizer, mürekkep kalemin hemen altında görünür. Uçta titreşim görürsen kapat.|The graphics card draws the last few pixels, so ink appears right under the pen. Turn it off if the tip flickers.|Die Grafikkarte zeichnet die letzten Pixel, die Tinte erscheint direkt unter dem Stift. Schalte es aus, wenn die Spitze flackert.|La carte graphique dessine les derniers pixels, l'encre apparaît juste sous le stylo. Désactivez si la pointe scintille.|La tarjeta gráfica dibuja los últimos píxeles y la tinta aparece justo bajo el lápiz. Desactívalo si la punta parpadea.
Basılı tutunca şekle çevir|Hold to make a shape|Halten für Form|Maintenir pour créer une forme|Mantener para crear una forma
Çizgiyi bitirince kalemi kaldırmadan yarım saniye bekle: daire, kare ya da çizgi düzgün hâline gelir.|Finish the line and hold for half a second without lifting: a circle, square or line becomes perfect.|Linie beenden und eine halbe Sekunde halten, ohne abzusetzen: Kreis, Quadrat oder Linie wird perfekt.|Terminez le trait et maintenez une demi-seconde sans lever : cercle, carré ou ligne devient parfait.|Termina el trazo y mantén medio segundo sin levantar: el círculo, cuadrado o línea queda perfecto.
Tuvale kısa sağ tıklayınca imlecin yanında renk ve kalınlık çubuğu açılır.|A short right-click on the canvas opens a colour and size bar next to the pointer.|Ein kurzer Rechtsklick auf die Zeichenfläche öffnet neben dem Zeiger eine Leiste für Farbe und Stärke.|Un bref clic droit sur la toile ouvre près du pointeur une barre de couleur et d'épaisseur.|Un clic derecho breve en el lienzo abre junto al puntero una barra de color y grosor.
Klasör seçenekleri|Folder options|Ordneroptionen|Options du dossier|Opciones de carpeta
Klasörü yeniden adlandır|Rename folder|Ordner umbenennen|Renommer le dossier|Cambiar nombre de carpeta
Klasörü kaldır|Remove folder|Ordner entfernen|Retirer le dossier|Quitar carpeta
Klasör kaldırıldı, içindeki çalışmalar duruyor|Folder removed, the work inside it is kept|Ordner entfernt, die Arbeiten darin bleiben erhalten|Dossier retiré, les travaux qu'il contenait sont conservés|Carpeta quitada, los trabajos que contenía se conservan
Sayfa işlemi geri alındı|Page action undone|Seitenaktion rückgängig gemacht|Action de page annulée|Acción de página deshecha
Yeni boş tahta hazır|New blank board ready|Neue leere Tafel bereit|Nouveau tableau vierge prêt|Nueva pizarra en blanco lista
Kayıtlı kalemlerim (1-6)|My saved pens (1-6)|Gespeicherte Stifte (1-6)|Mes stylos enregistrés (1-6)|Mis lápices guardados (1-6)
Kayıtlı kalemlerim|My saved pens|Gespeicherte Stifte|Mes stylos enregistrés|Mis lápices guardados
Bu kalemi kaydet|Save this pen|Diesen Stift speichern|Enregistrer ce stylo|Guardar este lápiz
Yeni veya aç|New or open|Neu oder öffnen|Nouveau ou ouvrir|Nuevo o abrir
Kütüphane (Ctrl+O)|Library (Ctrl+O)|Bibliothek (Strg+O)|Bibliothèque (Ctrl+O)|Biblioteca (Ctrl+O)
Kütüphane|Library|Bibliothek|Bibliothèque|Biblioteca
Ayar ara|Search settings|Einstellungen suchen|Rechercher un réglage|Buscar ajustes
Bitti|Done|Fertig|Terminé|Listo
İmleç ve sunum|Cursor and presenting|Zeiger und Präsentation|Curseur et présentation|Cursor y presentación
Kısayollar|Shortcuts|Tastenkürzel|Raccourcis|Atajos
Kayıt ve yedek|Saving and backup|Speichern und Sicherung|Enregistrement et sauvegarde|Guardado y copia
Genel|General|Allgemein|Général|General
Görünüm|Appearance|Darstellung|Apparence|Apariencia
Çizim|Drawing|Zeichnen|Dessin|Dibujo
Kalemler|Pens|Stifte|Stylos|Lápices
Kaydet ve çık|Save and quit|Speichern und beenden|Enregistrer et quitter|Guardar y salir
Her kalemin ucu, kalınlığı ve basıncı.|Tip, width and pressure for every pen.|Spitze, Stärke und Druck für jeden Stift.|Pointe, épaisseur et pression de chaque stylo.|Punta, grosor y presión de cada lápiz.
Üst çubuktaki|From the top bar|Aus der oberen Leiste|De la barre du haut|De la barra superior
Açılış değerleri|Starting values|Startwerte|Valeurs de départ|Valores iniciales
Sağ tık halkasındaki kalemler|Pens in the right-click ring|Stifte im Rechtsklick-Ring|Stylos de l'anneau clic droit|Lápices del anillo de clic derecho
Varsayılan — dengeli basınç+hız, doğal el yazısı hissi|Default: balanced pressure and speed, natural handwriting feel|Standard: ausgewogener Druck und Tempo, natürliches Schreibgefühl|Par défaut : pression et vitesse équilibrées, écriture naturelle|Predeterminado: presión y velocidad equilibradas, escritura natural
Mutlak sabit kalınlık — teknik çizim ve cetvel işi|Constant width for technical drawing and ruler work|Konstante Stärke für technisches Zeichnen und Linealarbeit|Épaisseur constante pour le dessin technique et la règle|Grosor constante para dibujo técnico y regla
Kalınlık|Width|Stärke|Épaisseur|Grosor
Basınç etkisi|Pressure effect|Druckwirkung|Effet de pression|Efecto de presión
Hız etkisi|Speed effect|Tempowirkung|Effet de vitesse|Efecto de velocidad
Akıcılık|Flow of hand|Fluss der Hand|Fluidité|Fluidez
Yumuşatma|Smoothing|Glättung|Lissage|Suavizado
Titreme azaltma|Shake reduction|Zitterminderung|Réduction des tremblements|Reducción de temblor
Gecikme tahmini|Latency prediction|Verzögerungsvorhersage|Prédiction de latence|Predicción de latencia
İncelme|Thinning|Verjüngung|Affinement|Afinado
Giriş incelmesi|Start taper|Anfangsverjüngung|Affinement au début|Afinado inicial
Çıkış incelmesi|End taper|Endverjüngung|Affinement à la fin|Afinado final
Tanecik|Grain|Körnung|Grain|Grano
Pürüz|Roughness|Rauheit|Rugosité|Rugosidad
Islaklık|Wetness|Nässe|Humidité|Humedad
Aralık|Spacing|Abstand|Espacement|Espaciado
Sprey yarıçapı|Spray radius|Sprühradius|Rayon du spray|Radio del espray
Sprey yoğunluğu|Spray density|Sprühdichte|Densité du spray|Densidad del espray
Çekirdek|Core|Kern|Noyau|Núcleo
Dönüş hızı|Cycle speed|Wechseltempo|Vitesse de rotation|Velocidad de ciclo
Çizgi, düzeltme ve hizalama.|Line, correction and alignment.|Linie, Korrektur und Ausrichtung.|Trait, correction et alignement.|Trazo, corrección y alineación.
Çizgi|Line|Linie|Trait|Trazo
Çizgi netliği|Line sharpness|Linienschärfe|Netteté du trait|Nitidez del trazo
Kenarların ne kadar ince tarandığı. Net çoğu ekranda en iyisidir.|How finely edges are drawn. Sharp is best on most screens.|Wie fein Kanten gezeichnet werden. Scharf passt für die meisten Bildschirme.|Finesse des bords. Net convient à la plupart des écrans.|Finura de los bordes. Nítido es lo mejor en la mayoría de pantallas.
Seçili kalem için. Her kalem kendi değerini hatırlar.|For the selected pen. Each pen remembers its own value.|Für den gewählten Stift. Jeder Stift merkt sich seinen Wert.|Pour le stylo choisi. Chaque stylo garde sa valeur.|Para el lápiz elegido. Cada lápiz recuerda su valor.
Çizgi ne kadar akıcı otursun?|How fluid should the line feel?|Wie flüssig soll die Linie wirken?|Quelle fluidité pour le trait ?|¿Qué fluidez debe tener el trazo?
Mürekkep kalem ucuna daha yakın durur.|Ink stays closer to the pen tip.|Die Tinte bleibt näher an der Spitze.|L'encre reste plus près de la pointe.|La tinta queda más cerca de la punta.
Otomatik düzeltme|Auto-correction|Automatische Korrektur|Correction automatique|Corrección automática
Şekilleri düzelt|Tidy shapes|Formen begradigen|Corriger les formes|Corregir formas
Elle çizdiğin kare, daire ve ok düzgün şekle dönüşür.|Hand-drawn squares, circles and arrows become clean shapes.|Handgezeichnete Quadrate, Kreise und Pfeile werden sauber.|Carrés, cercles et flèches dessinés à la main deviennent nets.|Cuadrados, círculos y flechas a mano se vuelven limpios.
Fosforluyu düzleştir|Straighten highlighter|Textmarker begradigen|Redresser le surligneur|Enderezar resaltador
Düze yakın çizilen vurgu tam düz olur.|Nearly straight highlights become straight.|Fast gerade Markierungen werden gerade.|Un surlignage presque droit devient droit.|Un resaltado casi recto queda recto.
Hizalama ve ölçü|Alignment and units|Ausrichtung und Maße|Alignement et mesures|Alineación y medidas
Izgaraya yapış|Snap to grid|Am Raster ausrichten|Aimanter à la grille|Ajustar a la cuadrícula
Taşıdığın nesneler ızgara adımlarına oturur.|Objects you move land on grid steps.|Verschobene Objekte rasten am Raster ein.|Les objets déplacés se calent sur la grille.|Los objetos se ajustan a la cuadrícula.
Izgara adımı|Grid step|Rasterschritt|Pas de la grille|Paso de cuadrícula
Akıllı kılavuzlar|Smart guides|Intelligente Hilfslinien|Repères intelligents|Guías inteligentes
Ortaya hizalanınca kılavuz çizgisi görünür.|A guide line appears when centred.|Beim Zentrieren erscheint eine Hilfslinie.|Un repère apparaît au centrage.|Aparece una guía al centrar.
Cetvelde açı kilidi|Ruler angle lock|Winkelsperre am Lineal|Verrou d'angle de la règle|Bloqueo de ángulo de la regla
Cetvel 15° adımlarla döner.|The ruler turns in 15° steps.|Das Lineal dreht in 15°-Schritten.|La règle tourne par pas de 15°.|La regla gira en pasos de 15°.
Ölçü birimi|Unit|Maßeinheit|Unité|Unidad
Cetvel ve pergelde görünen birim.|Shown on the ruler and compass.|Anzeige auf Lineal und Zirkel.|Affichée sur la règle et le compas.|Se muestra en regla y compás.
Gelişmiş çizgi motoru|Advanced line engine|Erweiterte Linien-Engine|Moteur de trait avancé|Motor de trazo avanzado
Pürüzsüz çizgi|Smooth line|Glatte Linie|Trait lisse|Trazo suave
El titremesini ayıklar, harflerin köşesini korur.|Removes hand shake, keeps letter corners.|Entfernt Zittern, erhält Buchstabenecken.|Supprime le tremblement, garde les angles des lettres.|Quita el temblor y conserva las esquinas.
Pürüzsüzlük düzeyi|Smoothness level|Glättungsgrad|Niveau de lissage|Nivel de suavidad
Dengeli el yazısı içindir. Yüksek düzeyler büyük çizimler içindir.|Balanced suits handwriting. Higher levels suit large drawings.|Ausgewogen passt zur Handschrift, höhere Stufen zu großen Zeichnungen.|Équilibré convient à l'écriture, les niveaux élevés aux grands dessins.|Equilibrado va con la escritura; los niveles altos, con dibujos grandes.
Keskin köşeleri koru|Keep sharp corners|Scharfe Ecken erhalten|Garder les angles vifs|Conservar esquinas vivas
Ok ucu ve harf köşeleri yuvarlanmaz.|Arrow tips and letter corners stay sharp.|Pfeilspitzen und Ecken bleiben scharf.|Pointes de flèche et angles restent vifs.|Las puntas y esquinas no se redondean.
En yüksek incelik|Highest finesse|Höchste Feinheit|Finesse maximale|Máxima finura
En ince tarama ve en yumuşak eğri. Eski bilgisayarları yorabilir.|Finest edges and smoothest curves. May strain older computers.|Feinste Kanten und Kurven. Kann ältere Computer belasten.|Bords et courbes les plus fins. Peut ralentir les vieux ordinateurs.|Bordes y curvas más finos. Puede exigir a equipos antiguos.
Kapalı — motor kendi ayarlarınla çalışır|Off, your own settings apply|Aus, deine Einstellungen gelten|Désactivé, vos réglages s'appliquent|Desactivado, se usan tus ajustes
Tema, tahta zemini, karanlık mod ve düzen.|Theme, board, dark mode and layout.|Design, Tafel, Dunkelmodus und Layout.|Thème, tableau, mode sombre et disposition.|Tema, pizarra, modo oscuro y diseño.
Tema|Theme|Design|Thème|Tema
Vurgu rengi|Accent colour|Akzentfarbe|Couleur d'accent|Color de acento
Düğmelerin ve seçimlerin rengi.|Colour of buttons and selections.|Farbe von Tasten und Auswahl.|Couleur des boutons et sélections.|Color de botones y selecciones.
Gece kendiliğinden koyulaş|Darken at night|Nachts automatisch dunkel|S'assombrir la nuit|Oscurecer de noche
19.00 ile 07.00 arasında koyu tema.|Dark theme from 7 pm to 7 am.|Dunkles Design von 19 bis 7 Uhr.|Thème sombre de 19 h à 7 h.|Tema oscuro de 19:00 a 7:00.
Tahta zemini|Board surface|Tafelhintergrund|Fond du tableau|Fondo de pizarra
Karanlık mod|Dark mode|Dunkelmodus|Mode sombre|Modo oscuro
Tahta, PDF ve arayüz birlikte koyulaşır. Dışa aktarılan dosya değişmez.|Board, PDF and interface darken together. Exported files do not change.|Tafel, PDF und Oberfläche werden dunkel. Exporte bleiben unverändert.|Tableau, PDF et interface s'assombrissent. Les exports ne changent pas.|Pizarra, PDF e interfaz se oscurecen. Lo exportado no cambia.
Koyuluk|Darkness|Dunkelheit|Intensité|Oscuridad
Kâğıt tonu|Paper tone|Papierton|Teinte du papier|Tono del papel
Koyu mürekkebi aydınlat|Brighten dark ink|Dunkle Tinte aufhellen|Éclaircir l'encre sombre|Aclarar tinta oscura
Siyah yazı koyu zeminde kaybolmaz.|Black writing stays visible on dark paper.|Schwarze Schrift bleibt sichtbar.|L'écriture noire reste visible.|La escritura negra sigue visible.
Fotoğraf renklerini koru|Keep photo colours|Fotofarben erhalten|Garder les couleurs des photos|Conservar colores de fotos
Görsellerin rengi ters dönmez.|Images are not inverted.|Bilder werden nicht invertiert.|Les images ne sont pas inversées.|Las imágenes no se invierten.
Boş tahtayı da koyult|Darken the empty board|Leere Tafel abdunkeln|Assombrir aussi le tableau vide|Oscurecer la pizarra vacía
Arayüzü de koyult|Darken the interface|Oberfläche abdunkeln|Assombrir l'interface|Oscurecer la interfaz
Belge çizimi|Document rendering|Dokumentdarstellung|Rendu du document|Representación del documento
Keskin, metinli PDF içindir. Fotoğraf ağırlıklı belgede ötekini dene.|Sharp suits text PDFs. Try the other for photo-heavy files.|Scharf passt zu Text-PDFs, die andere Option zu Fotos.|Net convient au texte. Essayez l'autre pour les photos.|Nítido va con texto. Prueba la otra con muchas fotos.
Gece ışığı|Night light|Nachtlicht|Éclairage nocturne|Luz nocturna
Ekranı ısıtır, mavi ışığı azaltır.|Warms the screen and cuts blue light.|Wärmere Farben, weniger Blaulicht.|Réchauffe l'écran, réduit la lumière bleue.|Tono cálido, menos luz azul.
Kapalı — doğal renkler|Off, natural colours|Aus, natürliche Farben|Désactivé, couleurs naturelles|Desactivado, colores naturales
Düzen|Layout|Layout|Disposition|Diseño
Arayüz ölçeği|Interface scale|Größe der Oberfläche|Échelle de l'interface|Escala de la interfaz
Düğme ve yazıların boyutu. Çizimin ölçüsü değişmez.|Size of buttons and text. Your drawing does not change.|Größe von Tasten und Text. Zeichnungen bleiben gleich.|Taille des boutons et textes. Le dessin ne change pas.|Tamaño de botones y texto. El dibujo no cambia.
Görünen paneller|Visible panels|Sichtbare Leisten|Panneaux visibles|Paneles visibles
F9 ile de değişir.|Also switches with F9.|Auch mit F9.|Aussi avec F9.|También con F9.
Sıkışık düzen|Compact layout|Kompaktes Layout|Disposition compacte|Diseño compacto
Paneller incelir, çizim alanı büyür.|Slimmer panels, more drawing space.|Schmalere Leisten, mehr Zeichenfläche.|Panneaux plus fins, plus d'espace.|Paneles finos, más espacio.
Solak düzeni|Left-handed layout|Linkshänder-Layout|Disposition gaucher|Diseño para zurdos
Araç çubuğu sağa geçer.|Moves the tool bar to the right.|Werkzeugleiste nach rechts.|Place les outils à droite.|Mueve las herramientas a la derecha.
Yüzen mini araç çubuğu|Floating mini toolbar|Schwebende Mini-Leiste|Mini-barre flottante|Minibarra flotante
Seçimin yanında küçük bir çubuk açılır.|A small bar opens beside the selection.|Eine kleine Leiste erscheint an der Auswahl.|Une petite barre s'ouvre près de la sélection.|Una barra aparece junto a la selección.
Sağ tık halkası|Right-click ring|Rechtsklick-Ring|Anneau clic droit|Anillo de clic derecho
Sağ tuşa basılı tutunca araçlar imlecin çevresinde açılır.|Hold the right button to open tools around the cursor.|Rechte Taste halten: Werkzeuge erscheinen um den Zeiger.|Maintenez le clic droit pour ouvrir les outils.|Mantén el clic derecho para abrir herramientas.
Hızlı renkler|Quick colours|Schnellfarben|Couleurs rapides|Colores rápidos
Üst çubuktaki sekiz rengin karakteri.|Style of the eight top-bar colours.|Stil der acht Farben oben.|Style des huit couleurs du haut.|Estilo de los ocho colores superiores.
Geçiş animasyonları|Transitions|Übergänge|Transitions|Transiciones
Buzlu cam|Frosted glass|Milchglas|Verre dépoli|Vidrio esmerilado
Açılır pencerelerin arka bulanıklığı.|Blur behind pop-ups.|Unschärfe hinter Pop-ups.|Flou derrière les fenêtres.|Desenfoque tras las ventanas.
Kendi temanı kur|Build your own theme|Eigenes Design|Créez votre thème|Crea tu tema
Özel tema|Custom theme|Eigenes Design|Thème personnalisé|Tema propio
Hazır temaların yerine kendi renklerin.|Your colours instead of the built-in themes.|Deine Farben statt fertiger Designs.|Vos couleurs à la place des thèmes.|Tus colores en vez de los temas.
Renkler|Colours|Farben|Couleurs|Colores
Renk uyumu|Colour harmony|Farbharmonie|Harmonie des couleurs|Armonía de color
Derinlik|Depth|Tiefe|Profondeur|Profundidad
Yuvarlaklık|Roundness|Rundung|Arrondi|Redondez
Okunabilirlik|Readability|Lesbarkeit|Lisibilité|Legibilidad
Kayıtlı temalarım|My saved themes|Gespeicherte Designs|Mes thèmes enregistrés|Mis temas guardados
Tema kodu|Theme code|Design-Code|Code du thème|Código del tema
Temanı bir kodla paylaş.|Share your theme as a code.|Design als Code teilen.|Partagez votre thème par code.|Comparte tu tema con un código.
İmleç, lazer ve spot ışığı.|Cursor, laser and spotlight.|Zeiger, Laser und Spotlight.|Curseur, laser et projecteur.|Cursor, láser y foco.
İmleç|Cursor|Zeiger|Curseur|Cursor
Sunum|Presenting|Präsentation|Présentation|Presentación
İmleç figürü|Cursor figure|Zeigerfigur|Figure du curseur|Figura del cursor
Önizleme|Preview|Vorschau|Aperçu|Vista previa
İmleç boyutu|Cursor size|Zeigergröße|Taille du curseur|Tamaño del cursor
Kalem rengini göster|Show pen colour|Stiftfarbe zeigen|Afficher la couleur|Mostrar color del lápiz
İmleç seçili renge boyanır.|The cursor takes the selected colour.|Der Zeiger nimmt die Farbe an.|Le curseur prend la couleur choisie.|El cursor toma el color elegido.
Uç halkası|Tip ring|Spitzenring|Anneau de pointe|Anillo de punta
Çizgi kalınlığını imlecin ucunda gösterir.|Shows the line width at the tip.|Zeigt die Linienstärke an der Spitze.|Montre l'épaisseur à la pointe.|Muestra el grosor en la punta.
Koyu zeminde kontur|Outline on dark|Kontur auf dunkel|Contour sur fond sombre|Contorno en oscuro
İmleç koyu sayfada da seçilir.|Keeps the cursor visible on dark pages.|Zeiger bleibt auf dunklen Seiten sichtbar.|Le curseur reste visible sur fond sombre.|El cursor se ve en páginas oscuras.
Araca göre değiş|Change with the tool|Je nach Werkzeug|Selon l'outil|Cambiar según herramienta
Silgi ve cetvelde uygun imleç görünür.|Eraser and ruler get their own cursor.|Radierer und Lineal haben eigene Zeiger.|Gomme et règle ont leur curseur.|Borrador y regla tienen su cursor.
Lazer rengi|Laser colour|Laserfarbe|Couleur du laser|Color del láser
Spot ışığı boyutu|Spotlight size|Spotlight-Größe|Taille du projecteur|Tamaño del foco
Spot karartması|Spotlight dimming|Spotlight-Abdunkelung|Assombrissement|Oscurecimiento del foco
Tekerlekle sayfa geçişi|Turn pages with the wheel|Mit dem Rad blättern|Pages à la molette|Páginas con la rueda
Sunumda kaydırmak sayfayı çevirir.|Scrolling turns the page while presenting.|Scrollen blättert beim Präsentieren.|Défiler tourne la page en présentation.|Al presentar, la rueda pasa página.
Değiştirmek için bir satıra tıkla, yeni tuşa bas.|Click a row, then press the new key.|Zeile anklicken, neue Taste drücken.|Cliquez une ligne puis la nouvelle touche.|Haz clic en una fila y pulsa la tecla.
Belgede ara|Find in document|Im Dokument suchen|Rechercher dans le document|Buscar en el documento
Kâğıt ve şablonlar|Paper and templates|Papier und Vorlagen|Papiers et modèles|Papel y plantillas
Otomatik kayıt, yedek ve depolama.|Auto-save, backup and storage.|Autospeichern, Sicherung und Speicher.|Enregistrement auto, sauvegarde et stockage.|Autoguardado, copia y almacenamiento.
Kayıt|Saving|Speichern|Enregistrement|Guardado
Otomatik kayıt|Auto-save|Automatisch speichern|Enregistrement automatique|Guardado automático
PDF ve görsel çalışmaların sen çizerken kaydedilir.|PDF and image work is saved as you draw.|PDF- und Bildarbeiten werden beim Zeichnen gespeichert.|Vos PDF et images sont enregistrés en dessinant.|PDF e imágenes se guardan mientras dibujas.
Tahtaları da kaydet|Save boards too|Tafeln auch speichern|Enregistrer aussi les tableaux|Guardar también las pizarras
Boş tahtaya çizdiklerin kütüphanede saklanır.|Board drawings are kept in the library.|Tafelzeichnungen kommen in die Bibliothek.|Les dessins du tableau vont dans la bibliothèque.|Los dibujos de pizarra se guardan en la biblioteca.
Çözümleri de kaydet|Save solutions too|Lösungen auch speichern|Enregistrer aussi les solutions|Guardar también las soluciones
Çözüm alanından çıkınca soru ve çözüm saklanır.|Question and solution are kept when you leave.|Frage und Lösung bleiben beim Verlassen erhalten.|Question et solution sont conservées à la sortie.|Pregunta y solución se guardan al salir.
Kaldığın yerden aç|Continue where you left off|Dort weitermachen|Reprendre où vous étiez|Continuar donde lo dejaste
Son çalışman, sayfan ve kalemin geri gelir.|Your last work, page and pen return.|Letzte Arbeit, Seite und Stift kehren zurück.|Dernier travail, page et stylo reviennent.|Vuelven tu trabajo, página y lápiz.
Yedek|Backup|Sicherung|Sauvegarde|Copia de seguridad
Kütüphane yedeği|Library backup|Bibliothek sichern|Sauvegarde de la bibliothèque|Copia de la biblioteca
Bütün çalışmaların, PDF'lerin ve ayarların tek dosyada. Başka bilgisayara böyle taşırsın.|All your work, PDFs and settings in one file. Use it to move to another computer.|Alle Arbeiten, PDFs und Einstellungen in einer Datei, auch für einen neuen Computer.|Travaux, PDF et réglages dans un seul fichier, pour changer d'ordinateur.|Trabajos, PDF y ajustes en un archivo, para pasar a otro equipo.
Yedekten yükle|Restore|Wiederherstellen|Restaurer|Restaurar
Yedek al|Back up|Sichern|Sauvegarder|Hacer copia
Depolama|Storage|Speicher|Stockage|Almacenamiento
Bütün çalışmaların tek yerde.|All your work in one place.|Alle Arbeiten an einem Ort.|Tous vos travaux au même endroit.|Todo tu trabajo en un lugar.
Bütün kayıtları sil|Delete all saved work|Alle Arbeiten löschen|Supprimer tous les travaux|Eliminar todo
Geri alınamaz. Önce yedek al.|Cannot be undone. Back up first.|Nicht umkehrbar. Erst sichern.|Irréversible. Sauvegardez d'abord.|No se puede deshacer. Haz antes una copia.
Dil, bildirimler ve onarım.|Language, notifications and repair.|Sprache, Hinweise und Reparatur.|Langue, notifications et réparation.|Idioma, avisos y reparación.
Dil|Language|Sprache|Langue|Idioma
Bildirimler|Notifications|Hinweise|Notifications|Avisos
Ekran bildirimleri|On-screen notifications|Bildschirmhinweise|Notifications à l'écran|Avisos en pantalla
Kapalıyken yalnız önemli hatalar gösterilir.|When off, only important errors appear.|Aus: nur wichtige Fehler erscheinen.|Désactivé : seules les erreurs importantes.|Desactivado: solo errores importantes.
Son bildirimler|Recent notifications|Letzte Hinweise|Notifications récentes|Avisos recientes
Yardım ve onarım|Help and repair|Hilfe und Reparatur|Aide et réparation|Ayuda y reparación
Takılmayı gider|Fix a freeze|Hänger beheben|Débloquer|Resolver bloqueo
Bir düğme yanıt vermezse buna bas. Çizimlerine dokunmaz.|Use this if a button stops responding. Your drawings are safe.|Falls eine Taste nicht reagiert. Zeichnungen bleiben unberührt.|Si un bouton ne répond plus. Vos dessins sont saufs.|Si un botón no responde. Tus dibujos no cambian.
Ayarları sıfırla|Reset settings|Einstellungen zurücksetzen|Réinitialiser les réglages|Restablecer ajustes
Kalemler ve ayarlar ilk hâline döner. Çalışmaların silinmez.|Pens and settings return to default. Your work is kept.|Stifte und Einstellungen auf Anfang. Arbeiten bleiben.|Stylos et réglages d'origine. Vos travaux restent.|Lápices y ajustes de fábrica. Tu trabajo se conserva.
Ayarlar sıfırlansın mı?|Reset settings?|Einstellungen zurücksetzen?|Réinitialiser les réglages ?|¿Restablecer ajustes?
Kalem ayarların ve tercihlerin ilk hâline döner. Çalışmaların silinmez.|Your pens and preferences return to default. Your work is kept.|Stifte und Vorlieben werden zurückgesetzt. Arbeiten bleiben.|Stylos et préférences d'origine. Vos travaux restent.|Lápices y preferencias de fábrica. Tu trabajo se conserva.
Sıfırla|Reset|Zurücksetzen|Réinitialiser|Restablecer
Onar|Repair|Reparieren|Réparer|Reparar
Hakkında|About|Über|À propos|Acerca de
Açık kaynak bileşenler|Open-source components|Open-Source-Komponenten|Composants open source|Componentes de código abierto
Arama sonuçları|Search results|Suchergebnisse|Résultats|Resultados
Eşleşen ayar yok|No matching setting|Keine passende Einstellung|Aucun réglage trouvé|Ningún ajuste coincide
Başka bir sözcük dene.|Try another word.|Versuche ein anderes Wort.|Essayez un autre mot.|Prueba otra palabra.
Yeni tahta|New board|Neue Tafel|Nouveau tableau|Pizarra nueva
PDF veya görsel aç|Open PDF or image|PDF oder Bild öffnen|Ouvrir un PDF ou une image|Abrir PDF o imagen
Slayt sunusu|Slide deck|Präsentation|Diaporama|Diapositivas
Web sayfası yansıt|Show a web page|Webseite anzeigen|Afficher une page web|Mostrar página web
Tümü|All|Alle|Tous|Todo
Temel kâğıtlar|Basic papers|Grundpapiere|Papiers de base|Papeles básicos
Ders ve çalışma|Study|Lernen|Études|Estudio
Planlama|Planning|Planung|Planification|Planificación
Çizim ve tasarım|Art and design|Zeichnen und Design|Dessin et design|Dibujo y diseño
Müzik|Music|Musik|Musique|Música
Düz|Plain|Blanko|Uni|Liso
Çizgili|Lined|Liniert|Ligné|Rayado
Noktalı|Dotted|Gepunktet|Pointillé|Punteado
Kareli|Grid|Kariert|Quadrillé|Cuadriculado
Milimetrik|Graph|Millimeter|Millimétré|Milimetrado
İzometrik|Isometric|Isometrisch|Isométrique|Isométrico
Koordinat|Coordinates|Koordinaten|Coordonnées|Coordenadas
Koordinat düzlemi|Coordinate plane|Koordinatensystem|Plan de coordonnées|Plano de coordenadas
Çizgili ve kenar boşluklu|Lined with margin|Liniert mit Rand|Ligné avec marge|Rayado con margen
5 mm kareli|5 mm grid|5 mm kariert|Quadrillé 5 mm|Cuadrícula 5 mm
5 mm noktalı|5 mm dotted|5 mm gepunktet|Pointillé 5 mm|Puntos 5 mm
Altıgen|Hexagon|Sechseck|Hexagone|Hexágono
Cornell notu|Cornell notes|Cornell-Notizen|Notes Cornell|Notas Cornell
Ders notu|Lecture notes|Vorlesungsnotiz|Notes de cours|Apuntes
Soru ve çözüm|Problem and solution|Aufgabe und Lösung|Question et solution|Pregunta y solución
Kutupsal düzlem|Polar plane|Polarkoordinaten|Plan polaire|Plano polar
Dörtlü grafik|Four graphs|Vier Diagramme|Quatre graphiques|Cuatro gráficas
Kelime defteri|Vocabulary|Vokabelheft|Vocabulaire|Vocabulario
Güzel yazı kılavuzu|Handwriting guide|Schreiblinien|Guide d'écriture|Guía de caligrafía
Günlük plan|Daily plan|Tagesplan|Plan du jour|Plan diario
Haftalık plan|Weekly plan|Wochenplan|Plan de la semaine|Plan semanal
Aylık takvim|Monthly calendar|Monatskalender|Calendrier mensuel|Calendario mensual
Yapılacaklar|To-do|Aufgaben|À faire|Tareas
Alışkanlık takibi|Habit tracker|Gewohnheiten|Suivi d'habitudes|Hábitos
Proje panosu|Project board|Projekttafel|Tableau de projet|Tablero de proyecto
Toplantı notu|Meeting notes|Besprechungsnotiz|Compte rendu|Notas de reunión
Çizgi roman|Comic|Comic|Bande dessinée|Cómic
Tek kaçış noktası|One-point perspective|Ein Fluchtpunkt|Un point de fuite|Un punto de fuga
İki kaçış noktası|Two-point perspective|Zwei Fluchtpunkte|Deux points de fuite|Dos puntos de fuga
Figür oranı (8 baş)|Figure proportions (8 heads)|Figurproportion (8 Köpfe)|Proportions (8 têtes)|Proporción (8 cabezas)
Altın oran|Golden ratio|Goldener Schnitt|Nombre d'or|Proporción áurea
Kaligrafi eğimi (55°)|Calligraphy slant (55°)|Kalligrafie (55°)|Calligraphie (55°)|Caligrafía (55°)
Telefon ekranı taslağı|Phone wireframe|Handy-Entwurf|Maquette téléphone|Boceto de móvil
Nota kâğıdı|Staff paper|Notenpapier|Papier à musique|Papel pautado
Piyano portesi|Piano staff|Klaviersystem|Portée de piano|Pentagrama de piano
Gitar tablaturu|Guitar tab|Gitarrentabulatur|Tablature de guitare|Tablatura de guitarra
Akor şeması|Chord charts|Akkorddiagramme|Grilles d'accords|Diagramas de acordes
A4 dikey|A4 portrait|A4 hoch|A4 portrait|A4 vertical
A4 yatay|A4 landscape|A4 quer|A4 paysage|A4 horizontal
Kare|Square|Quadrat|Carré|Cuadrado
sayfa|pages|Seiten|pages|páginas
Yeni defter|New notebook|Neues Heft|Nouveau carnet|Cuaderno nuevo
Bu sayfaya uygula|Apply to this page|Auf diese Seite|Appliquer à la page|Aplicar a esta página
Sayfa ekle|Add page|Seite hinzufügen|Ajouter la page|Añadir página
Yeni sayfa eklendi|Page added|Seite hinzugefügt|Page ajoutée|Página añadida
Kâğıt değişti|Paper changed|Papier geändert|Papier changé|Papel cambiado
Pazartesi|Monday|Montag|Lundi|Lunes
Salı|Tuesday|Dienstag|Mardi|Martes
Çarşamba|Wednesday|Mittwoch|Mercredi|Miércoles
Perşembe|Thursday|Donnerstag|Jeudi|Jueves
Cuma|Friday|Freitag|Vendredi|Viernes
Cumartesi|Saturday|Samstag|Samedi|Sábado
Pazar|Sunday|Sonntag|Dimanche|Domingo
Bugün|Today|Heute|Aujourd'hui|Hoy
Yıldızlı|Starred|Markiert|Favoris|Destacados
Görseller|Images|Bilder|Images|Imágenes
Görsel|Image|Bild|Image|Imagen
Tahtalar|Boards|Tafeln|Tableaux|Pizarras
Tahta|Board|Tafel|Tableau|Pizarra
Klasörler|Folders|Ordner|Dossiers|Carpetas
Bir çalışmayı menüsünden klasöre taşı.|Move work to a folder from its menu.|Arbeiten über ihr Menü in Ordner legen.|Rangez un travail depuis son menu.|Mueve un trabajo desde su menú.
Son açılan|Recent|Zuletzt|Récents|Recientes
Ada göre|Name|Name|Nom|Nombre
Sayfa sayısı|Pages|Seiten|Pages|Páginas
Yeni|New|Neu|Nouveau|Nuevo
Adsız Tahta|Untitled board|Unbenannte Tafel|Tableau sans titre|Pizarra sin título
az önce|just now|gerade eben|à l'instant|ahora mismo
Çalışma ara|Search your work|Arbeiten suchen|Rechercher|Buscar trabajos
Yıldızla|Star|Markieren|Ajouter aux favoris|Destacar
Seçenekler|Options|Optionen|Options|Opciones
Aç|Open|Öffnen|Ouvrir|Abrir
Yeniden adlandır|Rename|Umbenennen|Renommer|Renombrar
Çalışmayı yeniden adlandır|Rename work|Arbeit umbenennen|Renommer le travail|Renombrar trabajo
Çoğalt|Duplicate|Duplizieren|Dupliquer|Duplicar
Yeni klasöre taşı|Move to new folder|In neuen Ordner|Vers un nouveau dossier|A una carpeta nueva
Yeni klasör|New folder|Neuer Ordner|Nouveau dossier|Carpeta nueva
Klasörün adını yaz.|Name the folder.|Ordnernamen eingeben.|Nommez le dossier.|Escribe el nombre.
Klasörden çıkar|Remove from folder|Aus Ordner entfernen|Retirer du dossier|Quitar de la carpeta
Sil|Delete|Löschen|Supprimer|Eliminar
Eşleşen çalışma yok|No matching work|Keine passende Arbeit|Aucun travail trouvé|Sin coincidencias
Aramayı ya da bölümü değiştir.|Change the search or section.|Suche oder Bereich ändern.|Changez la recherche ou la section.|Cambia la búsqueda o la sección.
Kütüphanen seni bekliyor|Your library is ready|Deine Bibliothek ist bereit|Votre bibliothèque vous attend|Tu biblioteca te espera
Bir PDF aç ya da çizmeye başla. Çalışmaların kendiliğinden buraya gelir.|Open a PDF or start drawing. Your work appears here by itself.|PDF öffnen oder loszeichnen. Arbeiten erscheinen hier von selbst.|Ouvrez un PDF ou dessinez. Vos travaux arrivent ici.|Abre un PDF o dibuja. Tu trabajo aparece aquí solo.
Kütüphaneyi aç|Open library|Bibliothek öffnen|Ouvrir la bibliothèque|Abrir biblioteca
Çizdiğin her şey kendiliğinden buraya kaydedilir. Bir karta dokunup kaldığın yerden sürdür.|Everything you draw is saved here. Tap a card to continue.|Alles wird hier gespeichert. Karte antippen und weitermachen.|Tout est enregistré ici. Touchez une carte pour reprendre.|Todo se guarda aquí. Toca una tarjeta para seguir.
Yedek hazırlanıyor|Preparing backup|Sicherung wird erstellt|Préparation de la sauvegarde|Preparando la copia
Yedek yükleniyor|Restoring backup|Wird wiederhergestellt|Restauration|Restaurando la copia
Yedek yüklensin mi?|Restore this backup?|Sicherung wiederherstellen?|Restaurer cette sauvegarde ?|¿Restaurar esta copia?
Şimdiki çalışmaların silinmez. Aynı çalışma varsa yeni olan kalır.|Your current work is kept. For duplicates, the newer one stays.|Vorhandene Arbeiten bleiben. Bei Dopplung gilt die neuere.|Vos travaux restent. En cas de doublon, le plus récent est gardé.|Tu trabajo se conserva. Si se repite, queda el más nuevo.
Yükle|Restore|Wiederherstellen|Restaurer|Restaurar
Yedekteki kalem ayarların ve tercihlerin de uygulansın mı? Uygulama yeniden açılır.|Apply the pens and preferences from the backup too? The app will restart.|Auch Stifte und Einstellungen übernehmen? Die App startet neu.|Appliquer aussi stylos et préférences ? L'application redémarre.|¿Aplicar también lápices y preferencias? La app se reinicia.
Ayarları da yükle|Restore settings too|Auch Einstellungen|Réglages aussi|También ajustes
Yalnız çalışmalar|Only work|Nur Arbeiten|Travaux seuls|Solo trabajos
Dışa Aktar|Export|Exportieren|Exporter|Exportar
Bütün sayfalar, baskı kalitesinde|All pages, print quality|Alle Seiten, Druckqualität|Toutes les pages, qualité impression|Todas las páginas, calidad de impresión
Resim olarak|As an image|Als Bild|En image|Como imagen
Vektör, Figma ve Illustrator için|Vector, for Figma and Illustrator|Vektor für Figma und Illustrator|Vectoriel, pour Figma et Illustrator|Vectorial, para Figma e Illustrator
Notis projesi|Notis project|Notis-Projekt|Projet Notis|Proyecto Notis
Sonradan düzenlenebilir|Editable later|Später bearbeitbar|Modifiable plus tard|Editable después
Yazdır|Print|Drucken|Imprimer|Imprimir
Gerçek kâğıt ölçüsünde|At real paper size|In echter Papiergröße|Au format papier réel|A tamaño real
Kaydet|Save|Speichern|Enregistrer|Guardar
Panoya kopyala|Copy|Kopieren|Copier|Copiar
Resim panoya kopyalandı|Image copied|Bild kopiert|Image copiée|Imagen copiada
Sayfa aralığı|Page range|Seitenbereich|Plage de pages|Intervalo de páginas
Kapsam|Area|Bereich|Zone|Área
Bu sayfa|This page|Diese Seite|Cette page|Esta página
Yalnız çizim|Drawing only|Nur Zeichnung|Dessin seul|Solo el dibujo
Seçili nesneler|Selection|Auswahl|Sélection|Selección
Boyut|Size|Größe|Taille|Tamaño
Ekran|Screen|Bildschirm|Écran|Pantalla
Yüksek|High|Hoch|Élevée|Alta
Çok yüksek|Very high|Sehr hoch|Très élevée|Muy alta
Zemin|Background|Hintergrund|Fond|Fondo
Kâğıt|Paper|Papier|Papier|Papel
Saydam|Transparent|Transparent|Transparent|Transparente
Sayfa adı|Page name|Seitenname|Nom de la page|Nombre de página
Değiştir|Change|Ändern|Modifier|Cambiar
Özellikler|Properties|Eigenschaften|Propriétés|Propiedades
şu an açık|open now|gerade offen|ouvert|abierto ahora
Sil (geri alınabilir)|Delete (can be undone)|Löschen (umkehrbar)|Supprimer (annulable)|Eliminar (se puede deshacer)
Sonuç yok|No results|Keine Treffer|Aucun résultat|Sin resultados
Önceki (Shift+Enter)|Previous (Shift+Enter)|Zurück (Umschalt+Enter)|Précédent (Maj+Entrée)|Anterior (Mayús+Intro)
Sonraki (Enter)|Next (Enter)|Weiter (Enter)|Suivant (Entrée)|Siguiente (Intro)
Kapat (Esc)|Close (Esc)|Schließen (Esc)|Fermer (Échap)|Cerrar (Esc)
Kütüphane yedeği al|Back up library|Bibliothek sichern|Sauvegarder la bibliothèque|Copia de la biblioteca
PDF içinde ara|Find in PDF|Im PDF suchen|Rechercher dans le PDF|Buscar en el PDF
Tarih|Date|Datum|Date|Fecha
Konu|Topic|Thema|Sujet|Tema
Ders|Course|Fach|Cours|Asignatura
Notlar|Notes|Notizen|Notes|Notas
Özet|Summary|Zusammenfassung|Résumé|Resumen
Çözüm|Solution|Lösung|Solution|Solución
Cevap|Answer|Antwort|Réponse|Respuesta
Kelime|Word|Wort|Mot|Palabra
Anlam|Meaning|Bedeutung|Sens|Significado
Örnek cümle|Example|Beispielsatz|Exemple|Ejemplo
Program|Schedule|Ablauf|Programme|Horario
Öncelikler|Priorities|Prioritäten|Priorités|Prioridades
Hafta|Week|Woche|Semaine|Semana
Ay|Month|Monat|Mois|Mes
Dijital Pergel|Digital compass|Digitaler Zirkel|Compas numérique|Compás digital
Eskiz — serbest el|Sketch, freehand|Skizze, freihändig|Croquis, main levée|Boceto a mano alzada
Hafif|Light|Leicht|Léger|Ligero
Dengeli|Balanced|Ausgewogen|Équilibré|Equilibrado
Maksimum|Maximum|Maximum|Maximum|Máximo
Gece Mavisi|Midnight blue|Nachtblau|Bleu nuit|Azul noche
Buz Mavisi|Ice blue|Eisblau|Bleu glacier|Azul hielo
Bordo|Burgundy|Bordeaux|Bordeaux|Burdeos
Saf Beyaz|Pure white|Reinweiß|Blanc pur|Blanco puro
Standart|Standard|Standard|Standard|Estándar
Derin|Deep|Tief|Profond|Profundo
Keskin|Sharp|Scharf|Net|Nítido
Zarif|Subtle|Dezent|Discret|Sutil
Belirgin|Pronounced|Deutlich|Marqué|Marcado
Temel|Basic|Grundlagen|De base|Básico
Kanban panosu|Kanban board|Kanban-Tafel|Tableau Kanban|Tablero Kanban
Yer imleri|Bookmarks|Lesezeichen|Signets|Marcadores
TAHTA|BOARD|TAFEL|TABLEAU|PIZARRA
Proje|Project|Projekt|Projet|Proyecto
Yapılacak|To do|Zu tun|À faire|Por hacer
Sürüyor|In progress|In Arbeit|En cours|En curso
Katılanlar|Attendees|Teilnehmer|Participants|Asistentes
Akılda kalacaklar|Key points|Merkpunkte|À retenir|Puntos clave
Bitiş|Due|Fällig|Échéance|Fin
Kararlar ve görevler|Decisions and tasks|Beschlüsse und Aufgaben|Décisions et tâches|Decisiones y tareas
Çalışma kütüphaneden silinecek. Bu işlem geri alınamaz.|This work will be deleted from the library. This cannot be undone.|Die Arbeit wird aus der Bibliothek gelöscht. Das lässt sich nicht rückgängig machen.|Ce travail sera supprimé de la bibliothèque. C'est irréversible.|El trabajo se eliminará de la biblioteca. No se puede deshacer.
Disk dolu, çalışma kaydedilemedi. Yer açıp yeniden dene.|Disk full, work not saved. Free some space and try again.|Datenträger voll, nicht gespeichert. Bitte Platz schaffen.|Disque plein, travail non enregistré. Libérez de l'espace.|Disco lleno, no se guardó. Libera espacio e inténtalo.
Çalışma kaydedilemedi. Birazdan yeniden denenecek.|Work not saved. It will retry shortly.|Nicht gespeichert. Neuer Versuch folgt gleich.|Travail non enregistré. Nouvel essai bientôt.|No se guardó. Se reintentará en breve.
Mürekkep Yoğunluğu|Ink density|Tintendichte|Densité de l'encre|Densidad de tinta
Sorumlu|Owner|Zuständig|Responsable|Responsable
İpuçları ve sorular|Cues and questions|Stichworte und Fragen|Indices et questions|Pistas y preguntas
`;
  function boot() {
    const api = window.proI18n; if (!api) return;
    const o = {}; L.trim().split('\n').forEach(s => { const p = s.split('|'); if (p.length === 5) o[p[0]] = p.slice(1); else console.warn('[dil] eksik satır:', p[0]) });
    Object.assign(api.dict, o);
    if (Array.isArray(api.rules)) KURAL.forEach(k => api.rules.push(k));
    try { api.apply && api.apply() } catch (_) { }
  }
  const KURAL = [
    [/^Renk alındı: (.+)$/, ['Colour picked: $1', 'Farbe aufgenommen: $1', 'Couleur prélevée : $1', 'Color tomado: $1']],
    [/^(\d+) sayfa$/, ['$1 pages', '$1 Seiten', '$1 pages', '$1 páginas']],
    [/^(\d+) kayıt$/, ['$1 saved', '$1 gespeichert', '$1 enregistrés', '$1 guardados']],
    [/^Katman (\d+)$/, ['Layer $1', 'Ebene $1', 'Calque $1', 'Capa $1']],
    [/^(\d+) dk önce$/, ['$1 min ago', 'vor $1 Min.', 'il y a $1 min', 'hace $1 min']],
    [/^(\d+) sa önce$/, ['$1 h ago', 'vor $1 Std.', 'il y a $1 h', 'hace $1 h']],
    [/^(\d+) gün önce$/, ['$1 days ago', 'vor $1 Tagen', 'il y a $1 jours', 'hace $1 días']],
    [/^(\d+) sayfa eklendi$/, ['$1 pages added', '$1 Seiten hinzugefügt', '$1 pages ajoutées', '$1 páginas añadidas']],
    [/^(\d+) çalışma yüklendi$/, ['$1 works restored', '$1 Arbeiten wiederhergestellt', '$1 travaux restaurés', '$1 trabajos restaurados']],
    [/^(.+) — açmak için dokun$/, ['$1, tap to open', '$1, zum Öffnen tippen', '$1, toucher pour ouvrir', '$1, toca para abrir']],
    [/^Toplam alan: ([\d.]+) GB · %([\d.]+) dolu$/, ['Total space: $1 GB · $2% used', 'Gesamt: $1 GB · $2 % belegt', 'Espace total : $1 Go · $2 % utilisé', 'Espacio total: $1 GB · $2 % usado']],
    [/^· Özel tema açık.*$/, ['· Custom theme on', '· Eigenes Design an', '· Thème personnalisé activé', '· Tema propio activado']]
  ];
  boot();
})();
