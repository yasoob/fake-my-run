export const SITE_ORIGIN = "https://fakemyrun.yasoob.me";

export type SeoPageId =
  | "home"
  | "locale-id"
  | "locale-vi"
  | "locale-pt"
  | "locale-es"
  | "locale-fr"
  | "locale-de"
  | "locale-it"
  | "locale-pl"
  | "locale-nl"
  | "locale-th"
  | "locale-tr";

export interface SeoFaqItem {
  question: string;
  answer: string;
}

export interface SeoGuideStep {
  title: string;
  body: string;
}

export interface SeoPageConfig {
  id: SeoPageId;
  slug: string;
  lang: string;
  langLabel: string;
  hreflangGroup: "home-i18n";
  title: string;
  description: string;
  keywords: string;
  h1: string;
  subtitle: string;
  priority: string;
  guideHeading: string;
  guideIntro: string;
  guideSteps: SeoGuideStep[];
  faqs: SeoFaqItem[];
}

export const SEO_PAGES: SeoPageConfig[] = [
  {
    id: "home",
    slug: "",
    lang: "en",
    langLabel: "English",
    hreflangGroup: "home-i18n",
    title: "Fake My Run (Free) - Fake Strava GPX Route & Stats Generator",
    description:
      "100% free, no sign-up, no limits. Draw custom running, cycling, walking, or hiking routes on a map and generate realistic GPX & FIT files or transparent Strava stats overlay PNGs.",
    keywords:
      "fake run, GPX generator, fake GPX, Strava fake run, running route generator, GPX file creator, fake activity, fake running route",
    h1: "Fake My Run — Free GPX, FIT & Strava Stats Generator",
    subtitle:
      "Draw custom running, cycling, walking, or hiking routes on a real map, snap them to roads, tune pace and sensor realism, and export GPX, Garmin FIT, or transparent PNG overlays.",
    priority: "1.0",
    guideHeading: "How to Generate a Realistic Activity in 3 Steps",
    guideIntro:
      "Everything runs locally in your browser with no sign-up, no watermarks, and no usage limits.",
    guideSteps: [
      {
        title: "1. Draw or Generate Your Route",
        body: "Search any city or neighborhood, click waypoints manually, or pick a Circle, Heart, or Star template with optional distance presets. Click Align Path to Road to snap points to real streets and trails.",
      },
      {
        title: "2. Customize Pace, Elevation & Sensors",
        body: "Select Run, Ride, Walk, or Hike, set your target pace or speed, pick a date and start time, and open Realism & Sensors to tune pace variability, elevation-adjusted pace, GPS drift, heart rate, and cadence.",
      },
      {
        title: "3. Export GPX, FIT, or Overlay PNG",
        body: "Download a GPX 1.1 or Garmin FIT 2.0 file ready to upload to Strava or Garmin Connect, or open the Stats Overlay PNG studio to save a transparent or photo-background graphic (Sticker, Story, Square, or Feed Card) for Instagram Stories and videos.",
      },
    ],
    faqs: [
      {
        question: "What is Fake My Run?",
        answer:
          "Fake My Run is a free tool that lets you draw custom running routes on a map and generate realistic GPX files. You can configure pace, elevation gain, and variability to create authentic-looking activities for Strava, Garmin, and other fitness apps.",
      },
      {
        question: "How do I create a fake run?",
        answer:
          "Search for a location, then either draw a route manually or use shape templates (circle, heart) to generate a route automatically. Adjust your pace, distance, and elevation settings, then download the GPX file.",
      },
      {
        question: "How do I upload a GPX file to Strava?",
        answer:
          'Log in to Strava, click the "+" icon in the top navigation, select "Upload activity," then choose your downloaded .gpx file. Add a name and activity type, then save. Your fake run will appear in your feed.',
      },
      {
        question: "Is Fake My Run free?",
        answer:
          "Yes, completely free. No tokens, no subscriptions, no account required. Just draw your route and download the GPX file.",
      },
      {
        question: "What makes the generated GPX files realistic?",
        answer:
          "The tool snaps routes to real roads, uses actual terrain elevation data, and adds pace variability so the activity doesn't look artificially uniform. Timestamps are calculated based on your configured pace.",
      },
      {
        question: "What fitness apps are supported?",
        answer:
          "Any app that accepts GPX files — including Strava, Garmin Connect, Nike Run Club, Adidas Running, Komoot, and more.",
      },
      {
        question: "Does the route snap to real roads?",
        answer:
          'Yes. The "Align Path to Road" feature automatically snaps your drawn route to actual streets and paths, making the result look like a real run.',
      },
      {
        question: "Can I draw heart or circle shaped routes?",
        answer:
          "Yes! The app includes shape templates for circles and hearts. Just select a shape from the Draw Tool panel and it will generate the route automatically based on your current map view.",
      },
      {
        question: "Can I create routes anywhere in the world?",
        answer:
          "Yes. Search for any city, neighborhood, or landmark and draw your route there. The tool works with global map data, so you can generate fake runs in any location worldwide.",
      },
      {
        question: "What is a GPX file?",
        answer:
          "GPX (GPS Exchange Format) is a standard file format for storing GPS data like routes, tracks, and waypoints. It's universally supported by fitness apps including Strava, Garmin Connect, and Nike Run Club for importing activities.",
      },
      {
        question: "Will my fake run look real on Strava?",
        answer:
          "Yes. The generated GPX includes realistic pace variations, accurate elevation data from real terrain, and proper timestamps. The route follows actual roads and paths, making it indistinguishable from a real recorded activity.",
      },
      {
        question: "Can I customize the pace and distance?",
        answer:
          "Absolutely. Use the pace slider to set your target speed (in min/km), adjust pace variability to add natural fluctuations, and draw any route length you want. The tool calculates realistic split times automatically.",
      },
      {
        question: "Do I need to create an account?",
        answer:
          "No. Fake My Run works entirely in your browser with no sign-up, no login, and no personal data collected. Just open the app and start drawing your route.",
      },
      {
        question: "How do I upload a GPX file to Garmin Connect?",
        answer:
          'Log in to Garmin Connect, go to Activities, click "Import" in the top right, then select your .gpx file. Garmin will process it and add it to your activity history with all the route and pace data.',
      },
      {
        question:
          "Can I create a transparent Strava stats overlay PNG for Instagram Stories?",
        answer:
          "Yes. Open the Stats Overlay PNG studio to generate a high-resolution transparent or photo-background PNG in Sticker, 9:16 Instagram Story, 1:1 square, or Feed Card layout with your distance, pace or speed, time, elevation, and optional route trace. You can even create a stats-only overlay without drawing a route.",
      },
      {
        question: "Does Fake My Run support cycling, walking, and hiking?",
        answer:
          "Yes. Switch between Run, Ride, Walk, and Hike in the activity selector. Each sport automatically adjusts road-snapping profiles, pace or speed units (km/h and mph for rides), and realistic heart rate and cadence defaults.",
      },
      {
        question: "Can I export FIT files with heart rate and cadence?",
        answer:
          "Yes. Expand the Realism & Sensors section to customize heart rate, cadence, GPS drift, and elevation-adjusted pace, then download a Garmin FIT 2.0 (.fit) or GPX (.gpx) activity file ready for Strava and Garmin Connect.",
      },
      {
        question: "Can I upload and edit an existing GPX file?",
        answer:
          "Yes. Click Import GPX on the map to load any existing .gpx track, inspect or adjust its sport, pace, date, description, and sensor settings, re-align it to roads, and re-export as GPX, FIT, or a transparent stats overlay PNG.",
      },
    ],
  },
  {
    id: "locale-id",
    slug: "id",
    lang: "id",
    langLabel: "Bahasa Indonesia",
    hreflangGroup: "home-i18n",
    title:
      "Fake My Run Gratis — Buat Rute Lari GPX, FIT & Overlay Strava PNG",
    description:
      "Gratis 100%, tanpa login dan tanpa batas. Buat rute lari, sepeda, jalan, atau mendaki di peta dengan data elevasi medan otomatis dan pace adaptif elevasi, lalu unduh GPX, FIT, atau overlay Strava PNG transparan dan berlatar foto.",
    keywords:
      "buat rute lari, buat rute lari gpx, fake strava gratis, strava palsu, overlay strava png, generator gpx strava, edit file gpx",
    h1: "Fake My Run — Buat Rute Lari GPX & Overlay Strava Gratis",
    subtitle:
      "Buat rute lari, gowes, jalan kaki, atau hiking di peta asli dengan elevasi medan otomatis, sesuaikan pace, detak jantung, dan pace adaptif elevasi, lalu ekspor ke GPX, Garmin FIT, atau overlay PNG transparan maupun berlatar foto.",
    priority: "0.8",
    guideHeading: "Cara Buat Rute Lari GPX & Overlay Strava dalam 3 Langkah",
    guideIntro:
      "Semua proses berjalan langsung di browser Anda — gratis sepenuhnya tanpa daftar akun dan tanpa watermark.",
    guideSteps: [
      {
        title: "1. Gambar Rute atau Pilih Pola Bentuk",
        body: "Cari lokasi kota atau taman mana saja di peta, klik titik rute secara manual, atau pilih pola Lingkaran, Hati, maupun Bintang. Gunakan tombol Align Path to Road agar rute mengikuti jalan asli.",
      },
      {
        title: "2. Atur Pace, Waktu & Sensor Realistis",
        body: "Pilih olahraga (Run, Ride, Walk, Hike), atur pace atau kecepatan, tanggal, dan jam mulai. Buka Realism & Sensors untuk mengatur variasi pace, pace adaptif elevasi medan asli, heart rate, dan cadence.",
      },
      {
        title: "3. Unduh GPX, Garmin FIT, atau Overlay PNG",
        body: "Unduh file .gpx atau .fit untuk diunggah ke Strava dan Garmin Connect, atau buka Stats Overlay PNG untuk membuat stiker transparan maupun Feed Card berlatar foto untuk Instagram Story dan CapCut.",
      },
    ],
    faqs: [
      {
        question: "Apakah Fake My Run benar-benar gratis?",
        answer:
          "Ya, 100% gratis tanpa perlu membuat akun, tanpa langganan, dan tanpa batas unduhan file GPX, FIT, maupun overlay PNG.",
      },
      {
        question: "Bagaimana cara upload file GPX ke Strava?",
        answer:
          'Buka strava.com lewat browser, klik ikon "+" di kanan atas, pilih "Upload Activity", masuk ke tab "File", lalu pilih file .gpx atau .fit yang baru Anda unduh.',
      },
      {
        question: "Apakah bisa membuat stiker overlay Strava PNG transparan?",
        answer:
          "Bisa. Klik Stats Overlay PNG untuk memilih layout Sticker, Story 9:16, Square 1:1, atau Feed Card dengan latar transparan maupun foto Anda sendiri tanpa watermark, cocok untuk Instagram Story, TikTok, dan CapCut.",
      },
      {
        question: "Apakah rute otomatis mengikuti jalan asli?",
        answer:
          'Ya. Klik tombol "Align Path to Road" agar titik yang Anda gambar menyesuaikan jalan raya, trotoar, atau jalur sepeda yang sebenarnya beserta data elevasi medan.',
      },
      {
        question: "Apakah mendukung bersepeda dan ekspor file FIT?",
        answer:
          "Ya. Pilih mode Ride untuk bersepeda dengan satuan km/h atau mph dan cadence RPM, lalu unduh sebagai file Garmin FIT 2.0 (.fit) atau GPX (.gpx) lengkap dengan data detak jantung.",
      },
    ],
  },
  {
    id: "locale-vi",
    slug: "vi",
    lang: "vi",
    langLabel: "Tiếng Việt",
    hreflangGroup: "home-i18n",
    title:
      "Fake My Run Miễn Phí — Tạo File GPX Chạy Bộ, FIT & Overlay Strava",
    description:
      "Miễn phí 100%, không cần đăng ký. Vẽ cung đường chạy bộ, đạp xe, đi bộ trên bản đồ thực, tùy chỉnh pace, nhịp tim và độ cao rồi tải file GPX, FIT hoặc ảnh PNG thống kê Strava trong suốt.",
    keywords:
      "fake strava miễn phí, tạo file gpx chạy bộ, chạy bộ ảo strava, ảnh thống kê strava png, chỉnh sửa file gpx",
    h1: "Fake My Run — Công Cụ Tạo File GPX Chạy Bộ & Overlay Strava Miễn Phí",
    subtitle:
      "Vẽ cung đường chạy bộ, đạp xe, đi bộ hoặc leo núi ngay trên bản đồ, bám sát đường thực tế, tùy chỉnh pace và nhịp tim rồi xuất file GPX, Garmin FIT hoặc ảnh PNG trong suốt.",
    priority: "0.8",
    guideHeading: "3 Bước Tạo File GPX Chạy Bộ Thực Tế Cho Strava",
    guideIntro:
      "Mọi thao tác xử lý ngay trên trình duyệt của bạn, hoàn toàn miễn phí và không gắn logo bản quyền.",
    guideSteps: [
      {
        title: "1. Vẽ Cung Đường Hoặc Chọn Hình Mẫu",
        body: "Tìm bất kỳ thành phố hay công viên nào, chấm điểm vẽ thủ công hoặc chọn mẫu Hình Tròn, Trái Tim, Ngôi Sao. Bấm Align Path to Road để tuyến đường khớp với đường phố thực tế.",
      },
      {
        title: "2. Tùy Chỉnh Pace, Thời Gian & Cảm Biến",
        body: "Chọn bộ môn (Run, Ride, Walk, Hike), chỉnh pace hoặc tốc độ, ngày giờ bắt đầu và bật Realism & Sensors để thiết lập dao động pace, nhịp tim (HR), guồng chân (cadence) và độ lệch GPS.",
      },
      {
        title: "3. Tải File GPX, Garmin FIT Hoặc Ảnh Overlay PNG",
        body: "Tải file .gpx hoặc .fit để tải lên Strava và Garmin Connect, hoặc mở Stats Overlay PNG để lưu ảnh thống kê nền trong suốt ghép vào Story Instagram hay video CapCut.",
      },
    ],
    faqs: [
      {
        question: "Fake My Run có miễn phí và cần đăng nhập không?",
        answer:
          "Hoàn toàn miễn phí, không cần tạo tài khoản và không giới hạn số lần tải file GPX, FIT hay ảnh thống kê PNG.",
      },
      {
        question: "Cách tải file GPX lên Strava như thế nào?",
        answer:
          'Đăng nhập strava.com trên trình duyệt, bấm biểu tượng dấu "+" ở góc trên bên phải, chọn "Upload Activity", chuyển sang mục "File" và chọn file .gpx hoặc .fit vừa tạo.',
      },
      {
        question: "File GPX tạo ra có giống hoạt động chạy thật không?",
        answer:
          "Có. Tuyến đường bám theo đường thực, lấy độ cao địa hình thật, tự động biến thiên pace theo độ dốc và bổ sung nhịp tim cùng guồng chân giúp dữ liệu tự nhiên như đồng hồ GPS.",
      },
      {
        question: "Tôi có thể tạo ảnh thống kê Strava nền trong suốt không?",
        answer:
          "Có. Mở Stats Overlay PNG để xuất ảnh PNG độ phân giải cao dạng Sticker, Story 9:16 hoặc Vuông 1:1 có nền trong suốt, dễ dàng chèn vào Instagram Story hoặc CapCut.",
      },
      {
        question: "Công cụ có hỗ trợ chỉnh sửa file GPX có sẵn không?",
        answer:
          "Có. Bấm Import GPX trên bản đồ để tải file .gpx hiện có, chỉnh sửa lại pace, ngày giờ, tên hoạt động hoặc chuyển đổi sang định dạng Garmin FIT (.fit).",
      },
    ],
  },
  {
    id: "locale-pt",
    slug: "pt",
    lang: "pt",
    langLabel: "Português",
    hreflangGroup: "home-i18n",
    title:
      "Fake My Run Grátis — Criar Corrida Falsa no Strava, GPX, FIT e PNG",
    description:
      "100% gratuito e sem cadastro. Desenhe rotas de corrida, pedal, caminhada ou trilha no mapa, ajuste pace, elevação e sensores e baixe arquivos GPX, FIT ou adesivo PNG transparente estilo Strava.",
    keywords:
      "strava corrida fake, criar corrida falsa strava, gerador gpx gratis, gerar gpx strava, overlay strava png transparente",
    h1: "Fake My Run — Gerador Grátis de Corrida GPX e Overlay para Strava",
    subtitle:
      "Desenhe percursos de corrida, ciclismo, caminhada ou trilha em ruas reais, ajuste pace, batimentos e altimetria e exporte em GPX, Garmin FIT ou PNG transparente para Stories.",
    priority: "0.8",
    guideHeading: "Como Gerar uma Atividade GPX Realista em 3 Passos",
    guideIntro:
      "Tudo funciona direto no navegador, sem precisar criar conta, sem limites e sem marca d'água.",
    guideSteps: [
      {
        title: "1. Desenhe o Percurso ou Escolha um Formato",
        body: "Busque qualquer cidade ou parque, clique no mapa para traçar manualmente ou use os moldes de Círculo, Coração e Estrela. Clique em Align Path to Road para ajustar às ruas reais.",
      },
      {
        title: "2. Ajuste Pace, Data e Sensores",
        body: "Escolha Run, Ride, Walk ou Hike, defina o ritmo (min/km) ou velocidade (km/h), a data e o horário, e personalize variação de pace, frequência cardíaca e cadência em Realism & Sensors.",
      },
      {
        title: "3. Baixe GPX, Garmin FIT ou Overlay PNG",
        body: "Exporte o arquivo .gpx ou .fit pronto para subir no Strava e Garmin Connect, ou abra o Stats Overlay PNG para baixar um adesivo transparente para Instagram Stories e TikTok.",
      },
    ],
    faqs: [
      {
        question: "O Fake My Run é realmente grátis?",
        answer:
          "Sim, totalmente gratuito. Não exige cadastro, assinatura nem créditos, e você pode gerar quantos arquivos GPX, FIT e overlays PNG quiser.",
      },
      {
        question: "Como subir o arquivo GPX ou FIT no Strava?",
        answer:
          'Acesse strava.com pelo navegador, clique no ícone "+" no canto superior direito, escolha "Carregar atividade", selecione a aba "Arquivo" e envie o .gpx ou .fit baixado.',
      },
      {
        question: "O percurso segue ruas e elevação reais?",
        answer:
          'Sim. A função "Align Path to Road" alinha o trajeto a ruas e ciclovias reais, puxa a altimetria do terreno e varia o ritmo naturalmente em subidas e descidas.',
      },
      {
        question: "Consigo criar um adesivo PNG transparente de corrida para Stories?",
        answer:
          "Sim. Abra o Stats Overlay PNG para gerar imagens transparentes nos formatos Sticker, Story 9:16 ou Quadrado 1:1 com distância, pace, tempo, elevação e traçado opcional da rota.",
      },
      {
        question: "Funciona para ciclismo e edição de GPX já existente?",
        answer:
          "Sim. Você pode alternar para o modo Ride (ciclismo com km/h e cadência em RPM) ou clicar em Import GPX para editar ritmo, data e detalhes de qualquer arquivo .gpx.",
      },
    ],
  },
  {
    id: "locale-es",
    slug: "es",
    lang: "es",
    langLabel: "Español",
    hreflangGroup: "home-i18n",
    title:
      "Fake My Run Gratis — Crear Carrera Falsa en Strava, GPX, FIT y PNG",
    description:
      "100% gratis, sin registro ni límites. Dibuja rutas de running, ciclismo, caminata o senderismo en el mapa, ajusta ritmo y desnivel y descarga archivos GPX, FIT o stickers PNG transparentes.",
    keywords:
      "strava falso, crear carrera falsa strava, generador gpx gratis, editar archivo gpx, overlay strava png transparente",
    h1: "Fake My Run — Generador Gratis de Rutas GPX y Overlay para Strava",
    subtitle:
      "Traza rutas de carrera, ciclismo, caminata o senderismo sobre calles reales, ajusta ritmo, pulso y desnivel, y exporta archivos GPX, Garmin FIT o gráficos PNG transparentes.",
    priority: "0.8",
    guideHeading: "Cómo Crear una Actividad GPX Realista en 3 Pasos",
    guideIntro:
      "Funciona directamente en tu navegador, sin cuentas, sin límites y sin marcas de agua.",
    guideSteps: [
      {
        title: "1. Dibuja tu Ruta o Elige una Forma",
        body: "Busca cualquier ciudad o parque, marca puntos manualmente o usa las plantillas de Círculo, Corazón o Estrella. Pulsa Align Path to Road para ajustar el recorrido a calles reales.",
      },
      {
        title: "2. Configura Ritmo, Fecha y Sensores",
        body: "Selecciona Run, Ride, Walk o Hike, ajusta el ritmo o la velocidad, la fecha y hora de inicio, y personaliza variabilidad de ritmo, frecuencia cardíaca y cadencia en Realism & Sensors.",
      },
      {
        title: "3. Descarga GPX, Garmin FIT u Overlay PNG",
        body: "Exporta un archivo .gpx o .fit listo para Strava y Garmin Connect, o abre Stats Overlay PNG para crear un sticker transparente para Instagram Stories, Reels o CapCut.",
      },
    ],
    faqs: [
      {
        question: "¿Fake My Run es completamente gratis?",
        answer:
          "Sí, es 100% gratuito, sin registro, sin suscripciones y sin límites de descarga para archivos GPX, FIT ni imágenes PNG transparentes.",
      },
      {
        question: "¿Cómo subo un archivo GPX o FIT a Strava?",
        answer:
          'Inicia sesión en strava.com desde el navegador, haz clic en el icono "+" arriba a la derecha, elige "Subir actividad", entra en la pestaña "Archivo" y selecciona tu .gpx o .fit.',
      },
      {
        question: "¿La ruta se ajusta a calles reales y desnivel verdadero?",
        answer:
          'Sí. Con "Align Path to Road" el trazado sigue calles y senderos reales, obtiene el perfil de elevación del terreno y ajusta el ritmo de forma natural en subidas y bajadas.',
      },
      {
        question: "¿Puedo generar un overlay PNG transparente para Instagram Stories?",
        answer:
          "Sí. Abre Stats Overlay PNG para exportar un Sticker transparente, formato Story 9:16 o Cuadrado 1:1 con distancia, ritmo o velocidad, tiempo, desnivel y silueta opcional de la ruta.",
      },
      {
        question: "¿Sirve para ciclismo y para editar un GPX que ya tengo?",
        answer:
          "Sí. Cambia a modo Ride para rutas en bicicleta con km/h y cadencia RPM, o usa Import GPX para modificar ritmo, fecha, título y convertir un .gpx existente a formato FIT.",
      },
    ],
  },
  {
    id: "locale-fr",
    slug: "fr",
    lang: "fr",
    langLabel: "Français",
    hreflangGroup: "home-i18n",
    title:
      "Fake My Run Gratuit — Créer un Faux Run Strava, GPX, FIT & Overlay PNG",
    description:
      "100% gratuit, sans inscription ni limite. Tracez un parcours de course, vélo, marche ou randonnée sur la carte, réglez l'allure et le dénivelé, puis exportez en GPX, FIT ou sticker PNG transparent.",
    keywords:
      "faux strava, faux run strava, generateur gpx gratuit, creer parcours gpx strava, overlay strava png transparent",
    h1: "Fake My Run — Générateur GPX, FIT & Overlay Strava Gratuit",
    subtitle:
      "Dessinez un parcours de course, vélo, marche ou randonnée sur de vraies routes, ajustez allure, cardio et dénivelé, puis téléchargez un fichier GPX, Garmin FIT ou un PNG transparent.",
    priority: "0.8",
    guideHeading: "Créer une Activité GPX Réaliste en 3 Étapes",
    guideIntro:
      "Tout s'exécute directement dans votre navigateur, sans compte, sans limite et sans filigrane.",
    guideSteps: [
      {
        title: "1. Tracez un Parcours ou Choisissez une Forme",
        body: "Recherchez n'importe quelle ville, placez vos points à la main ou utilisez les modèles Cercle, Cœur et Étoile. Cliquez sur Align Path to Road pour coller le tracé aux vraies rues.",
      },
      {
        title: "2. Réglez l'Allure, la Date et les Capteurs",
        body: "Sélectionnez Run, Ride, Walk ou Hike, choisissez votre allure ou vitesse, la date et l'heure, puis ajustez variabilité d'allure, fréquence cardiaque et cadence dans Realism & Sensors.",
      },
      {
        title: "3. Exportez en GPX, Garmin FIT ou Overlay PNG",
        body: "Téléchargez un fichier .gpx ou .fit compatible Strava et Garmin Connect, ou ouvrez Stats Overlay PNG pour créer un sticker transparent pour Instagram Stories ou CapCut.",
      },
    ],
    faqs: [
      {
        question: "Fake My Run est-il vraiment gratuit ?",
        answer:
          "Oui, entièrement gratuit, sans inscription ni abonnement, avec des exports illimités en GPX, FIT et PNG transparent.",
      },
      {
        question: "Comment importer un fichier GPX ou FIT sur Strava ?",
        answer:
          'Connectez-vous sur strava.com dans votre navigateur, cliquez sur le bouton "+" en haut à droite, choisissez "Télécharger une activité", ouvrez l\'onglet "Fichier" et sélectionnez votre .gpx ou .fit.',
      },
      {
        question: "Le tracé suit-il de vraies routes avec le relief réel ?",
        answer:
          'Oui. L\'option "Align Path to Road" aligne votre tracé sur les rues et chemins réels, récupère le dénivelé du terrain et adapte naturellement l\'allure dans les côtes.',
      },
      {
        question: "Puis-je créer un overlay PNG transparent pour mes Stories ?",
        answer:
          "Oui. Ouvrez Stats Overlay PNG pour générer un Sticker transparent, une Story 9:16 ou un visuel Carré 1:1 affichant distance, allure, durée, dénivelé et tracé optionnel.",
      },
      {
        question: "L'outil gère-t-il le vélo et l'édition d'un fichier GPX existant ?",
        answer:
          "Oui. Passez en mode Ride pour le vélo (vitesse en km/h et cadence en tr/min) ou cliquez sur Import GPX pour modifier la date, l'allure ou convertir un .gpx en fichier Garmin FIT.",
      },
    ],
  },
  {
    id: "locale-de",
    slug: "de",
    lang: "de",
    langLabel: "Deutsch",
    hreflangGroup: "home-i18n",
    title:
      "Fake My Run Kostenlos — Fake Strava Lauf, GPX, FIT & PNG Overlay",
    description:
      "100% kostenlos, ohne Anmeldung und ohne Limits. Zeichne Lauf-, Rad-, Geh- oder Wanderrouten auf der Karte, passe Pace, Höhenmeter und Sensoren an und exportiere GPX, FIT oder transparente PNG-Overlays.",
    keywords:
      "fake strava lauf, gpx route erstellen kostenlos, fake lauf generator, gpx editor deutsch, strava overlay png transparent",
    h1: "Fake My Run — Kostenloser GPX-, FIT- & Strava-Overlay-Generator",
    subtitle:
      "Zeichne Lauf-, Rad-, Geh- oder Wanderstrecken auf echten Straßen, konfiguriere Pace, Herzfrequenz und Höhenprofil und exportiere GPX, Garmin FIT oder transparente PNG-Overlays.",
    priority: "0.8",
    guideHeading: "In 3 Schritten zur realistischen GPX-Aktivität",
    guideIntro:
      "Alles läuft direkt im Browser — komplett kostenlos, ohne Account und ohne Wasserzeichen.",
    guideSteps: [
      {
        title: "1. Route zeichnen oder Formvorlage wählen",
        body: "Suche eine beliebige Stadt, setze Wegpunkte manuell oder wähle Kreis, Herz oder Stern als Vorlage. Mit Align Path to Road richtest du die Route exakt an echten Straßen und Wegen aus.",
      },
      {
        title: "2. Pace, Datum und Sensordaten einstellen",
        body: "Wähle Run, Ride, Walk oder Hike, stelle Tempo bzw. Geschwindigkeit, Datum und Startzeit ein und passe unter Realism & Sensors Pace-Variation, Herzfrequenz und Schritt-/Trittfrequenz an.",
      },
      {
        title: "3. GPX, Garmin FIT oder PNG-Overlay herunterladen",
        body: "Lade eine .gpx- oder .fit-Datei für Strava und Garmin Connect herunter oder öffne Stats Overlay PNG für transparente Statistik-Sticker für Instagram Stories und CapCut.",
      },
    ],
    faqs: [
      {
        question: "Ist Fake My Run wirklich kostenlos?",
        answer:
          "Ja, komplett kostenlos ohne Registrierung, ohne Abo und ohne Download-Limit für GPX-, FIT- und PNG-Dateien.",
      },
      {
        question: "Wie lade ich eine GPX- oder FIT-Datei bei Strava hoch?",
        answer:
          'Melde dich im Browser auf strava.com an, klicke oben rechts auf "+", wähle "Aktivität hochladen", wechsle zum Tab "Datei" und lade deine .gpx- oder .fit-Datei hoch.',
      },
      {
        question: "Folgt die Route echten Straßen und Höhenprofilen?",
        answer:
          'Ja. Mit "Align Path to Road" rastet die Strecke auf realen Straßen und Wegen ein, nutzt echte Geländehöhendaten und passt die Pace an Steigungen realistisch an.',
      },
      {
        question: "Kann ich transparente Strava-Statistik-Overlays als PNG erstellen?",
        answer:
          "Ja. Im Stats Overlay PNG Studio exportierst du transparente Sticker, 9:16-Stories oder 1:1-Quadrate mit Distanz, Pace, Dauer, Höhenmetern und optionaler Routenlinie.",
      },
      {
        question: "Werden Radfahren und das Bearbeiten bestehender GPX-Dateien unterstützt?",
        answer:
          "Ja. Im Ride-Modus erhältst du Rad-Routing, km/h-Geschwindigkeit und RPM-Trittfrequenz; über Import GPX kannst du bestehende .gpx-Dateien anpassen und auch als FIT exportieren.",
      },
    ],
  },
  {
    id: "locale-it",
    slug: "it",
    lang: "it",
    langLabel: "Italiano",
    hreflangGroup: "home-i18n",
    title:
      "Fake My Run Gratis — Fake Strava, Generatore GPX, FIT & Overlay PNG",
    description:
      "100% gratis, senza registrazione e senza limiti. Disegna un percorso corsa, bici, camminata o trekking sulla mappa con profilo altimetrico reale del terreno, regola ritmo e sensori ed esporta file GPX, FIT o overlay Strava PNG trasparenti e su foto.",
    keywords:
      "fake strava, generatore gpx gratis, percorso corsa strava, overlay strava png, creare file gpx corsa, modifica file gpx",
    h1: "Fake My Run — Generatore GPX Gratis, FIT & Overlay Strava PNG",
    subtitle:
      "Traccia percorsi di corsa, ciclismo, camminata o trekking su strade reali con dislivello automatico del terreno, regola passo, battito cardiaco e passo adattato alla pendenza, poi esporta GPX, Garmin FIT o overlay PNG trasparenti e su foto.",
    priority: "0.8",
    guideHeading: "Come Creare un Percorso Corsa GPX Realistico in 3 Passaggi",
    guideIntro:
      "Tutto funziona direttamente nel browser, completamente gratis, senza account e senza filigrane.",
    guideSteps: [
      {
        title: "1. Disegna il Percorso o Scegli una Forma",
        body: "Cerca qualsiasi città o parco sulla mappa, clicca i punti a mano oppure usa i modelli Cerchio, Cuore o Stella. Premi Align Path to Road per adattare il tracciato a strade e sentieri reali.",
      },
      {
        title: "2. Imposta Ritmo, Data e Sensori",
        body: "Scegli Run, Ride, Walk o Hike, imposta passo (min/km) o velocità (km/h), data e orario di partenza, poi apri Realism & Sensors per regolare variabilità del passo, passo adattato al dislivello reale, frequenza cardiaca e cadenza.",
      },
      {
        title: "3. Scarica GPX, Garmin FIT o Overlay PNG",
        body: "Esporta un file .gpx o .fit pronto per Strava e Garmin Connect, oppure apri Stats Overlay PNG per salvare un adesivo trasparente o una Feed Card sulla tua foto per Instagram Stories, Reels o CapCut.",
      },
    ],
    faqs: [
      {
        question: "Fake My Run è davvero gratuito?",
        answer:
          "Sì, è 100% gratuito, senza iscrizione, senza abbonamenti e senza limiti di download per file GPX, FIT e overlay Strava PNG.",
      },
      {
        question: "Come si carica un file GPX o FIT su Strava?",
        answer:
          'Accedi a strava.com dal browser, clicca sull\'icona "+" in alto a destra, seleziona "Carica attività", apri la scheda "File" e scegli il file .gpx o .fit appena scaricato.',
      },
      {
        question: "Il percorso segue strade reali e dislivello effettivo?",
        answer:
          'Sì. Con "Align Path to Road" il percorso si aggancia alle strade e piste ciclabili reali, calcola il profilo altimetrico del terreno e adatta il passo in salita e in discesa.',
      },
      {
        question: "Posso creare un overlay Strava PNG trasparente per Instagram?",
        answer:
          "Sì. Apri Stats Overlay PNG per generare uno Sticker, una Storia 9:16, un Quadrato 1:1 o una Feed Card su sfondo trasparente o con la tua foto, mostrando distanza, ritmo, tempo, dislivello e traccia opzionale del percorso.",
      },
      {
        question: "Supporta il ciclismo e la modifica di un file GPX esistente?",
        answer:
          "Sì. Seleziona la modalità Ride per percorsi in bici con velocità in km/h e cadenza in RPM, oppure clicca Import GPX per modificare passo, data e dettagli di un file .gpx già pronto.",
      },
    ],
  },
  {
    id: "locale-pl",
    slug: "pl",
    lang: "pl",
    langLabel: "Polski",
    hreflangGroup: "home-i18n",
    title:
      "Fake My Run Za Darmo — Fake Strava, Generator GPX, FIT i Nakładka PNG",
    description:
      "W 100% za darmo, bez rejestracji i bez limitów. Narysuj trasę biegu, roweru, spaceru lub wędrówki na mapie z automatycznym profilem wysokości terenu, ustaw tempo i czujniki, a potem pobierz GPX, FIT lub nakładkę Strava PNG na przezroczystym tle albo własnym zdjęciu.",
    keywords:
      "fake strava, generator gpx za darmo, fałszywy bieg strava, nakładka strava png, tworzenie pliku gpx, edycja gpx",
    h1: "Fake My Run — Darmowy Generator GPX, FIT i Nakładka Strava PNG",
    subtitle:
      "Rysuj trasy biegu, jazdy na rowerze, spaceru lub wędrówki po prawdziwych drogach z realnymi danymi wysokościowymi terenu, dopasuj tempo, tętno i tempo zależne od nachylenia oraz eksportuj pliki GPX, Garmin FIT lub nakładki PNG na przezroczystym tle i zdjęciu.",
    priority: "0.8",
    guideHeading: "Jak Stworzyć Realistyczny Bieg GPX w 3 Krokach",
    guideIntro:
      "Wszystko działa lokalnie w przeglądarce — bez zakładania konta, bez opłat i bez znaku wodnego.",
    guideSteps: [
      {
        title: "1. Narysuj Trasę lub Wybierz Kształt",
        body: "Wyszukaj dowolne miasto lub park, kliknij punkty ręcznie albo wybierz szablon Koła, Serca lub Gwiazdy. Kliknij Align Path to Road, aby dopasować trasę do prawdziwych ulic i ścieżek.",
      },
      {
        title: "2. Ustaw Tempo, Datę i Czujniki",
        body: "Wybierz Run, Ride, Walk lub Hike, ustaw docelowe tempo lub prędkość, datę oraz godzinę startu, a w sekcji Realism & Sensors dostosuj zmienność tempa, tempo zależne od nachylenia terenu, tętno, kadencję i dryf GPS.",
      },
      {
        title: "3. Pobierz GPX, Garmin FIT lub Nakładkę PNG",
        body: "Pobierz gotowy plik .gpx lub .fit do wgrania na Strava i Garmin Connect, albo otwórz Stats Overlay PNG, aby zapisać przezroczystą nakładkę lub kartę Feed Card na własnym zdjęciu na Instagram Stories i CapCut.",
      },
    ],
    faqs: [
      {
        question: "Czy Fake My Run jest całkowicie za darmo?",
        answer:
          "Tak, narzędzie jest w 100% darmowe — nie wymaga rejestracji, subskrypcji ani tokenów i nie ma limitu pobrań plików GPX, FIT ani nakładek PNG.",
      },
      {
        question: "Jak wgrać plik GPX lub FIT na Stravę?",
        answer:
          'Zaloguj się na strava.com w przeglądarce, kliknij ikonę "+" w prawym górnym rogu, wybierz "Prześlij aktywność" (Upload Activity), przejdź do zakładki "Plik" i wybierz pobrany plik .gpx lub .fit.',
      },
      {
        question: "Czy trasa dopasowuje się do prawdziwych dróg i przewyższeń?",
        answer:
          'Tak. Funkcja "Align Path to Road" przyciąga trasę do rzeczywistych ulic i ścieżek, pobiera realne dane wysokościowe terenu i naturalnie zmienia tempo na podbiegach oraz zbiegach.',
      },
      {
        question: "Czy mogę wygenerować przezroczystą nakładkę Strava PNG na Stories?",
        answer:
          "Tak. Otwórz Stats Overlay PNG, aby pobrać naklejkę Sticker, grafikę Story 9:16, kwadrat 1:1 lub Feed Card na przezroczystym tle albo własnym zdjęciu z dystansem, tempem, czasem, przewyższeniem i opcjonalnym śladem trasy.",
      },
      {
        question: "Czy działa dla roweru i edycji istniejącego pliku GPX?",
        answer:
          "Tak. Przełącz dyscyplinę na Ride dla jazdy na rowerze z prędkością w km/h i kadencją RPM, lub kliknij Import GPX, aby zmodyfikować tempo, datę i zapisać plik jako GPX albo Garmin FIT.",
      },
    ],
  },
  {
    id: "locale-nl",
    slug: "nl",
    lang: "nl",
    langLabel: "Nederlands",
    hreflangGroup: "home-i18n",
    title:
      "Fake My Run Gratis — Nep Strava, GPX Route Maken, FIT & Overlay PNG",
    description:
      "100% gratis, zonder account en zonder limieten. Teken een hardloop-, fiets-, wandel- of hikeroute op de kaart met automatische echte terrein-hoogtedata, stel tempo en sensoren in en download GPX, FIT of een transparante of foto-overlay Strava PNG.",
    keywords:
      "nep strava, gpx route maken gratis, fake run strava, strava overlay png, gpx bestand maken, gpx bewerken",
    h1: "Fake My Run — Gratis GPX Route Maken, FIT & Strava Overlay PNG",
    subtitle:
      "Teken hardloop-, fiets-, wandel- of hikeroutes op echte wegen met automatische terreinhoogte, pas tempo, hartslag en hoogtegecorrigeerd tempo aan en exporteer GPX, Garmin FIT of een transparante of foto-PNG-overlay.",
    priority: "0.8",
    guideHeading: "In 3 Stappen een Realistische GPX-Route Maken",
    guideIntro:
      "Alles werkt direct in je browser — volledig gratis, zonder inloggen en zonder watermerk.",
    guideSteps: [
      {
        title: "1. Teken je Route of Kies een Vorm",
        body: "Zoek elke stad of elk park op de kaart, klik handmatig punten aan of kies een Cirkel-, Hart- of Stersjabloon. Klik op Align Path to Road om je route precies op echte straten en paden te laten aansluiten.",
      },
      {
        title: "2. Stel Tempo, Datum en Sensoren in",
        body: "Kies Run, Ride, Walk of Hike, bepaal je tempo of snelheid, datum en starttijd, en open Realism & Sensors voor tempovariatie, hartslag, cadans, GPS-drift en hoogtegecorrigeerd tempo.",
      },
      {
        title: "3. Download GPX, Garmin FIT of Overlay PNG",
        body: "Download een .gpx- of .fit-bestand voor Strava en Garmin Connect, of open Stats Overlay PNG om een transparante sticker of Feed Card op je eigen foto te maken voor Instagram Stories, TikTok of CapCut.",
      },
    ],
    faqs: [
      {
        question: "Is Fake My Run echt gratis?",
        answer:
          "Ja, helemaal gratis. Je hebt geen account of abonnement nodig en kunt onbeperkt GPX-, FIT- en transparante PNG-bestanden downloaden.",
      },
      {
        question: "Hoe upload ik een GPX- of FIT-bestand naar Strava?",
        answer:
          'Log in op strava.com via je browser, klik rechtsboven op het "+"-icoon, kies "Activiteit uploaden", open het tabblad "Bestand" en selecteer je gedownloade .gpx- of .fit-bestand.',
      },
      {
        question: "Volgt de route echte wegen en hoogtemeters?",
        answer:
          'Ja. Met "Align Path to Road" wordt je getekende lijn automatisch uitgelijnd op echte straten en fietspaden, inclusief echte terrein-hoogtedata en natuurlijke tempovariatie.',
      },
      {
        question: "Kan ik een transparante Strava overlay PNG maken voor Stories?",
        answer:
          "Ja. Open Stats Overlay PNG om een Sticker, 9:16 Story, 1:1 vierkant of Feed Card op een transparante achtergrond of je eigen foto te downloaden met afstand, tempo of snelheid, tijd, hoogtemeters en optionele routelijn.",
      },
      {
        question: "Ondersteunt het fietsen en het bewerken van een bestaand GPX-bestand?",
        answer:
          "Ja. Kies de Ride-modus voor fietsroutes met km/u en cadans in RPM, of klik op Import GPX om een bestaand .gpx-bestand aan te passen en opnieuw op te slaan als GPX of Garmin FIT.",
      },
    ],
  },
  {
    id: "locale-th",
    slug: "th",
    lang: "th",
    langLabel: "ไทย",
    hreflangGroup: "home-i18n",
    title:
      "Fake My Run ฟรี — สร้างไฟล์ GPX วิ่ง, ทำเส้นทางวิ่ง Strava, FIT & PNG",
    description:
      "ฟรี 100% ไม่ต้องสมัครสมาชิกและไม่จำกัดจำนวน วาดเส้นทางวิ่ง ปั่นจักรยาน เดิน หรือเดินป่าบนแผนที่จริงพร้อมข้อมูลความสูงภูมิประเทศอัตโนมัติ ปรับเพซและชีพจร แล้วดาวน์โหลด GPX, FIT หรือภาพ Strava Overlay PNG พื้นหลังโปร่งใสและบนรูปถ่าย",
    keywords:
      "fake strava ฟรี, สร้างไฟล์ gpx วิ่ง, ทำเส้นทางวิ่ง strava, strava overlay png, แก้ไขไฟล์ gpx, สร้างไฟล์ fit garmin",
    h1: "Fake My Run — สร้างไฟล์ GPX วิ่ง, FIT & Strava Overlay PNG ฟรี",
    subtitle:
      "วาดเส้นทางวิ่ง ปั่นจักรยาน เดิน หรือเดินป่าบนถนนจริงพร้อมความสูงภูมิประเทศอัตโนมัติ ปรับเพซ อัตราการเต้นหัวใจ และเพซที่แปรผันตามความชัน แล้วส่งออกเป็นไฟล์ GPX, Garmin FIT หรือภาพ Strava Overlay PNG พื้นหลังโปร่งใสและบนรูปถ่าย",
    priority: "0.8",
    guideHeading: "วิธีทำเส้นทางวิ่ง GPX ที่สมจริงใน 3 ขั้นตอน",
    guideIntro:
      "ทำงานทั้งหมดบนเบราว์เซอร์ของคุณ ฟรี 100% ไม่ต้องล็อกอิน และไม่มีลายน้ำ",
    guideSteps: [
      {
        title: "1. วาดเส้นทางหรือเลือกเทมเพลตรูปทรง",
        body: "ค้นหาเมืองหรือสวนสาธารณะที่ต้องการ คลิกจุดบนแผนที่เอง หรือเลือกรูปวงกลม หัวใจ หรือดาว จากนั้นกด Align Path to Road เพื่อให้เส้นทางแนบไปกับถนนและทางวิ่งจริง",
      },
      {
        title: "2. ปรับเพซ วันเวลา และข้อมูลเซนเซอร์",
        body: "เลือกชนิดกีฬา (Run, Ride, Walk, Hike) ตั้งค่าเพซหรือความเร็ว วันที่และเวลาเริ่มต้น แล้วเปิด Realism & Sensors เพื่อปรับความผันผวนของเพซ เพซตามความชันภูมิประเทศจริง ชีพจร (HR) รอบขา (Cadence) และ GPS Drift",
      },
      {
        title: "3. ดาวน์โหลด GPX, Garmin FIT หรือ Overlay PNG",
        body: "ดาวน์โหลดไฟล์ .gpx หรือ .fit เพื่ออัปโหลดขึ้น Strava และ Garmin Connect หรือเปิด Stats Overlay PNG เพื่อสร้างสติกเกอร์พื้นหลังโปร่งใสหรือ Feed Card ซ้อนบนรูปถ่ายสำหรับ Instagram Story และ CapCut",
      },
    ],
    faqs: [
      {
        question: "Fake My Run ใช้งานฟรีจริงหรือไม่?",
        answer:
          "ฟรี 100% ไม่ต้องสมัครสมาชิก ไม่ต้องเสียค่ารายเดือน และสามารถดาวน์โหลดไฟล์ GPX, FIT และภาพ Overlay PNG ได้ไม่จำกัดครั้ง",
      },
      {
        question: "อัปโหลดไฟล์ GPX หรือ FIT ขึ้น Strava อย่างไร?",
        answer:
          'เข้าเว็บไซต์ strava.com ผ่านเบราว์เซอร์ กดเครื่องหมาย "+" มุมขวาบน เลือก "Upload Activity" ไปที่แท็บ "File" แล้วเลือกไฟล์ .gpx หรือ .fit ที่ดาวน์โหลดไว้',
      },
      {
        question: "เส้นทางจะตรงตามถนนจริงและมีความสูงจริงไหม?",
        answer:
          'ใช่ เมื่อกด "Align Path to Road" ระบบจะดึงเส้นทางให้ตรงกับถนนและทางเดินจริง พร้อมคำนวณความสูงจากภูมิประเทศจริงและปรับเพซขึ้นลงตามความชันอย่างเป็นธรรมชาติ',
      },
      {
        question: "สร้างภาพ Strava Overlay PNG พื้นหลังโปร่งใสได้ไหม?",
        answer:
          "ได้ กด Stats Overlay PNG เพื่อสร้างภาพ Sticker, Story 9:16, สี่เหลี่ยม 1:1 หรือ Feed Card แบบพื้นหลังโปร่งใสหรือซ้อนบนรูปถ่ายของคุณ แสดงระยะทาง เพซ เวลา ความสูง และเส้นทางวิ่งโดยไม่มีลายน้ำ",
      },
      {
        question: "รองรับการปั่นจักรยานและแก้ไขไฟล์ GPX ที่มีอยู่แล้วไหม?",
        answer:
          "รองรับ สามารถสลับเป็นโหมด Ride สำหรับปั่นจักรยาน (ความเร็ว km/h และรอบปั่น RPM) หรือกด Import GPX เพื่อนำเข้าไฟล์ .gpx เดิมมาปรับเพซ วันเวลา และส่งออกเป็น GPX หรือ FIT ได้ทันที",
      },
    ],
  },
  {
    id: "locale-tr",
    slug: "tr",
    lang: "tr",
    langLabel: "Türkçe",
    hreflangGroup: "home-i18n",
    title:
      "Fake My Run Ücretsiz — Sahte Strava, GPX Rota Oluşturucu, FIT & PNG",
    description:
      "Tamamen ücretsiz, üyeliksiz ve sınırsız. Haritada koşu, bisiklet, yürüyüş veya doğa yürüyüşü rotası çizin; otomatik gerçek arazi irtifasıyla tempo ve sensör verilerini ayarlayıp GPX, FIT ya da şeffaf veya fotoğraf arka planlı Strava overlay PNG indirin.",
    keywords:
      "sahte strava, ücretsiz gpx rota oluşturucu, fake koşu strava, strava overlay png, gpx dosyası oluşturma, gpx düzenleme",
    h1: "Fake My Run — Ücretsiz GPX Rota Oluşturucu, FIT & Strava Overlay PNG",
    subtitle:
      "Gerçek yollar üzerinde otomatik arazi yükseklik verisiyle koşu, bisiklet, yürüyüş veya doğa yürüyüşü rotaları çizin, tempo, nabız ve eğime uyarlanan tempoyu düzenleyin; GPX, Garmin FIT ya da şeffaf veya fotoğraf arka planlı PNG indirin.",
    priority: "0.8",
    guideHeading: "3 Adımda Gerçekçi GPX Koşu Rotası Oluşturma",
    guideIntro:
      "Her şey doğrudan tarayıcınızda çalışır — üyelik yok, limit yok ve filigran yok.",
    guideSteps: [
      {
        title: "1. Rota Çizin veya Şekil Şablonu Seçin",
        body: "İstediğiniz şehir veya parkı arayın, haritada noktaları elle işaretleyin ya da Daire, Kalp veya Yıldız şablonlarını kullanın. Align Path to Road ile rotayı gerçek cadde ve patikalara oturtun.",
      },
      {
        title: "2. Tempo, Tarih ve Sensörleri Ayarlayın",
        body: "Run, Ride, Walk veya Hike modunu seçin; hedef tempo veya hız, tarih ve başlangıç saatini belirleyin. Realism & Sensors bölümünden tempo değişkenliği, arazi eğimine uyarlanan tempo, kalp atış hızı, kadans ve GPS sapmasını özelleştirin.",
      },
      {
        title: "3. GPX, Garmin FIT veya Overlay PNG İndirin",
        body: "Strava ve Garmin Connect için hazır .gpx veya .fit dosyasını indirin ya da Instagram Hikayeleri ve CapCut videoları için Stats Overlay PNG ile şeffaf çıkartma veya fotoğraf arka planlı Feed Card oluşturun.",
      },
    ],
    faqs: [
      {
        question: "Fake My Run gerçekten ücretsiz mi?",
        answer:
          "Evet, %100 ücretsizdir. Hesap açmadan, abonelik olmadan sınırsız sayıda GPX, FIT ve şeffaf Strava overlay PNG dosyası oluşturabilirsiniz.",
      },
      {
        question: "GPX veya FIT dosyasını Strava'ya nasıl yüklerim?",
        answer:
          'Tarayıcıdan strava.com hesabınıza girin, sağ üstteki "+" simgesine tıklayıp "Upload Activity" seçin, "File" sekmesine geçin ve indirdiğiniz .gpx veya .fit dosyasını yükleyin.',
      },
      {
        question: "Rota gerçek yolları ve yükselti verilerini takip ediyor mu?",
        answer:
          'Evet. "Align Path to Road" özelliği rotanızı gerçek sokaklara ve parkurlara hizalar, gerçek arazi yükseklik verilerini çeker ve yokuşlarda tempoyu doğal biçimde uyarlar.',
      },
      {
        question: "Instagram Hikayeleri için şeffaf Strava overlay PNG yapabilir miyim?",
        answer:
          "Evet. Stats Overlay PNG aracını açarak mesafe, tempo veya hız, süre, irtifa kazanımı ve isteğe bağlı rota çizgisi içeren filigransız Sticker, 9:16 Hikaye, 1:1 Kare veya Feed Card PNG'sini şeffaf ya da kendi fotoğrafınız üzerine indirebilirsiniz.",
      },
      {
        question: "Bisiklet sürüşü ve mevcut GPX dosyalarını düzenleme destekleniyor mu?",
        answer:
          "Evet. Bisiklet için km/sa hız ve RPM kadans sunan Ride moduna geçebilir veya Import GPX ile mevcut bir .gpx dosyasını yükleyip tempo, tarih ve aktivite bilgilerini düzenleyerek GPX ya da FIT olarak dışa aktarabilirsiniz.",
      },
    ],
  },
];

export const HOME_PAGE: SeoPageConfig = SEO_PAGES[0];


export const LOCALE_PAGES: SeoPageConfig[] = SEO_PAGES.filter(
  (page) => page.lang !== "en"
);

export function getPagePath(page: SeoPageConfig): string {
  return page.slug ? `/${page.slug}/` : "/";
}

export function getCanonicalUrl(page: SeoPageConfig): string {
  return `${SITE_ORIGIN}${getPagePath(page)}`;
}

export function getHreflangLinks(
  page: SeoPageConfig
): { hreflang: string; href: string }[] {
  if (!page.hreflangGroup) {
    return [];
  }

  const groupPages = SEO_PAGES.filter(
    (candidate) => candidate.hreflangGroup === page.hreflangGroup
  );

  return [
    ...groupPages.map((candidate) => ({
      hreflang: candidate.lang,
      href: getCanonicalUrl(candidate),
    })),
    {
      hreflang: "x-default",
      href: `${SITE_ORIGIN}/`,
    },
  ];
}

export function resolveSeoPage(pathname: string): SeoPageConfig {
  const pathWithoutQuery = pathname.split(/[?#]/)[0] ?? "";
  let normalized = pathWithoutQuery.trim().replace(/^\/+|\/+$/g, "");

  if (normalized.endsWith("/index.html")) {
    normalized = normalized.slice(0, -"/index.html".length);
  } else if (normalized === "index.html") {
    normalized = "";
  } else if (normalized.endsWith(".html")) {
    normalized = normalized.slice(0, -".html".length);
  }

  normalized = normalized.replace(/^\/+|\/+$/g, "").toLowerCase();

  const match = SEO_PAGES.find((page) => page.slug.toLowerCase() === normalized);
  return match ?? HOME_PAGE;
}
