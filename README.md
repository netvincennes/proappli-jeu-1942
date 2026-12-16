# 1942 · Ailes du Pacifique

**Un shoot'em up vertical libre, jouable hors ligne dans une simple page HTML.**
Hommage original au grand classique de l'arcade : quatre missions au-dessus du Pacifique, des vagues d'avions, des boss à trois phases, la boucle d'esquive et la bombe qui efface les tirs. Au clavier sur ordinateur, au doigt sur smartphone.

Tout est original et généré par le code : **aucune image, aucun son et aucun fichier de jeu d'origine**. Pas de dépendance, pas de build, pas de compte : ouvrez `index.html` et décollez.

| Écran-titre | En vol |
|---|---|
| ![Écran-titre](captures/titre.jpg) | ![Mission de nuit](captures/mission-nuit.jpg) |

| Boss | Boss final |
|---|---|
| ![Le Faucon Rouge](captures/boss-faucon.jpg) | ![Le Shogun des Nuages](captures/boss-shogun.jpg) |

| Mobile | Commandes |
|---|---|
| ![Aperçu mobile](captures/mobile-jeu.jpg) | ![Commandes et astuces](captures/commandes.jpg) |

## Lancer le jeu

Aucune installation n'est nécessaire.

- **Le plus simple** : ouvrir `index.html` dans un navigateur récent (Chrome, Chromium, Firefox, Edge, Safari).
- **Ou via un petit serveur local** :

  ```bash
  python3 -m http.server 8080
  # puis http://localhost:8080/
  ```

Le dossier complet (`index.html`, `js/`, `captures/`) peut être déposé tel quel sur n'importe quel hébergement statique (GitHub Pages, Netlify, votre serveur…).

## Ce que contient le jeu

- **4 missions** aux décors et ambiances distincts, chacune avec son propre boss :
  1. **Mer de Corail** — aube tropicale, îles et atolls ; boss : la *Forteresse Aérienne*.
  2. **Îles Salomon** — crépuscule pourpre et or ; boss : *Le Faucon Rouge*.
  3. **Mer des Philippines** — tempête, pluie et éclairs ; boss : le *Croiseur des Nuages*.
  4. **Forteresse de Rabaul** — nuit claire au clair de lune ; boss : *Le Shogun des Nuages*.
- **4 boss uniques**, dessinés procéduralement, avec **3 phases** chacun (barre de vie, changements de motifs, mort spectaculaire en chaîne d'explosions).
- **Vagues variées** : lignes et V d'appareils, serpentins, piqués depuis les côtés, as et bombardiers qui tiennent leur position, avions porteurs de bonus reconnaissables à leur halo doré.
- **Système d'armement à 5 niveaux** : tir double, tirs angulaires, tirs multiples, puis ailiers qui combattent à vos côtés (2 maximum).
- **Boucle** (comme dans le classique) : 1,6 s d'invincibilité pour traverser une salve, avec roulis spectaculaire.
- **Bombe** : onde de choc qui détruit tous les tirs ennemis, blesse tous les ennemis et inflige de gros dégâts au boss.
- **3 difficultés** : Cadet, Pilote, As, avec vies, bombes, boucles, vitesse des balles et multiplicateur de score ajustés.
- **Vies supplémentaires** à 30 000 points, puis tous les 50 000 points.
- **Écran de fin de mission** avec bonus (bombes et boucles restantes, mission sans perte), **écran de victoire** et **game over**.
- **Meilleur score, difficulté et préférence de son** conservés dans le navigateur (`localStorage`).
- **Audio 100 % synthétisé** en Web Audio : tirs, explosions, alarmes, bonus, et une musique chiptune originale par mission (plus un thème de menu).
- **Interface pensée pour les deux usages** : plein écran portrait sur smartphone, cadre 2:3 centré sur ordinateur ; boutons tactiles opaques et lisibles, zone sensible du joueur minuscule (4,5 px logiques) pour des esquives précises.
- **Pause automatique** si la fenêtre perd le focus ou si l'onglet passe en arrière-plan.

## Commandes

### Clavier (ordinateur)

| Action | Touches |
|---|---|
| Piloter | Flèches directionnelles, **ZQSD** ou **WASD** |
| Tirer (maintenir) | **Espace** ou **J** |
| Boucle (esquive invincible) | **X** ou **K** |
| Bombe | **B** |
| Déplacement lent de précision | **Maj** (Shift) |
| Pause / reprendre | **P** ou **Échap** |
| Couper / remettre le son | **M** |
| Menu | **Entrée** ou **Espace** pour valider · **H** pour les commandes · **Échap** pour revenir |

### Tactile (smartphone / tablette)

- **Décoller** : toucher l'écran-titre (ou le bouton **DÉCOLLER**).
- **Piloter** : glisser le pouce n'importe où dans la zone de jeu ; un **joystick flottant** se forme sous le doigt. Le tir est **automatique**.
- **BOMBE** et **BOUCLE** : boutons en bas à droite, avec leur compteur.
- **Pause** : bouton en haut à droite.
- En mode paysage sur téléphone, un message invite à repasser en portrait pour profiter de tout le champ de bataille.

## Les bonus

Les avions entourés d'un **halo doré clignotant** larguent un bonus en étant abattus. Des bonus aléatoires tombent aussi régulièrement après un certain nombre d'appareils détruits.

| Jeton | Effet |
|---|---|
| **P** | Puissance de feu +1 (maximum 5). Au-delà : +1 500 points. |
| **A** | Ailier supplémentaire (2 maximum) qui tire en même temps que vous. Au-delà : +1 000 points. |
| **B** | Bombe +1 (maximum 5). Au-delà : +1 000 points. |
| **L** | Boucle +1 (maximum 5). Au-delà : +1 000 points. |
| **M** | Médaille : +500 points. |
| **1UP** | Vie supplémentaire (maximum 9). |

En cas de destruction : vous perdez un niveau de puissance, un ailier, et vos boucles sont ramenées à au moins 2. Les bombes sont conservées. Vous réapparaissez avec 3 secondes d'invincibilité et tous les tirs ennemis sont neutralisés.

## Difficultés

| Mode | Vies | Bombes | Boucles | Balles ennemies | PV des boss | Score |
|---|---:|---:|---:|---:|---:|---:|
| **Cadet** | 4 | 3 | 4 | ×0,84 | ×0,78 | ×0,75 |
| **Pilote** | 3 | 2 | 3 | ×1 | ×1 | ×1 |
| **As** | 2 | 2 | 2 | ×1,13 | ×1,28 | ×1,35 |

Le mode Cadet distribue aussi des bonus plus souvent ; le mode As réduit les délais de tir ennemis.

## Structure du projet

```text
.
├── index.html          page unique : canvas, styles, chargement des scripts
├── js/
│   ├── audio.js        synthèse Web Audio : effets, thèmes musicaux, mute
│   ├── sprites.js      pixel art procédural des avions (joueur et ennemis)
│   ├── background.js   océans, îles, atolls, nuages, pluie, éclairs, lune
│   ├── stages.js       difficultés, types d'ennemis, 4 missions, vagues, boss
│   ├── bossart.js      dessin des quatre boss
│   └── game.js         moteur, entrées clavier/tactile, logique, HUD, menus
├── captures/           captures d'écran du README (JPEG)
├── tests/
│   └── smoke.cjs       test de fumée automatisé (Playwright)
├── LICENSE             licence MIT
└── README.md
```

### Notes techniques

- Rendu **Canvas 2D** sur une largeur logique de 480 px ; la hauteur logique est fixe (720) sur ordinateur et s'adapte au ratio de l'écran en portrait sur mobile (720 à 1 100 px).
- Résolution du canvas limitée à environ 900 000 pixels pour rester fluide sur les téléphones modestes ; les sprites restent nets grâce à `imageSmoothingEnabled = false`.
- Les scripts sont de simples fichiers classiques (pas de modules ES, pas de bundler), ce qui permet d'ouvrir le jeu directement en `file://`.
- Les décorations de fond (îles, vagues, nuages) sont pré-rendues une fois par thème puis défilées en parallaxe ; les sprites d'avions sont peints sur une grille native puis agrandis ×2 sans lissage.
- Aucun appel réseau n'est effectué par le jeu.

## Tests

Un test de fumée Playwright vérifie le chargement, le clavier (ZQSD, tir, boucle, bombe, pause), le ramassage des bonus, les 4 missions et leurs boss jusqu'à la victoire, le game over réel, ainsi que le tactile sur un viewport mobile 390×844.

```bash
# Une seule fois, si besoin
npm install --no-save playwright
npx playwright install chromium

# Lancer les tests
node tests/smoke.cjs

# Ou avec un Chromium déjà installé
CHROME_PATH=/usr/bin/chromium node tests/smoke.cjs
```

Le test crée `captures/test-victory.png` et `captures/test-mobile-pause.png` (ignorés par Git). Version testée : Chromium 158 sous Linux.

### API de développement

`window.PAC.dev` expose quelques raccourcis utilisés par les tests et pratiques pour mettre au point une mission : `snapshot()`, `setGod(true)`, `skipIntro()`, `jumpBoss()`, `skipBossEnter()`, `skipBoss()`, `jumpClearTime()`, `damageBoss(n)`, `simulate(secondes, suivreLeBoss)`, `spawnPowerup(type)`, `killPlayer()`, etc. Ces fonctions ne servent jamais au joueur en temps normal.

## Licence, origine et mentions

- **Code, graphismes, sons et musiques : licence [MIT](LICENSE)** — vous pouvez utiliser, modifier, partager et revendre ce projet en conservant la mention de droit d'auteur.
- Ce jeu est un **hommage non officiel** au shoot'em up vertical *1942* de Capcom. Il n'est **affilié ni approuvé** par Capcom. Aucun code, sprite, son, niveau ni élément graphique du jeu d'origine n'est utilisé ou reproduit : les avions, boss, décors, motifs de tir, textes et musiques ont été créés spécifiquement pour ce projet.
- Le nom *1942* et les marques associées appartiennent à leurs propriétaires respectifs. Si vous souhaitez distribuer une version commerciale, renommez le jeu et vérifiez les droits applicables dans votre juridiction.

## Pistes d'évolution

- Coopération à deux joueurs sur le même écran.
- Support des manettes (API Gamepad).
- Tableau des scores en ligne et mode « un crédit » chronométré.
- Niveaux bonus, armes secondaires ramassables et options de langue (les textes sont centralisés dans `game.js`).

Bon vol, et que le Pacifique soit libéré !
