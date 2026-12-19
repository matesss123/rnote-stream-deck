# Rnote pro Stream Deck

[English](../README.md) · [Stáhnout plugin](https://github.com/matesss123/rnote-stream-deck/releases/latest/download/Rnote.streamDeckPlugin) · [Volitelný profil pro 15 tlačítek](https://github.com/matesss123/rnote-stream-deck/releases/latest/download/Rnote-15.streamDeckProfile) · [Všechna vydání](https://github.com/matesss123/rnote-stream-deck/releases)

Při psaní na tabuli v [Rnote](https://github.com/flxzt/rnote) můžeš držet stylus v jedné ruce a druhou zapínat laser, přepínat nástroje, barvy a tloušťky nebo vracet poslední tahy. Plugin má 23 akcí. Tlačítko barvy i tloušťky nejdřív přepne na pero, i když právě používáš laser nebo gumu.

![Hlavní stránka profilu Rnote 15 s nástroji, barvami, tloušťkami a dvěma složkami](rnote-stream-deck.png)

## Instalace

Potřebuješ **Windows 10 nebo 11 x64**, .NET Framework 4.8, [Stream Deck 7.1 nebo novější](https://docs.elgato.com/streamdeck/sdk/upgrading/v3/) a [Rnote 0.14.2 pro Windows](https://github.com/flxzt/rnote/releases/tag/v0.14.2). Node.js je součástí aplikace Stream Deck. K používání pluginu nepotřebuješ MCP ani vývojové nástroje.

1. Spusť aplikaci Stream Deck. Stáhni [Rnote.streamDeckPlugin](https://github.com/matesss123/rnote-stream-deck/releases/latest/download/Rnote.streamDeckPlugin), otevři ho dvojklikem a potvrď instalaci. Jde o komunitní vydání bez digitálního podpisu. Oba soubory si můžeš ověřit pomocí [kontrolních součtů SHA-256](https://github.com/matesss123/rnote-stream-deck/releases/latest/download/SHA256SUMS.txt).
2. Pro Stream Deck s rozložením 5 × 3 stáhni [Rnote-15.streamDeckProfile](https://github.com/matesss123/rnote-stream-deck/releases/latest/download/Rnote-15.streamDeckProfile). Dvojklikem ho přidej jako samostatný profil **Rnote 15**. Na jiných modelech stačí přetáhnout jednotlivé akce z kategorie **Rnote** do vlastního profilu.
3. Vyber profil, přepni se do dokumentu v Rnote a vyzkoušej pero a gumu. Pokud je v popředí jiná aplikace, tlačítko zobrazí varování a plugin do ní nepošle zkratku.

## Laserové ukazovátko

Vpravo v prostřední řadě otevři **Paletu**. Stiskni **Laser**, červený terč vpravo dole, a táhni perem nebo myší po tabuli. Červená stopa v Rnote sama zmizí. K psaní se vrať výběrem barvy nebo tloušťky přímo v Paletě, případně tlačítkem **Pero** na hlavní stránce.

![Na hlavní stránce otevři žlutou paletu a potom stiskni červený terč vpravo dole.](laser.png)

**Aktualizace z verze 1.0** — Po instalaci nové verze pluginu přetáhni v editoru Stream Decku akci **Rnote → Laser** na druhé tlačítko **Znovu** ve složce Paleta. Na hlavní stránce tlačítko Znovu zůstává. Vlastní rozložení i kalibraci můžeš zachovat bez dalšího importu profilu.

Laser funguje bez kalibrace pera. Otevře [panel Nástroje v Rnote](https://github.com/flxzt/rnote/blob/v0.14.2/crates/rnote-ui/data/ui/penssidebar/toolspage.ui), v paměti zkontroluje ikony a klikne na terč pod lupou. Panel proto nech viditelný a vypni režim soustředění. Když je panel skrytý nebo se nepodaří potvrdit výběr terče, tlačítko zobrazí varování. Rnote už v tu chvíli může být přepnuté na Nástroje.

## První nastavení pera

Devět barev a tři předvolby tloušťky si upravíš **přímo v Rnote**. Tlačítko si pamatuje pořadí vybrané předvolby. Až Rnote změnu uloží, aktualizuje se i její náhled na Stream Decku. Čísla na barevných tlačítkách označují pozice v paletě. U tlouštěk se zobrazuje uložená hodnota.

1. Otevři v Rnote prázdný dokument. Nech viditelnou horní řadu barev i boční panel pera. Posuň stranou vše, co je překrývá.
2. V editoru Stream Decku vyber tlačítko **Pen color** nebo **Stroke width**. Přepínačem **CZ** nastav češtinu pro panel i průvodce. Vyber políčko barvy nebo předvolbu tloušťky.
3. Běžné rozložení se rozpozná samo. Pro přesnější nastavení klikni na **Nastavit polohy** a do **20 sekund** se přepni do Rnote. Průvodce zapne pero a zobrazí dočasný snímek okna.
4. Klikni postupně do středu pěti prvků podle obrázku. Začni ikonou barvy tahu, pokračuj prvním a devátým políčkem palety a skonči horní a spodní tečkou tloušťky. V náhledu zkontroluj všechny značky a klikni na **Uložit**. **Backspace** tě vrátí o krok zpět a **Esc** průvodce zavře. Nastavení platí pro všechna tlačítka.

![Pět bodů pro nastavení pera. Barva tahu, první a devátá barva palety, horní a spodní tečka tloušťky.](setup-cs.png)

Vyzkoušej přepnutí z gumy na barvu a nakresli čáru. Změň tloušťku a nakresli druhou. U průhledné barvy nebude tah vidět. Pokud jsi právě upravil paletu, můžeš v nastavení tlačítka kliknout na **Obnovit**.

## Rozložení profilu Rnote 15

| Řada | Vlevo | 2 | 3 | 4 | Vpravo |
| --- | --- | --- | --- | --- | --- |
| Horní | Pero | Guma | Výběr | Zpět | Znovu |
| Prostřední | Barva 1 | Barva 5 | Barva 6 | Barva 9 | Složka Paleta |
| Dolní | Tloušťka 1 | Tloušťka 2 | Tloušťka 3 | Celá obrazovka | Složka Další |

- **Paleta** obsahuje všech devět barev, tři tloušťky, Zpět a laserové ukazovátko.
- **Další** obsahuje tvary, text, pomocné nástroje, přidání stránky, oddálení, zobrazení na 100 %, přiblížení, kopírování, vložení, novou kartu, otevření, uložení, uložení jako a import. Přidání stránky funguje v dokumentu s pevnou velikostí stránek.
- Šipka vlevo nahoře tě z obou složek vrátí domů. Profil můžeš přepínat ručně nebo ho v aplikaci Stream Deck přiřadit k Rnote.

## Když se na tlačítku ukáže varování

| Co se děje | Co vyzkoušet |
| --- | --- |
| Nefunguje žádný příkaz | Přepni se do dokumentu v Rnote, zavři dialogy a uvolni stylus, tlačítka myši i pomocné klávesy. Obě aplikace spouštěj bez práv správce. Podrobnosti najdeš po výběru tlačítka v editoru Stream Decku. |
| Nástroj se nepřepne | Použij výchozí zkratky Rnote. Na české klávesnici s diakritikou v horní řadě zapni Num Lock. |
| Nefunguje barva nebo tloušťka | Vypni režim soustředění a odkryj oba panely. Během volby chvilku nehýbej myší. Po změně měřítka, motivu nebo strany panelu spusť průvodce znovu. |
| Průvodce nerozpozná paletu | Nech aspoň tři barvy neprůhledné, čtyři políčka jasně odlišná od pozadí panelu a aspoň dvě tečky tloušťky viditelné. Zkus výchozí motiv Rnote a měřítko 100 %. |
| Tlačítko má jinou barvu, než čekáš | Zkontroluj číslo políčka a průhlednost v Rnote. Po uložení změny počkej několik sekund. Barvy v obrázku nahoře jsou ukázkové. |

Ovládání bylo vyzkoušeno na **Windows 11 x64**, se Stream Deckem **8.0** a Rnote **0.14.2** při měřítku 100 %. Verze pro Windows 10 zatím neprošla samostatnou zkouškou na fyzickém zařízení. Jiné verze Rnote, motivy a měřítka mohou změnit vzhled nebo umístění ovládacích prvků. První zkoušku proto udělej v prázdném dokumentu.

## Jak plugin funguje a co si ukládá

Většina akcí používá [klávesové zkratky Rnote](https://github.com/flxzt/rnote/blob/v0.14.2/crates/rnote-ui/src/appwindow/actions.rs). Pro nastavení pera si pomocný program ve Windows přečte [uložené předvolby Rnote](https://github.com/flxzt/rnote/blob/v0.14.2/crates/rnote-ui/data/app.gschema.xml.in) z uživatelského registru GSettings, zkontroluje obrazové body na panelech a na okamžik přesune ukazatel, aby klikl na příslušnou volbu. Pokud mezitím myší nepohneš, ukazatel se vrátí. Když se panel nepodaří rozpoznat, plugin kliknutí vynechá. Pero už v tu chvíli může být vybrané.

Do nastavení Rnote v registru plugin nezapisuje. Snímek okna z průvodce zůstane jen v paměti. Do souboru `%LOCALAPPDATA%\RnoteStreamDeck\layout-v1.json` se uloží pouze rozměry a polohy ovládacích prvků. Smazáním souboru kalibraci zrušíš. Plugin komunikuje s aplikací Stream Deck na stejném počítači, nesbírá telemetrii a nikam neodesílá obrázky ani dokumenty.

## Sestavení ze zdrojového kódu

Ve Windows x64 s Node.js 24 a npm spusť v kořenovém adresáři projektu následující příkazy. Sestavení využívá 64bitový kompilátor .NET Frameworku a `tar.exe` ze systému Windows. [Elgato CLI](https://docs.elgato.com/streamdeck/sdk/introduction/distribution/) se nainstaluje se závislostmi projektu.

```powershell
npm ci --ignore-scripts
npm run check
```

Po kontrole typů, sestavení, testech a validaci najdeš instalátor, profil a kontrolní součty v adresáři `dist/`. Testy používají místní simulaci Stream Decku a vygenerované obrázky panelů. Do dokumentů nezasahují. Obrázky pro návody znovu vytvoříš příkazem `npm run docs`.

Při [hlášení chyby](https://github.com/matesss123/rnote-stream-deck/issues) uveď verze aplikací, měřítko Windows, rozložení klávesnice, motiv a text varování z nastavení tlačítka. Vynech soukromý obsah dokumentů.

[Licence MIT](../LICENSE) © 2026 matesss123. Nezávislý komunitní projekt. Rnote a Elgato Stream Deck patří příslušným vlastníkům.
