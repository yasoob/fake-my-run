import type { DrawMode, SportType } from "../lib/activity";

export const SITE_ORIGIN = "https://fakemyrun.yasoob.me";

export type SeoPageId =
  | "home"
  | "strava-overlay-generator"
  | "fake-strava-bike"
  | "strava-pace-calculator"
  | "gps-art-generator"
  | "how-to-upload-gpx-to-strava"
  | "gpx-editor"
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

export interface InitialAppConfig {
  sport?: SportType;
  drawMode?: DrawMode;
  openOverlay?: boolean;
  showPaceCalculator?: boolean;
  highlightGpxImport?: boolean;
}

export interface SeoPageConfig {
  id: SeoPageId;
  slug: string;
  lang: string;
  langLabel: string;
  navLabel: string;
  hreflangGroup?: "home-i18n";
  title: string;
  description: string;
  keywords: string;
  h1: string;
  subtitle: string;
  ctaLabel?: string;
  priority: string;
  initialApp: InitialAppConfig;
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
    navLabel: "Fake My Run",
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
    initialApp: {},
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
    id: "strava-overlay-generator",
    slug: "strava-overlay-generator",
    lang: "en",
    langLabel: "English",
    navLabel: "Strava Overlay PNG",
    title:
      "Free Strava Stats Overlay PNG Generator — Transparent Stickers & Stories",
    description:
      "Create high-resolution transparent Strava-style stats overlay PNGs for Instagram Stories, TikTok, and CapCut. Choose Sticker, 9:16 Story, or 1:1 Square layouts with custom stats and optional route trace.",
    keywords:
      "fake strava overlay, strava stats generator, strava screenshot generator, fake strava png, transparent strava sticker, strava instagram story overlay",
    h1: "Strava Stats Overlay PNG Studio",
    subtitle:
      "Generate crisp transparent PNG stickers, 9:16 Instagram Story cards, or 1:1 square graphics with distance, pace or speed, duration, elevation, and optional GPS route trace.",
    ctaLabel: "Open Stats Overlay PNG Studio",
    priority: "0.9",
    initialApp: { openOverlay: false },
    guideHeading: "How to Make a Transparent Strava Stats Overlay PNG",
    guideIntro:
      "Export clean, watermark-free PNG overlays straight from your browser — with or without a drawn GPS route.",
    guideSteps: [
      {
        title: "1. Pick Your Layout: Sticker, Story 9:16, or Square 1:1",
        body: "Open the Stats Overlay PNG studio and choose Sticker for a compact transparent badge, Story 9:16 for vertical Instagram or TikTok posts, or Square 1:1 for feed graphics.",
      },
      {
        title: "2. Customize Theme, Accent & Visible Stats",
        body: "Switch between Transparent, Dark, and Light themes, pick a Strava-inspired accent color, and toggle title, date, elevation gain, and route trace visibility.",
      },
      {
        title: "3. Use a Drawn Route or Stats-Only Mode",
        body: "Draw or import a route on the map to render your exact GPS trace inside the PNG, or enter a custom distance directly in the studio for a fast stats-only sticker.",
      },
      {
        title: "4. Download PNG for CapCut & Instagram Stories",
        body: "Click Download PNG to save a high-resolution image with alpha transparency, then drop it onto photos in Instagram Stories or layer it over video clips in CapCut.",
      },
    ],
    faqs: [
      {
        question: "Do I need to draw a route to create a Strava stats PNG?",
        answer:
          "No. If you haven't drawn a route yet, the Stats Overlay PNG studio lets you enter a custom distance in km or miles and calculates the duration from your selected pace or speed automatically.",
      },
      {
        question: "Does the exported PNG have a transparent background?",
        answer:
          "Yes. Selecting the Transparent theme renders the text, metrics, and optional route line over a true alpha-transparent canvas so you can paste it onto any photo or video.",
      },
      {
        question: "What aspect ratios and layouts are included?",
        answer:
          "You can export three layouts: a tight transparent Sticker, a vertical 9:16 Story canvas for Instagram Stories, Reels, and TikTok, and a 1:1 Square graphic for social feeds.",
      },
      {
        question: "Can I use the PNG overlay in CapCut or Instagram Stories?",
        answer:
          "Yes. Because it exports as a standard high-resolution PNG file, you can import it directly as a photo sticker in Instagram Stories or add it as an overlay track in CapCut, Premiere, or Final Cut.",
      },
      {
        question: "Are there any watermarks or download limits?",
        answer:
          "No. The Stats Overlay PNG generator is 100% free with no account required, no watermark, and unlimited exports in both metric (km, min/km, km/h) and imperial (mi, min/mi, mph) units.",
      },
    ],
  },
  {
    id: "fake-strava-bike",
    slug: "fake-strava-bike",
    lang: "en",
    langLabel: "English",
    navLabel: "Fake Strava Bike",
    title: "Fake Strava Bike Ride Generator — Free Cycling GPX & FIT Creator",
    description:
      "Create realistic fake Strava cycling rides for free. Snap bike routes to real roads, set average speed in km/h or mph, configure RPM cadence and heart rate, and export GPX or FIT files.",
    keywords:
      "fake strava bike, fake my ride, fake strava cycling, cycling gpx generator, fake bike ride gpx, strava cycling fit generator",
    h1: "Fake Strava Bike & Cycling Route Generator",
    subtitle:
      "Build realistic cycling GPX and Garmin FIT activities with bike road-snapping, km/h or mph speed controls, elevation-adjusted speed, and RPM cadence simulation.",
    priority: "0.9",
    initialApp: { sport: "cycling" },
    guideHeading: "How to Generate a Realistic Cycling Activity",
    guideIntro:
      "Ride mode is pre-selected below with cycling road routing, speed metrics, and bike cadence defaults.",
    guideSteps: [
      {
        title: "1. Map & Snap Your Bike Route to Roads",
        body: "Click waypoints along roads or bikeways—or generate a loop and click Align Path to Road. Cycling mode routes using the dedicated cycling profile instead of pedestrian footpaths.",
      },
      {
        title: "2. Dial In Speed in km/h or mph",
        body: "Use the Speed slider (10–55 km/h or equivalent mph) and toggle elevation-adjusted pace so climbs naturally slow down and descents speed up along real terrain grades.",
      },
      {
        title: "3. Configure Cycling RPM Cadence & Heart Rate",
        body: "Open Realism & Sensors to tune average heart rate (100–190 bpm) and pedaling cadence in RPM (50–120 rpm), plus GPS drift and speed variability.",
      },
      {
        title: "4. Download FIT 2.0 or GPX for Strava & Garmin",
        body: "Export a Garmin FIT 2.0 (.fit) file for rich cycling sensor telemetry or a GPX 1.1 (.gpx) file tagged as cycling, then upload directly to Strava or Garmin Connect.",
      },
    ],
    faqs: [
      {
        question: "How is cycling mode different from running mode?",
        answer:
          "Cycling mode switches road snapping to the cycling routing profile, sets the GPX/FIT activity type to cycling, displays speed in km/h or mph instead of min/km pace, and uses bike-appropriate RPM cadence and heart rate defaults.",
      },
      {
        question: "Can I include cycling cadence (RPM) and heart rate?",
        answer:
          "Yes. Open the Realism & Sensors accordion to enable heart rate (bpm) and cycling cadence (rpm). Both streams are written into exported GPX trackpoint extensions and Garmin FIT 2.0 records.",
      },
      {
        question: "Should I export GPX or FIT for a Strava bike ride?",
        answer:
          "Both work smoothly on Strava and Garmin Connect. FIT 2.0 (.fit) is the native binary format used by bike computers like Garmin Edge and Wahoo, while GPX (.gpx) is universal across all mapping and fitness platforms.",
      },
      {
        question: "Does speed slow down on climbs automatically?",
        answer:
          "Yes. When Elevation-Adjusted Pace is enabled in Realism & Sensors, the simulator reads terrain elevation changes along your route so uphill segments take longer and downhills move faster.",
      },
      {
        question: "Can I switch between km/h and mph?",
        answer:
          "Yes. Use the Metric / Imperial unit toggle in the top bar to switch distance, elevation, and cycling speed between kilometers (km, m, km/h) and miles (mi, ft, mph) at any time.",
      },
    ],
  },
  {
    id: "strava-pace-calculator",
    slug: "strava-pace-calculator",
    lang: "en",
    langLabel: "English",
    navLabel: "Pace Calculator",
    title:
      "Strava Pace Calculator & Splits Planner — 5K, 10K, Half & Marathon",
    description:
      "Calculate exact running pace (/km and /mi), speed (km/h and mph), and checkpoint splits for 5K, 10K, Half Marathon, Marathon, or custom distances, then send your pace directly to the GPX route generator.",
    keywords:
      "strava pace calculator, running pace splits calculator, 5k 10k marathon pace, min per km to min per mile, race split calculator",
    h1: "Strava Pace & Splits Calculator",
    subtitle:
      "Convert target finish times and paces between min/km, min/mi, km/h, and mph with instant checkpoint splits — then apply your pace straight into the GPX generator.",
    priority: "0.9",
    initialApp: { showPaceCalculator: true },
    guideHeading: "How to Calculate Paces, Splits & Generate a Matching Route",
    guideIntro:
      "Plan a race target or dial in an exact pace before building your GPX or FIT activity.",
    guideSteps: [
      {
        title: "1. Choose a Race Preset or Custom Distance",
        body: "Tap 5K, 10K, Half (21.1 km), or Marathon (42.2 km), or enter any custom distance in kilometers or miles.",
      },
      {
        title: "2. Switch Between Target Time & Target Pace",
        body: "Use By Target Time to enter a finish goal (hours, minutes, seconds) and see required pace, or switch to By Target Pace to enter min/sec per km or mile and see total finish time.",
      },
      {
        title: "3. Inspect Live Pace, Speed & Checkpoint Splits",
        body: "View metric and imperial pace (/km and /mi), speed (km/h and mph), and cumulative split times at 1 km, 5K, 10K, 15K, Half Marathon, 30K, and Finish.",
      },
      {
        title: "4. Apply Directly to the Route Generator",
        body: "Click Use Pace in Route Generator to load your calculated pace into the main activity panel so your GPX, FIT, or stats overlay PNG matches your exact target.",
      },
    ],
    faqs: [
      {
        question: "How does the Strava pace calculator compute min/km and min/mi?",
        answer:
          "Divide total elapsed time in minutes by distance in kilometers for min/km, then multiply by 1.609344 to convert to min/mi. Speed in km/h equals 60 divided by min/km.",
      },
      {
        question: "What pace do I need for a 25-minute 5K?",
        answer:
          "Running 5 km in 25:00 requires an average pace of 5:00 /km (8:03 /mi), which equals 12.0 km/h (7.5 mph). Each kilometer split is 5:00.",
      },
      {
        question: "Can I calculate splits for custom distances?",
        answer:
          "Yes. Type any positive distance in km or miles into the distance input. The splits table automatically lists standard checkpoints below your distance plus an exact Finish row.",
      },
      {
        question: "What happens when I click Use Pace in Route Generator?",
        answer:
          "Your calculated pace is applied directly to the route generator's pace control (clamped to the valid running pace range of 2:30/km to 12:00/km) so any route you draw or export uses that pace.",
      },
      {
        question: "Does switching units keep my distance and pace in sync?",
        answer:
          "Yes. Toggling between Metric and Imperial automatically converts the distance and pace inputs while displaying both /km and /mi paces side by side in the results summary.",
      },
    ],
  },
  {
    id: "gps-art-generator",
    slug: "gps-art-generator",
    lang: "en",
    langLabel: "English",
    navLabel: "GPS Art Generator",
    title: "GPS Art & Strava Drawing Generator — Heart, Circle & Star Routes",
    description:
      "Create GPS art and Strava route drawings in seconds. Use built-in Heart, Circle, and Star shape templates with target distance presets or freehand drawing, then export GPX, FIT, or PNG.",
    keywords:
      "gps drawing, strava art generator, heart strava route, circle gps art, star gps route, strava shape route generator",
    h1: "GPS Art & Strava Shape Route Generator",
    subtitle:
      "Draw Heart, Circle, Star, or custom freehand GPS art anywhere on Earth with target distance presets, optional road alignment, and instant GPX, FIT, or PNG export.",
    priority: "0.8",
    initialApp: { drawMode: "heart" },
    guideHeading: "How to Create Strava GPS Art on Any Map",
    guideIntro:
      "Heart shape mode is ready below — pick a city, set a target distance, and generate a clean GPS drawing.",
    guideSteps: [
      {
        title: "1. Pick Heart, Circle, Star, or Manual Mode",
        body: "Choose Heart, Circle, or Star in the Draw Tool panel to place a geometric GPS shape centered on your current map view, or switch to Manual to sketch custom letters and drawings.",
      },
      {
        title: "2. Set a Target Distance Preset",
        body: "Select Auto to scale the shape to your viewport, or pick 3K, 5K, 10K, or Half (or imperial mile presets) to size the GPS art to a realistic workout length.",
      },
      {
        title: "3. Keep Clean Geometry or Align to Roads",
        body: "Leave the route as crisp geometric GPS art or click Align Path to Road to snap the shape onto surrounding streets, parks, and footpaths.",
      },
      {
        title: "4. Export as GPX, FIT, or Route Overlay PNG",
        body: "Download a GPX or FIT file to upload to Strava, or open the Stats Overlay PNG studio to showcase your heart, circle, or star route trace as a transparent sticker.",
      },
    ],
    faqs: [
      {
        question: "What GPS art shapes are built into Fake My Run?",
        answer:
          "Fake My Run includes one-click Circle, Heart, and Star shape templates alongside a Manual click-to-draw tool for custom figures, initials, or loops.",
      },
      {
        question: "Can I control how long my heart or star GPS route is?",
        answer:
          "Yes. When a shape tool is selected, pick a target distance preset (3K, 5K, 10K, or Half in metric; 2, 3, 5, or 10 mi in imperial) to scale the generated shape automatically.",
      },
      {
        question: "Should I align GPS art to roads?",
        answer:
          "If you want the activity to follow real city streets, click Align Path to Road. If you want a crisp geometric heart or star silhouette—for example over a large park or open area—you can export without road alignment.",
      },
      {
        question: "Does GPS art include realistic timestamps and elevation?",
        answer:
          "Yes. Every generated shape receives terrain elevation samples, pace variability, optional GPS jitter, heart rate, and cadence before exporting to GPX or FIT.",
      },
      {
        question: "Can I export just a transparent PNG of my GPS art trace?",
        answer:
          "Yes. Open Stats Overlay PNG after generating your shape to download a transparent PNG showing your route silhouette alongside distance, pace, and duration.",
      },
    ],
  },
  {
    id: "how-to-upload-gpx-to-strava",
    slug: "how-to-upload-gpx-to-strava",
    lang: "en",
    langLabel: "English",
    navLabel: "Upload GPX Guide",
    title: "How to Upload a GPX or FIT File to Strava & Garmin Connect",
    description:
      "Step-by-step guide to creating a realistic GPX or FIT activity file and uploading it to Strava Web or Garmin Connect, with tips for timestamps, sport types, and troubleshooting.",
    keywords:
      "how to fake strava, how to fake a strava run, upload gpx to strava, import fit to garmin, strava manual file upload",
    h1: "How to Upload a GPX or FIT File to Strava & Garmin",
    subtitle:
      "Generate a realistic activity below, then follow four straightforward steps to upload your .gpx or .fit file to Strava Web or Garmin Connect.",
    priority: "0.8",
    initialApp: {},
    guideHeading: "Step-by-Step GPX & FIT Upload Guide",
    guideIntro:
      "Strava and Garmin Connect both support direct file imports through their web dashboards.",
    guideSteps: [
      {
        title: "1. Create & Download Your GPX or FIT File",
        body: "Draw your route on the map below, align it to roads, verify your sport type, date, start time, and pace, then click Download GPX (.gpx) or Download FIT (.fit).",
      },
      {
        title: "2. Upload on Strava Web",
        body: 'Sign in at strava.com in a desktop or mobile browser, click the "+" icon in the top-right header, choose "Upload Activity", switch to the "File" tab, and select your .gpx or .fit file.',
      },
      {
        title: "3. Import on Garmin Connect Web",
        body: 'Sign in at connect.garmin.com, click the cloud-upload icon in the top-right corner, select "Import Data", and drop your .gpx or .fit file to add it to your Activities list.',
      },
      {
        title: "4. Verify Sport, Privacy & Details Before Saving",
        body: "Confirm the activity title, sport category, and visibility setting before clicking Save. If Strava flags a duplicate timestamp, pick a different date or start time and re-export.",
      },
    ],
    faqs: [
      {
        question: "Can I upload a GPX file from the Strava mobile app?",
        answer:
          "The native Strava iOS and Android apps do not have a built-in GPX file uploader. Open strava.com/upload/select in your mobile browser (Chrome or Safari) to upload .gpx or .fit files directly from your phone.",
      },
      {
        question: "Why did Strava say my upload is a duplicate activity?",
        answer:
          "Strava rejects files whose start timestamp matches an existing activity on your account. Change the Date or Start Time in the Activity Details panel, download a new file, and upload again.",
      },
      {
        question: "Is GPX or FIT better when uploading to Strava and Garmin?",
        answer:
          "Both formats work reliably. FIT 2.0 (.fit) is compact and natively carries heart rate, cadence, speed, and elevation records the way GPS watches do, while GPX 1.1 (.gpx) is easy to inspect and universally accepted.",
      },
      {
        question: "Why does Strava sometimes show slightly different elevation?",
        answer:
          "Strava may cross-check GPS tracks against its own elevation basemap depending on device metadata and elevation smoothing. Exporting with real terrain elevation and road alignment keeps numbers closely aligned.",
      },
      {
        question: "Does Garmin Connect sync imported FIT activities to Strava?",
        answer:
          "If your Garmin Connect account is linked to Strava, activities imported into Garmin Connect typically sync automatically, or you can upload the same FIT/GPX file directly to Strava.",
      },
    ],
  },
  {
    id: "gpx-editor",
    slug: "gpx-editor",
    lang: "en",
    langLabel: "English",
    navLabel: "GPX Editor",
    title: "Free Online GPX Editor & GPX to FIT Converter — Edit Pace & Date",
    description:
      "Import any existing .gpx file directly in your browser to change its date, start time, pace, sport type, title, or heart rate and cadence, align it to roads, and re-export as GPX, FIT, or PNG.",
    keywords:
      "gpx editor, edit gpx file, change gpx pace date, gpx to fit converter, online gpx editor free, modify gpx timestamps",
    h1: "Online GPX Editor & GPX to FIT Converter",
    subtitle:
      "Upload any existing .gpx track directly in your browser to edit pace, date, start time, sport, title, and sensor telemetry, then re-export as GPX 1.1, Garmin FIT 2.0, or PNG.",
    ctaLabel: "Import GPX File",
    priority: "0.8",
    initialApp: { highlightGpxImport: true },
    guideHeading: "How to Edit a GPX File or Convert GPX to FIT",
    guideIntro:
      "Your GPX file is parsed locally in your browser — nothing is uploaded to a server.",
    guideSteps: [
      {
        title: "1. Import Your Existing .gpx Track",
        body: "Click Import GPX on the map toolbar and select any .gpx file. The route, detected sport, distance, and average pace load onto the map immediately.",
      },
      {
        title: "2. Edit Pace, Sport, Date, Time & Title",
        body: "Adjust the activity title, description, sport type (Run, Ride, Walk, Hike), start date and time, or drag the pace/speed slider to recalculate every trackpoint timestamp.",
      },
      {
        title: "3. Re-Align to Roads or Add Sensor Telemetry",
        body: "Optionally click Align Path to Road to clean up noisy GPS tracks, and expand Realism & Sensors to configure heart rate, cadence, pace variability, and GPS drift.",
      },
      {
        title: "4. Re-Export as GPX, Garmin FIT, or PNG Overlay",
        body: "Save your updated file as GPX 1.1, convert it directly to a Garmin FIT 2.0 (.fit) activity file, or generate a transparent stats overlay PNG from the edited track.",
      },
    ],
    faqs: [
      {
        question: "Can I change the date, start time, and pace of a GPX file?",
        answer:
          "Yes. After clicking Import GPX, set any new Date, Start Time, and target Pace or Speed. When you download, Fake My Run regenerates consistent timestamps across every trackpoint.",
      },
      {
        question: "Can I convert a GPX file to a Garmin FIT file?",
        answer:
          "Yes. Import your .gpx file, review the sport, pace, and optional heart rate and cadence settings, then click Download FIT to export a Garmin FIT 2.0 (.fit) file.",
      },
      {
        question: "Are my uploaded GPX files sent to a server?",
        answer:
          "No. GPX parsing, timestamp recalculation, FIT encoding, and PNG rendering all happen locally in your browser. Road alignment only queries Mapbox directions if you explicitly click Align Path to Road.",
      },
      {
        question: "Can I fix a glitchy GPS track by snapping it to roads?",
        answer:
          "Yes. Once imported, click Align Path to Road to snap waypoints onto real roads and paths, or use Undo, Close Loop, and Out & Back tools to refine the geometry.",
      },
      {
        question: "Can I change a walk or ride GPX into a run (or vice versa)?",
        answer:
          "Yes. After importing your GPX, switch the Activity Type selector between Run, Ride, Walk, and Hike before exporting as GPX or FIT.",
      },
    ],
  },
  {
    id: "locale-id",
    slug: "id",
    lang: "id",
    langLabel: "Bahasa Indonesia",
    navLabel: "Bahasa Indonesia",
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
    initialApp: {},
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
    navLabel: "Tiếng Việt",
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
    initialApp: {},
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
    navLabel: "Português",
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
    initialApp: {},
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
    navLabel: "Español",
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
    initialApp: {},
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
    navLabel: "Français",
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
    initialApp: {},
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
    navLabel: "Deutsch",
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
    initialApp: {},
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

export const TOOL_PAGES: SeoPageConfig[] = SEO_PAGES.filter(
  (page) => page.slug !== "" && page.lang === "en"
);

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
