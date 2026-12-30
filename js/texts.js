// Všechny texty appky. [česky, anglicky]
export const UI = {
  title: ['Jak vzniká skleněná perle', 'How a glass bead is made'],
  lead: ['Vyberte stroj a podívejte se, jak pracuje.', 'Choose a machine and watch it work.'],
  run: ['Ukázka', 'Watch'], steps: ['Krok za krokem', 'Step by step'], parts: ['Díly', 'Parts'],
  back: ['Zpět', 'Back'], play: ['Spustit', 'Play'], pause: ['Zastavit', 'Pause'],
  speed: ['Rychlost', 'Speed'], glass: ['Barva skla', 'Glass colour'], prev: ['Předchozí', 'Previous'], next: ['Další', 'Next'],
  tap: ['Klepněte na kterýkoli díl stroje.', 'Tap any part of the machine.'], view: ['Celý stroj', 'Whole machine'],
  note: ['Názorný model, rozměry a tempo jsou přibližné.', 'Illustrative model. Dimensions and pace are approximate.'],
  loading: ['Načítám stroj', 'Loading the machine'], fail: ['Stroj se nepodařilo načíst. Zkontrolujte připojení a zkuste to znovu.', 'The machine could not be loaded. Check your connection and try again.'],
  retry: ['Zkusit znovu', 'Try again'],
};
export const COLORS = [
  ['#c4283c', 'Rubín', 'Ruby'], ['#2a8f86', 'Smaragd', 'Emerald'], ['#2f62b5', 'Safír', 'Sapphire'],
  ['#e0a63c', 'Topaz', 'Topaz'], ['#8a5bb0', 'Ametyst', 'Amethyst'], ['#dfe9ec', 'Krystal', 'Crystal'],
];
export const MACHINES = {
  maturovka: {
    name: ['Maturovo mačkadlo', 'Matura press'],
    sub: ['Perly z proužku roztaveného skla', 'Beads from a stream of molten glass'],
    run: ['Sklo teče z pece dolů mezi dvě poloviny formy. Ty ho stisknou, jehla udělá dírku a perla odjede po skluzu.',
      'Glass flows from the furnace between two halves of a mould. They press it, a needle makes the hole and the bead slides away.'],
    steps: [
      { t: ['Skleněné tyče', 'Glass rods'], x: ['Žlabem nahoře sjíždějí barevné skleněné tyče do pece.', 'Coloured glass rods slide down the chute into the furnace.'], cam: 'chute', phase: [0, 1] },
      { t: ['Tavení', 'Melting'], x: ['Tyče se na spodním konci taví. Sklo vytéká otvorem ve dně jako žhavý proužek.', 'The lower ends melt and the glass runs out through the bottom as a glowing stream.'], cam: 'outlet', phase: [0, 1], ghost: ['hlava', 'celist'] },
      { t: ['Stisk', 'Pressing'], x: ['Dvě poloviny formy, takzvané kapličky, se sevřou kolem skla a dají perle tvar.', 'Two mould halves close around the glass and give the bead its shape.'], cam: 'mould', phase: [0, 0.14], ghost: ['hlava', 'celist', 'ojnice'] },
      { t: ['Dírka', 'The hole'], x: ['Do ještě měkkého skla zajede jehla a vytvoří dírku na navlékání.', 'While the glass is still soft, a needle enters and makes the threading hole.'], cam: 'mould', phase: [0.12, 0.3], ghost: ['hlava', 'celist', 'ojnice', 'kap_predni'] },
      { t: ['Cesta dolů', 'Moving with the glass'], x: ['Forma sjíždí dolů spolu s proužkem, aby se sklo netrhalo.', 'The mould travels down together with the stream so the glass does not tear.'], cam: 'mould', phase: [0.26, 0.62], ghost: ['hlava', 'celist', 'ojnice', 'kap_predni'] },
      { t: ['Otevření', 'Opening'], x: ['Jehla vyjede, forma se otevře a vrátí se nahoru pro další perlu.', 'The needle withdraws, the mould opens and returns to the top for the next bead.'], cam: 'mould', phase: [0.58, 1], ghost: ['hlava', 'celist', 'ojnice'] },
      { t: ['Hotové perly', 'Pressed beads'], x: ['Vychladlé perly, zatím spojené přebytečným sklem, sjíždějí po skluzu.', 'The cooled beads, still joined by surplus glass, slide down the chute.'], cam: 'slide', phase: [0, 1] },
    ],
  },
  kopalovka: {
    name: ['Kopalovo mačkadlo', 'Kopal press'],
    sub: ['Ruční práce mačkáře s nahřátou tyčí', 'A presser working by hand with a heated rod'],
    run: ['Mačkář nahřeje konec skleněné tyče v peci a vloží ho mezi kapličky. Stisk a dírku zařídí stroj, každý kus ale prochází rukama člověka.',
      'The presser heats the end of a glass rod and places it between the moulds. The machine presses and pierces, yet every piece passes through human hands.'],
    steps: [
      { t: ['Nahřívání', 'Heating'], x: ['Konce skleněných tyčí se nahřívají v malé peci, dokud sklo nezměkne.', 'The ends of the glass rods are heated in a small furnace until the glass softens.'], cam: 'furnace', phase: [0, 0.03] },
      { t: ['Mačkář bere tyč', 'Taking the rod'], x: ['Mačkář drží tyč za kovový nástavec a přenese ji od pece k lisu.', 'The presser holds the rod by its metal holder and carries it from the furnace to the press.'], cam: 'man', phase: [0, 0.2] },
      { t: ['Vložení do formy', 'Into the mould'], x: ['Žhavý konec přiloží mezi horní a spodní kapličku.', 'The glowing end goes between the upper and the lower mould.'], cam: 'mould', phase: [0.175, 0.225], ghost: ['lampa'] },
      { t: ['Vačka tlačí', 'The cam presses'], x: ['Hřídel se otáčí a vačka na něm tlačí horní kapličku dolů.', 'The shaft turns and the cam on it pushes the upper mould down.'], cam: 'cams', phase: [0.2, 0.262], ghost: ['lampa'] },
      { t: ['Stisk a dírka', 'Pressing and piercing'], x: ['Sklo dostane tvar a jehla v něm vytvoří dírku.', 'The glass takes its shape and the needle makes the hole.'], cam: 'mould', phase: [0.215, 0.33], ghost: ['lampa', 'beran', 'vedeni_jehly'] },
      { t: ['Do kotlíku', 'Into the pot'], x: ['Forma se otevře a výlisek vyjede zadní stranou stroje do kotlíku.', 'The mould opens and the pressed piece leaves at the back of the machine into the pot.'], cam: 'pot', phase: [0.3, 0.4] },
      { t: ['A znovu', 'And again'], x: ['Z jednoho nahřátí vznikne několik kusů. Pak se tyč vrátí do pece a mačkář vezme další.', 'One heating gives several pieces. The rod then goes back to the furnace and the presser takes the next one.'], cam: 'man', phase: [0.36, 1] },
    ],
  },
};
// Názvy dílů, které se ukážou po klepnutí
export const PARTS = {
  maturovka: {
    ram: ['Rám stroje', 'Machine frame'], skrin: ['Skříň s pohonem', 'Drive cabinet'], kolejnice: ['Kolejnice pece', 'Furnace rail'], kolejnice_p: ['Kolejnice pece', 'Furnace rail'],
    podvozek: ['Podvozek pece', 'Furnace carriage'], trmen: ['Třmen pro zvedání pece', 'Furnace lifting yoke'], sroub_zvedaci: ['Šroub s klikou pro nastavení výšky pece', 'Crank screw for furnace height'],
    pec: ['Tavicí pec', 'Melting furnace'], horak: ['Hořák', 'Burner'], zlab: ['Žlab na skleněné tyče', 'Glass rod chute'], madlo_dolni: ['Madlo pro posun pece', 'Furnace handle'],
    hridel: ['Vačkový hřídel', 'Camshaft'], hlava: ['Mačkací hlava', 'Press head'], celist: ['Pohyblivá čelist', 'Moving jaw'], jehla: ['Jehla na dírku', 'Piercing needle'], ojnice: ['Ojnice', 'Connecting rod'],
    rucni_kolo: ['Ruční kolo', 'Hand wheel'], skluz: ['Skluz na perly', 'Bead slide'], rozvadec: ['Ovládací skříň', 'Control cabinet'], plechovka: ['Zásobník', 'Reservoir'], lampa: ['Lampa', 'Lamp'], stinidlo: ['Lampa', 'Lamp'],
    stupinek: ['Dřevěný stupínek', 'Wooden step'], barel: ['Sud', 'Barrel'], kanystr: ['Kanystr', 'Canister'], kola: ['Kolečko podvozku', 'Carriage wheel'],
    kap_zadni: ['Kaplička, zadní polovina formy', 'Mould, rear half'], kap_predni: ['Kaplička, přední polovina formy', 'Mould, front half'], pruziny: ['Pružina hlavy', 'Head spring'], miska: ['Miska na perly', 'Bead dish'], tyce: ['Skleněné tyče', 'Glass rods'], sklo: ['Žhavé sklo', 'Hot glass'],
  },
  kopalovka: {
    podstavec: ['Podstavec s vanou', 'Base with tray'], panel_l: ['Kryt podstavce', 'Base panel'], panel_p: ['Kryt podstavce', 'Base panel'], panel_z: ['Kryt podstavce', 'Base panel'],
    stojan_l: ['Stojan s ložiskem', 'Column with bearing'], stojan_p: ['Stojan s ložiskem', 'Column with bearing'], vedeni: ['Vedení horní kapličky', 'Upper mould guide'], spodni_forma: ['Spodní kaplička', 'Lower mould'],
    remen: ['Řemen', 'Drive belt'], motor: ['Motor', 'Motor'], konzola: ['Konzola páky se stupnicí', 'Lever bracket with scale'], vedeni_jehly: ['Vedení jehly', 'Needle guide'], plech: ['Šikmý plech', 'Sloping plate'],
    vypinac: ['Vypínač', 'Switch'], lampa: ['Lampa', 'Lamp'], nadrz: ['Nádrž', 'Tank'], tyc: ['Boční tyč', 'Side bar'], pec: ['Nahřívací pec', 'Heating furnace'], vyzdivka: ['Vyzdívka pece', 'Furnace lining'], zar_pece: ['Žár v peci', 'Furnace fire'], samot: ['Šamotová cihla', 'Fire brick'],
    hridel: ['Vačkový hřídel', 'Camshaft'], setrvacnik: ['Setrvačník', 'Flywheel'], venec_cerveny: ['Setrvačník', 'Flywheel'], naboj_cerveny: ['Náboj setrvačníku', 'Flywheel hub'], remenice: ['Řemenice motoru', 'Motor pulley'],
    beran: ['Beran s horní kapličkou', 'Ram with upper mould'], paka: ['Páka jehly', 'Needle lever'], kladka_paky: ['Kladka páky', 'Lever roller'], jehla: ['Jehla na dírku', 'Piercing needle'], kladky: ['Kladka vačky', 'Cam roller'],
    mackar: ['Mačkář', 'The presser'], zidle: ['Židle', 'Chair'], stojanek: ['Stojánek na tyče', 'Rod rest'], kotlik: ['Kotlík na výlisky', 'Pot for pressed pieces'], skluz_vzadu: ['Skluz do kotlíku', 'Slide to the pot'], tyce: ['Skleněná tyč s nástavcem', 'Glass rod with holder'], vylisky: ['Výlisky', 'Pressed pieces'],
  },
};
