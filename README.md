# Mistral Pixel Arcade

Mobilna, statyczna strona z sześcioma grami przeglądarkowymi: Pixel Snake, Pixel Break, Pixel Memory, 2048, Pixel Dynasty i Pixel Flap. Nie wymaga instalacji zależności ani etapu budowania.

## Uruchomienie lokalne

Z katalogu projektu uruchom dowolny statyczny serwer HTTP, na przykład:

```bash
python3 -m http.server 8080
```

Następnie otwórz `http://localhost:8080`. Moduły ES wymagają serwowania przez HTTP; otwarcie pliku `index.html` bezpośrednio z dysku nie jest zalecane.

## Testy

```bash
node --test tests/*.test.js
```

## Pixel Dynasty

Kampania trwa 12 rund. Co czwarta runda przynosi kryzys, a kolejne decyzje przy równowadze zasobów zwiększają serię punktową. Raz na grę można użyć rally, przywracając najsłabszy zasób kosztem punktów.

## Struktura

- `index.html` — menu, ekran gry i wspólny HUD.
- `styles.css` — responsywny pixel UI z optymalizacją pod telefon.
- `js/app.js` — routowanie `#game/<id>`, uruchamianie i czyszczenie sesji.
- `js/core/registry.js` — rejestr definicji gier.
- `js/core/utils.js` — wspólne helpery DOM, rekordów i obsługi zdarzeń.
- `js/games/` — niezależne moduły poszczególnych gier.

## Dodanie nowej gry

Utwórz moduł w `js/games/` eksportujący definicję:

```js
export default {
  id: 'nowa-gra',
  title: 'NOWA GRA',
  kicker: 'ARCADE · 07',
  icon: '★',
  accent: '#ff7a00',
  players: 1,
  description: 'Krótki opis trybu.',
  mount(root, { setHud }) {
    return () => {};
  },
};
```

Następnie zaimportuj i zarejestruj ją w `js/app.js`. `mount` otrzymuje kontener DOM oraz callback HUD, a zwracana funkcja czyści timery, animacje i listenery po wyjściu z gry.

## Multiplayer

Definicja ma pole `players`, które jest widoczne na karcie gry. Obecne tytuły są lokalne i jedną osobą (`players: 1`). Nowy tryb wieloosobowy może użyć tego samego kontraktu `mount`, otrzymując dodatkowy transport sieciowy w kontekście i synchronizując stan przez identyfikator pokoju. Interfejs nie udaje działającego multiplayer — prawdziwa sieć wymaga osobnego backendu i autoryzacji pokoi.
