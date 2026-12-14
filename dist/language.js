const labels = {
  "Sestavená mřížka": "Full grid assembled",
  "Vybraná buňka": "Selected Cell",
  "Vybraná vanička": "Selected Tray",
  "Čepy vybrané buňky": "Selected Pins",
  "Dělení a slučování": "Split and merge",
  "← Zpět do mřížky": "← Back to grid",
  "Buňka": "Cell",
  "Možnosti exportu": "Export options",
  "Samostatný rám vybrané buňky pro tisk.": "The selected cell's outer case for printing.",
  "Samostatná výsuvná vanička vybrané buňky.": "The selected cell's pull-out tray.",
  "Sada čtyř čepů pro spojení modulů nad sebou.": "Four pins for joining stacked cases.",
  "Upravitelný model vybrané buňky pro OpenSCAD.": "An editable OpenSCAD model of the selected cell.",
  "Jeden soubor se sestavenou mřížkou, zasunutými vaničkami a čepy.": "One assembled model with the trays and pins in place.",
  "Samostatné STL díly celé mřížky a přehled rozložení.": "Individual STL parts for the full grid plus a layout guide.",
  "Rozdělit vedle sebe": "Split side by side",
  "Rozdělit nad sebe": "Split vertically",
  "Sloučit doprava": "Merge right",
  "Sloučit dolů": "Merge down",
  "STL celé mřížky obsahuje sestavené díly včetně zasunutých vaniček. Pro samostatný tisk použij ZIP nebo jednotlivé díly.": "The grid STL contains the assembled parts with trays fully inserted. For separate prints, use the ZIP or individual files.",
  "Voštinový organizér": "Honeycomb Organizer",
  "Uprav model a stáhni jednotlivé díly pro 3D tisk.": "Customize your organizer and download individual parts for 3D printing.",
  "Obnovit vše": "Reset everything",
  "Obnovit celý organizér?": "Reset the entire organizer?",
  "Vrátíš se k výchozí mřížce 2 × 2 v režimu „Všechny sestavy“. Všechny uložené úpravy buněk v tomto prohlížeči se smažou.": "This restores the default 2 × 2 grid in “All assemblies” mode and clears all saved cell edits in this browser.",
  "Zrušit": "Cancel",
  "Ano, obnovit vše": "Yes, reset everything",
  "Nastavení": "Settings",
  "Jednoduché": "Simple",
  "Pokročilé": "Advanced",
  "Co chceš upravovat?": "What do you want to edit?",
  "Všechny sestavy": "All assemblies",
  "Vybranou buňku": "Selected cell",
  "Rozložení": "Layout",
  "Sloupce": "Columns",
  "Řady": "Rows",
  "Buňky mřížky": "Grid cells",
  "Šířka platí pro sloupec, výška pro řadu. Hloubku a čepy sdílejí všechny buňky.": "Width applies to the column and height to the row. All cells share depth and pin settings.",
  "Parametry modelu": "Model parameters",
  "Náhled a stažení": "Preview and downloads",
  "Zobrazený díl": "Displayed part",
  "Sestava": "Assembly",
  "Modul": "Module",
  "Vanička": "Tray",
  "Celá mřížka": "Full grid",
  "Srovnat pohled": "Reset view",
  "Otočný 3D náhled STL": "Interactive 3D STL preview",
  "Vysunutí vaničky": "Tray extension",
  "Vysunutí vaničky v procentech": "Tray extension in percent",
  "Tažením otočíš · kolečkem nebo gestem přiblížíš": "Drag to rotate · scroll or pinch to zoom",
  "Zkusit znovu": "Try again",
  "Tiskové soubory": "Print files",
  "Stáhnout pro tisk": "Download for printing",
  "Čtyři čepy": "Four pins",
  "Zdroj": "Source",
  "Použité knihovny": "Third-party libraries",
  "Rozměry přihrádky": "Module dimensions",
  "Šířka": "Width",
  "Hloubka": "Depth",
  "Výška": "Height",
  "Perforace": "Perforation",
  "Tloušťka panelu": "Panel thickness",
  "Velikost otvoru": "Opening size",
  "Žebro mezi otvory": "Rib width",
  "Lem panelu": "Panel border",
  "Výška vaničky": "Tray height",
  "Stěna vaničky": "Tray wall thickness",
  "Tloušťka dna": "Base thickness",
  "Boční okraj dna": "Base side border",
  "Vůle na jednu stranu": "Clearance per side",
  "Vůle za vaničkou": "Rear clearance",
  "Poloměr úchopu": "Finger cutout radius",
  "Velikost otvoru (0 = převzít)": "Opening size (0 = inherit)",
  "Šířka žebra (0 = převzít)": "Rib width (0 = inherit)",
  "Vedení a stohování": "Rails and stacking",
  "Šířka vodicího pruhu": "Rail width",
  "Šířka zesíleného rohu": "Reinforced corner width",
  "Hloubka otvoru": "Socket depth",
  "Průměr čepu": "Pin diameter",
  "Průměr otvoru": "Socket diameter",
  "Délka čepu": "Pin length",
  "Šestiúhelníky": "Hexagons",
  "Mezi protilehlými plochami": "Width across flats",
  "Kruhy": "Circles",
  "Průměr": "Diameter",
  "Kosočtverce": "Diamonds",
  "Od špičky ke špičce": "Point to point",
  "Čtverce": "Squares",
  "Délka strany": "Side length",
  "Trojúhelníky": "Triangles",
  "Osmiúhelníky": "Octagons",
  "Vodorovné štěrbiny": "Horizontal slots",
  "Délka štěrbiny": "Slot length",
  "Svislé štěrbiny": "Vertical slots",
  "Plné stěny přihrádky": "Solid module panels",
  "Plné stěny vaničky": "Solid tray panels",
  "Strop": "Top",
  "Dno": "Bottom",
  "Levý bok": "Left",
  "Pravý bok": "Right",
  "Záda": "Back",
  "Čelo": "Front",
  "Přidat vaničku": "Include tray",
  "Tvar otvorů": "Opening shape",
  "Stejný jako přihrádka": "Same as module",
  "3D náhled tu není dostupný. Model můžeš stáhnout.": "3D preview unavailable. You can still download the model.",
  "Navíc můžeš upravit jednotlivé stěny, vůle, vedení a čepy.": "Also customize individual panels, clearances, rails and pins.",
  "Rozměry, vzor a vanička. Pokročilé hodnoty zůstávají v platnosti.": "Dimensions, pattern and tray. Advanced settings still apply.",
  "Obnovit vybranou buňku": "Reset selected cell",
  "Obnovit všechny sestavy": "Reset all assemblies",
  "s vaničkou": "with tray",
  "otevřená": "open",
  "Změní se jen upravená hodnota. Kliknutím na buňku ji upravíš samostatně.": "Only the setting you edit changes. Click a cell to edit it individually.",
  "Vyber buňku v mřížce. Ostatní sestavy si ponechají vlastní nastavení.": "Select a cell in the grid. Other assemblies keep their individual settings.",
  "Převzít z přihrádky": "Inherit from module",
  "Načítám…": "Loading…",
  "Připravuji soubory…": "Preparing files…",
  "Dopočítávám…": "Rendering…",
  "Rychlý náhled": "Quick preview",
  "Načítám model…": "Loading model…",
  "Po uvolnění dopočítám přesný model.": "Release to render the precise model.",
  "Počítám přesný model…": "Rendering the precise model…",
  "Náhled odpovídá aktuálním rozměrům.": "Preview matches the current dimensions.",
  "Některý modul přesahuje tiskový prostor A1 mini (180 × 180 × 180 mm).": "At least one module exceeds the A1 mini build volume (180 × 180 × 180 mm).",
  "Jednotlivé moduly se rozměrově vejdou na A1 mini.": "Each module fits the A1 mini build volume.",
  "Výpočetní modul se nepodařilo načíst.": "Could not load the rendering engine.",
  "Připravuji výpočet…": "Preparing to render…",
  "Přepočet se nezdařil.": "Rendering failed.",
  "Mřížka voštinového organizéru": "Honeycomb organizer grid",
  "Řada 1 je nahoře. Sloupec A je vlevo. Každý STL tiskni samostatně.": "Row 1 is at the top. Column A is on the left. Print each STL separately.",
  "otevřená buňka": "open cell",
  "Vyber tvar otvorů.": "Choose an opening shape.",
  "Vyber tvar otvorů ve vaničce.": "Choose a tray opening shape.",
  "Velikost otvoru vaničky musí být 0 nebo alespoň 5 mm.": "Tray opening size must be 0 or at least 5 mm.",
  "Šířka žebra vaničky musí být 0 nebo alespoň 0,8 mm.": "Tray rib width must be 0 or at least 0.8 mm.",
  "Zmenši lem, aby se voština vešla do panelů.": "Reduce the border so the pattern fits the panels.",
  "Lem musí být alespoň stejně široký jako nejtlustší stěna.": "The border must be at least as wide as the thickest wall.",
  "Dno a stěny potřebují dostatečný lem, aby držely pohromadě.": "Increase the border to connect the base and walls.",
  "Zmenši tloušťku nebo boční okraj dna.": "Reduce the base thickness or side border.",
  "Úchop se nevejde do čela. Zmenši jeho poloměr.": "Reduce the finger cutout radius to fit the front panel.",
  "Vodicí pruh musí přesahovat boční vůli vaničky.": "Rail width must exceed the tray side clearance.",
  "Uprav šířku rohu, aby kolem otvoru zůstal materiál.": "Adjust the corner width to leave material around the socket.",
  "Otvor musí mít větší průměr než čep.": "Socket diameter must exceed pin diameter.",
  "Délka čepu musí být mezi hloubkou otvoru a jejím dvojnásobkem.": "Pin length must be greater than the socket depth and less than twice that depth."
};
export let english = false;
try { english = localStorage.getItem('organizer-language') === 'en'; } catch {}
export const t = text => english ? (labels[text] ?? text) : text;

// Bind static labels once. Keep form controls, canvas and camera alive on language changes.
export function bindLanguage(onChange) {
  const bindings = [];
  const walker = document.createTreeWalker(document, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode, raw = node.data, key = raw.trim();
    if (Object.hasOwn(labels,key)) bindings.push(()=>node.data=raw.replace(key,t(key)));
  }
  for(const node of document.querySelectorAll('[aria-label]')){
    const label=node.getAttribute('aria-label');
    const mm=label.endsWith(' v mm');
    bindings.push(()=>node.setAttribute('aria-label',mm?t(label.slice(0,-5))+(english?' in mm':' v mm'):t(label)));
  }
  function apply(en){
    english=en;
    document.documentElement.lang=en?'en':'cs';
    for(const bind of bindings) bind();
    for(const button of document.querySelectorAll('[data-lang]'))
      button.setAttribute('aria-pressed',button.dataset.lang===document.documentElement.lang);
    document.querySelector('meta[name=description]').content=document.querySelector('.top p').textContent;
  }
  apply(english);
  for(const button of document.querySelectorAll('[data-lang]')) button.onclick=()=>{
    apply(button.dataset.lang==='en');
    try { localStorage.setItem('organizer-language',document.documentElement.lang); } catch {}
    onChange();
  };
}
