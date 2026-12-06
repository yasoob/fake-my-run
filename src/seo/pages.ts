export const SITE_ORIGIN = "https://fakemyrun.yasoob.me";

export type SeoPageId =
  | "home"
  | "locale-id"
  | "locale-vi"
  | "locale-pt"
  | "locale-es"
  | "locale-fr"
  | "locale-de";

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
        body: "Download a GPX 1.1 or Garmin FIT 2.0 file ready to upload to Strava or Garmin Connect, or open the Stats Overlay PNG studio to save a transparent graphic for Instagram Stories and videos.",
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
          "Yes. Open the Stats Overlay PNG studio to generate a high-resolution transparent PNG sticker, 9:16 Instagram Story, or 1:1 square graphic with your distance, pace or speed, time, elevation, and optional route trace. You can even create a stats-only overlay without drawing a route.",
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
      "Gratis 100%, tanpa login dan tanpa batas. Gambar rute lari, sepeda, jalan, atau mendaki di peta, atur pace dan elevasi realistis, lalu unduh file GPX, FIT, atau stiker overlay Strava PNG transparan.",
    keywords:
      "fake strava gratis, buat rute lari gpx, strava palsu, overlay strava png, generator gpx strava, edit file gpx",
    h1: "Fake My Run — Generator Rute GPX & Overlay Strava Gratis",
    subtitle:
      "Gambar rute lari, gowes, jalan kaki, atau hiking di peta asli, sesuaikan pace, detak jantung, dan elevasi, lalu ekspor ke file GPX, Garmin FIT, atau PNG overlay transparan untuk Instagram Story.",
    priority: "0.8",
    guideHeading: "Cara Membuat Rute Lari GPX & Overlay Strava dalam 3 Langkah",
    guideIntro:
      "Semua proses berjalan langsung di browser Anda — gratis sepenuhnya tanpa daftar akun dan tanpa watermark.",
    guideSteps: [
      {
        title: "1. Gambar Rute atau Pilih Pola Bentuk",
        body: "Cari lokasi kota atau taman mana saja di peta, klik titik rute secara manual, atau pilih pola Lingkaran, Hati, maupun Bintang. Gunakan tombol Align Path to Road agar rute mengikuti jalan asli.",
      },
      {
        title: "2. Atur Pace, Waktu & Sensor Realistis",
        body: "Pilih olahraga (Run, Ride, Walk, Hike), atur pace atau kecepatan, tanggal, dan jam mulai. Anda juga bisa mengatur variasi pace, elevasi, heart rate, dan cadence agar data tampak alami.",
      },
      {
        title: "3. Unduh GPX, Garmin FIT, atau Overlay PNG",
        body: "Unduh file .gpx atau .fit untuk diunggah ke Strava dan Garmin Connect, atau buka Stats Overlay PNG untuk membuat stiker statistik transparan buat Instagram Story dan CapCut.",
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
          "Bisa. Klik Stats Overlay PNG untuk memilih layout Sticker, Story 9:16, atau Square 1:1 dengan latar belakang transparan tanpa watermark, cocok untuk Instagram Story, TikTok, dan CapCut.",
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
