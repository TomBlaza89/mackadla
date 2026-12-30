# Mačkadla Blažek

Webová appka pro iPhone, iPad i počítač, která ve 3D ukazuje, jak pracuje Maturovo a Kopalovo mačkadlo. Česky a anglicky. Po prvním otevření funguje i bez internetu.

## Co kde je

- `index.html`, `css/app.css`: vzhled
- `js/texts.js`: všechny texty, názvy dílů, kroky a barvy skla
- `js/machines.js`: pohyb strojů
- `js/app.js`: ovládání
- `models/`: 3D modely
- `sw.js`: režim bez internetu

Nic se nesestavuje. Stačí soubory nahrát na web tak, jak jsou.

## Zveřejnění zdarma se soukromým repozitářem (Cloudflare Pages)

1. V Cloudflare vyber Workers & Pages, založ Pages projekt a připoj tento repozitář.
2. Framework preset: None. Build command nech prázdný. Build output directory: `/`
3. Po každé změně v repozitáři se web aktualizuje sám.

Adresu otevře každý, kdo ji zná. Vyhledávače ji podle nastavení stránky indexovat nemají. Kdo chce přihlášení, zapne v Cloudflare Access.

## Přidání na plochu

V Safari otevři adresu, klepni na Sdílet a pak na Přidat na plochu.

## Po každé úpravě

V `sw.js` zvyš číslo verze (teď `mackadla-4`), jinak zařízení ukazují starou verzi.

## Přesnost

Rozměry, průběh vaček a tempo jsou odhad z fotek. Model je názorný a není podkladem pro výrobu ani opravy.

Používá knihovnu three.js (licence MIT, `js/THREE-LICENSE.txt`).
