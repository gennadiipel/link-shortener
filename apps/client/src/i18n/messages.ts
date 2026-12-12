export const en = {
  header: {
    appName: "Link Shortener",
    brand: "Lapin AMK link shortener",
    navigation: "Main navigation",
    language: "Language",
  },
  home: {
    title: "Create a link",
    description:
      "Paste a URL and shorten it. You’ll get a dashboard with the shortened link and a private edit code.",
  },
  create: {
    title: "Shorten a URL",
    description: "Paste the full URL you want to shorten.",
    formLabel: "Shorten a link",
    inputLabel: "URL to shorten",
    hint: "Save the private edit code from your dashboard to manage the link later.",
    submit: "Shorten",
    pending: "Shortening…",
    continue: "Continue to dashboard",
    requiredUrl: "Enter a URL to shorten.",
    invalidUrl: "Target URL must be an absolute HTTP or HTTPS URL.",
    unreachable: "Could not reach the link service. Please try again.",
    rejectedUrl:
      "The service could not accept this URL. Check it and try again.",
    failed: "Could not shorten the link. Please try again.",
    invalidResponse:
      "The service returned an invalid response. Please try again.",
    storageFailed:
      "Your link was created, but its details could not be saved in this tab. Try continuing again.",
    navigationFailed:
      "Your link was created and saved. Try continuing to the dashboard again.",
  },
  manage: {
    title: "Manage the existing link",
    description:
      "Enter your shortened URL and private edit code to reopen its dashboard.",
    formLabel: "Manage an existing link",
    urlLabel: "Shortened URL",
    urlPlaceholder: "Enter your shortened URL",
    codeLabel: "Private edit code",
    codePlaceholder: "Enter private edit code",
    submit: "Manage link",
    pending: "Opening…",
    hint: "Use the private edit code shown on the link’s dashboard.",
    invalidUrl: "Enter a valid shortened HTTP or HTTPS URL.",
    invalidCode: "Enter the 16-character private edit code.",
    failed: "Could not open the dashboard. Please try again.",
  },
  dashboard: {
    title: "Your shortened link",
    description:
      "This dashboard shows your link’s current details and activity. Use the private edit code below to return later.",
    deletedDescription:
      "You can review this link’s saved details and copy its URL or private code.",
    deletedNotice: "This link has been deleted. This dashboard is read-only.",
    manageAnother: "Manage another link",
    detailsTitle: "Link details",
    detailsDescription: "Review, copy, and manage this shortened link.",
    deletedDetailsDescription:
      "Saved information for this deleted link. Copying is still available.",
    clicksLabel: "Total clicks",
    clicksDescription: "Lifetime clicks since the link was created",
    shortLabel: "Shortened link",
    shortDescription: "The public shortened URL",
    destinationLabel: "Destination URL",
    destinationDescription: "The original URL this link points to",
    delete: "Delete",
    deleting: "Deleting…",
    deleted: "Deleted",
    deletePrompt:
      "Delete this shortened link? It may continue redirecting for up to 60 seconds.",
    deleteFailed: "Could not finish deleting the link. Please try again.",
    codeTitle: "Private edit-access code",
    codeDescription:
      "Use this code to reopen this dashboard and manage your link.",
    deletedCodeDescription: "Use this code to reopen this read-only dashboard.",
    codeHint:
      "Keep this code somewhere secure. Anyone with it can access this link’s dashboard.",
    loading: "Loading your dashboard…",
    loadFailed: "Could not load your dashboard. Please try again.",
  },
  clipboard: {
    copy: "Copy",
    copyCode: "Copy code",
    copied: "Copied!",
    announcement: "Copied to clipboard.",
    failed: "Could not copy. Select the text above and copy it.",
  },
  about: {
    title: "About the project",
    introduction:
      "This link shortener was built as part of three courses at Lapin AMK.",
    summary:
      "The app creates short links and gives you a private dashboard to view clicks and manage each link.",
    awsTitle: "AWS setup",
    diagramLabel:
      "Request flow from the browser through CloudFront to the two AWS origins",
    browser: "Browser",
    website: "Website",
    siteOrigin: "Private S3 bucket",
    siteDescription: "Serves the React build",
    api: "API and short links",
    apiPath: "via a private VPC origin",
    backend: "One EC2 instance in Stockholm",
    backendServices: "OpenResty/Lua, Bun, Redis, and PostgreSQL",
    benchmarkTitle: "Local benchmarks",
    benchmarkCaption:
      "30-second tests on one warmed link. Results show achieved RPS and median latency (p50).",
    targetRate: "Target RPS",
    mac: "Mac terminal",
    docker: "Inside Docker",
    benchmarkNoteStart: "Inside Docker, p50 reached",
    benchmarkNoteEnd: "near {{rate}} RPS.",
  },
  status: {
    notFound: "Page not found",
    notFoundCode: "Error 404",
    notFoundDescription:
      "We couldn’t find that page or short link. Check the URL and try again, or return to the link shortener.",
    unexpectedError: "Something went wrong",
    home: "Back home",
    retry: "Try again",
  },
};

const fi: typeof en = {
  header: {
    appName: "Linkinlyhennin",
    brand: "Lapin AMK:n linkinlyhennin",
    navigation: "Päävalikko",
    language: "Kieli",
  },
  home: {
    title: "Luo linkki",
    description:
      "Liitä verkko-osoite ja lyhennä se. Saat hallintasivun, jolta löydät lyhennetyn linkin ja yksityisen hallintakoodin.",
  },
  create: {
    title: "Lyhennä osoite",
    description: "Liitä lyhennettävä verkko-osoite kokonaisuudessaan.",
    formLabel: "Lyhennä linkki",
    inputLabel: "Lyhennettävä verkko-osoite",
    hint: "Tallenna hallintasivulta löytyvä hallintakoodi, jotta voit hallita linkkiä myöhemmin.",
    submit: "Lyhennä",
    pending: "Lyhennetään…",
    continue: "Jatka hallintasivulle",
    requiredUrl: "Syötä lyhennettävä verkko-osoite.",
    invalidUrl:
      "Syötä täydellinen verkko-osoite, joka alkaa http:// tai https://.",
    unreachable: "Palveluun ei saatu yhteyttä. Yritä uudelleen.",
    rejectedUrl: "Palvelu hylkäsi osoitteen. Tarkista se ja yritä uudelleen.",
    failed: "Linkin lyhentäminen epäonnistui. Yritä uudelleen.",
    invalidResponse:
      "Palvelu palautti virheellisen vastauksen. Yritä uudelleen.",
    storageFailed:
      "Linkki luotiin, mutta sen tietoja ei voitu tallentaa tähän välilehteen. Yritä jatkaa uudelleen.",
    navigationFailed:
      "Linkki luotiin ja tallennettiin. Yritä siirtyä hallintasivulle uudelleen.",
  },
  manage: {
    title: "Hallitse olemassa olevaa linkkiä",
    description:
      "Avaa hallintasivu syöttämällä lyhennetty osoite ja yksityinen hallintakoodi.",
    formLabel: "Hallitse olemassa olevaa linkkiä",
    urlLabel: "Lyhennetty osoite",
    urlPlaceholder: "Syötä lyhennetty osoite",
    codeLabel: "Hallintakoodi",
    codePlaceholder: "Syötä hallintakoodi",
    submit: "Hallitse linkkiä",
    pending: "Avataan…",
    hint: "Käytä linkin hallintasivulla näkyvää hallintakoodia.",
    invalidUrl: "Syötä kelvollinen lyhennetty HTTP- tai HTTPS-osoite.",
    invalidCode: "Syötä 16-merkkinen hallintakoodi.",
    failed: "Hallintasivun avaaminen epäonnistui. Yritä uudelleen.",
  },
  dashboard: {
    title: "Lyhennetty linkkisi",
    description:
      "Hallintasivulta näet linkkisi tiedot ja klikkaukset. Voit palata sivulle alla olevalla hallintakoodilla.",
    deletedDescription:
      "Voit tarkastella linkin tallennettuja tietoja ja kopioida osoitteen tai hallintakoodin.",
    deletedNotice:
      "Linkki on poistettu. Hallintasivulla voi vain tarkastella tietoja.",
    manageAnother: "Hallitse toista linkkiä",
    detailsTitle: "Linkin tiedot",
    detailsDescription: "Tarkastele, kopioi ja hallitse lyhennettyä linkkiäsi.",
    deletedDetailsDescription:
      "Voit edelleen kopioida poistetun linkin tallennetut tiedot.",
    clicksLabel: "Klikkauksia yhteensä",
    clicksDescription: "Klikkaukset linkin luomisesta lähtien",
    shortLabel: "Lyhennetty linkki",
    shortDescription: "Julkinen lyhennetty osoite",
    destinationLabel: "Kohdeosoite",
    destinationDescription: "Alkuperäinen osoite, johon linkki ohjaa",
    delete: "Poista",
    deleting: "Poistetaan…",
    deleted: "Poistettu",
    deletePrompt:
      "Poistetaanko lyhennetty linkki? Se voi vielä ohjata kohteeseen enintään 60 sekunnin ajan.",
    deleteFailed: "Linkin poistaminen epäonnistui. Yritä uudelleen.",
    codeTitle: "Yksityinen hallintakoodi",
    codeDescription:
      "Tällä koodilla voit palata hallintasivulle ja hallita linkkiäsi.",
    deletedCodeDescription:
      "Tällä koodilla voit palata tarkastelemaan poistetun linkin tietoja.",
    codeHint:
      "Säilytä koodi turvallisessa paikassa. Koodin haltija pääsee linkin hallintasivulle.",
    loading: "Ladataan hallintasivua…",
    loadFailed: "Hallintasivun lataaminen epäonnistui. Yritä uudelleen.",
  },
  clipboard: {
    copy: "Kopioi",
    copyCode: "Kopioi koodi",
    copied: "Kopioitu!",
    announcement: "Kopioitu leikepöydälle.",
    failed: "Kopiointi epäonnistui. Valitse yllä oleva teksti ja kopioi se.",
  },
  about: {
    title: "Tietoa projektista",
    introduction:
      "Tämä linkinlyhennin toteutettiin osana kolmea Lapin AMK:n opintojaksoa.",
    summary:
      "Sovelluksella voit lyhentää linkkejä, seurata niiden klikkauksia ja hallita niitä yksityisellä hallintasivulla.",
    awsTitle: "AWS-arkkitehtuuri",
    diagramLabel:
      "Pyyntöjen reitti selaimesta CloudFrontin kautta kahteen AWS-taustapalveluun",
    browser: "Selain",
    website: "Verkkosovellus",
    siteOrigin: "Yksityinen S3-säilö",
    siteDescription: "Tarjoaa React-sovelluksen tiedostot",
    api: "Rajapinta ja lyhytlinkit",
    apiPath: "yksityisen VPC-yhteyden kautta",
    backend: "Yksi EC2-instanssi Tukholmassa",
    backendServices: "OpenResty/Lua, Bun, Redis ja PostgreSQL",
    benchmarkTitle: "Paikalliset kuormitustestit",
    benchmarkCaption:
      "Jokainen testi kesti 30 sekuntia ja käytti yhtä välimuistiin ladattua linkkiä. Taulukossa näkyvät toteutunut pyyntömäärä sekunnissa (RPS) ja mediaaniviive (p50).",
    targetRate: "Tavoite (RPS)",
    mac: "Macin pääte",
    docker: "Dockerissa",
    benchmarkNoteStart: "Dockerissa p50-viive oli",
    benchmarkNoteEnd: "lähes {{rate}} pyynnöllä sekunnissa.",
  },
  status: {
    notFound: "Sivua ei löytynyt",
    notFoundCode: "Virhe 404",
    notFoundDescription:
      "Sivua tai lyhytlinkkiä ei löytynyt. Tarkista osoite ja yritä uudelleen tai palaa etusivulle.",
    unexpectedError: "Jokin meni pieleen",
    home: "Takaisin etusivulle",
    retry: "Yritä uudelleen",
  },
};

export const messages = { fi, en };
export type Locale = keyof typeof messages;

declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "translation";
    resources: { translation: typeof en };
    strictKeyChecks: true;
  }
}
