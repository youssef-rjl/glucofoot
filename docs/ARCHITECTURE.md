# GlucoFoot : documentation d'architecture

> HackNHeal 2026, Track 02 (maladies systémiques et diabète), axes A et C.
> Prototype. Toutes les données sont **synthétiques**. Les modèles **ne sont pas validés cliniquement**.

**Sommaire**
1. [Vue d'ensemble](#1-vue-densemble)
2. [Architecture](#2-architecture)
3. [Pile technique](#3-pile-technique)
4. [Organisation du code](#4-organisation-du-code)
5. [Modèle de données](#5-modèle-de-données)
6. [Flux](#6-flux)
7. [Composants d'intelligence artificielle](#7-composants-dintelligence-artificielle)
8. [Données, accès et confidentialité](#8-données-accès-et-confidentialité)
9. [Qualité et tests](#9-qualité-et-tests)
10. [Déploiement](#10-déploiement)
11. [Coûts et passage à l'échelle](#11-coûts-et-passage-à-léchelle)
12. [Limites de l'architecture actuelle](#12-limites-de-larchitecture-actuelle)

---

## 1. Vue d'ensemble

GlucoFoot est une application web installable (PWA), pensée d'abord pour le mobile et destinée aux adultes atteints de diabète de type 2 en Tunisie. Elle a deux interfaces, choisies à l'ouverture :

| Interface | Fonctions |
|---|---|
| **Patient** | Saisie des repas (plats tunisiens) et des glycémies ; **Meal AI** (« Est-ce que je peux manger ce repas ? ») ; **contrôle des pieds quotidien** guidé (photo + questionnaire) ; synthèse imprimable ; messagerie avec le médecin |
| **Médecin** | Boîte de réception des **alertes de l'agent de risque** et des cas envoyés par le patient ; consultation du cas (photos, carte de chaleur, signaux, synthèse) ; « vu » et réponse au patient |

**Principe d'architecture :** tout s'exécute dans le navigateur du téléphone. Il n'y a ni serveur, ni compte, ni clé d'API, et l'application fonctionne hors ligne une fois chargée. La logique médicale et l'IA sont des **fonctions TypeScript pures**, séparées de l'interface et couvertes par des tests automatisés.

---

## 2. Architecture

### 2.1 Vue en couches

```mermaid
flowchart TB
  subgraph UI["Couche présentation (React)"]
    RC["RoleChooser<br/>Patient / Médecin"]
    subgraph PAT["Interface patient"]
      AI["MealAI"]
      LOG["Today (journal)"]
      FT["Foot (contrôle des pieds)"]
      SUM["Summary (synthèse PDF)"]
      PD["PatientDoctor (messagerie)"]
      SET["About (réglages)"]
      RB["RiskBanner"]
    end
    DOC["DoctorApp<br/>boîte de réception, cas, réponse"]
  end

  subgraph CORE["Cœur métier (TypeScript pur, testé)"]
    MM["mealModel<br/>Meal AI (RAG + modèle personnalisé)"]
    RA["riskAgent<br/>détection du risque"]
    RU["rules<br/>règles numérotées"]
    FC["footCheck<br/>évaluation du contrôle"]
    IQ["imageQuality<br/>netteté, luminosité"]
    CP["compare<br/>comparaison jour à jour"]
    SM["summary<br/>synthèse médecin"]
    SH["sharing<br/>canal patient ↔ médecin"]
    SRC["sources<br/>ADA 2026, IWGDF 2023"]
  end

  subgraph DATA["Données (navigateur)"]
    ST[("localStorage<br/>glucofoot.v1<br/>état patient")]
    CH[("localStorage<br/>glucofoot.channel.v1<br/>canal partagé")]
    FD["foods.ts<br/>catalogue alimentaire"]
    SD["seed.ts / demo.ts<br/>patient synthétique"]
  end

  RC --> PAT & DOC
  AI --> MM
  LOG --> RU & MM
  FT --> IQ & CP & FC
  SUM --> SM
  PAT --> RA
  RA --> SH
  PD & DOC --> SH
  RU & FC --> SRC
  MM --> FD
  PAT <--> ST
  SH <--> CH
  DOC <--> CH
```

### 2.2 Rôle de chaque couche

| Couche | Responsabilité | Règle de conception |
|---|---|---|
| **Présentation** (`src/components/`, `src/App.tsx`) | Affichage, saisie, navigation, caméra | Aucune logique médicale : elle appelle le cœur et affiche son résultat |
| **Cœur métier** (`src/logic/`) | Règles, IA, agent, qualité d'image, synthèse, partage | Fonctions pures (mêmes entrées, même sortie), sans accès au DOM sauf `imageTools.ts`, donc testables sous Node |
| **Données** (`src/store.ts`, `src/data/`) | Persistance locale, synchronisation entre onglets, données de référence et de démonstration | Deux clés `localStorage` séparées : l'**état du patient**, et le **canal** qui contient seulement ce qui est envoyé au médecin |

### 2.3 Connexion patient ↔ médecin

Dans ce prototype, le patient et le médecin partagent le **même navigateur** (deux onglets ou deux vues). Le canal (`glucofoot.channel.v1`) est lu et écrit par les deux interfaces. L'événement `storage` du navigateur répercute chaque écriture **en direct** dans l'autre onglet.

En production, ce canal serait remplacé par une plateforme de télé-expertise autorisée (décret 2022-318), avec authentification, chiffrement, journal d'audit et accusés de réception. L'interface du cœur (`sharing.ts`) resterait la même ; seul le transport changerait.

---

## 3. Pile technique

| Élément | Choix | Raison |
|---|---|---|
| Langage | **TypeScript** (strict) | Typage du modèle de données médical, erreurs détectées à la compilation |
| Interface | **React 19** | Composants, état local, rendu rapide sur mobile |
| Outil de build | **Vite 8** | Démarrage instantané, build statique |
| Tests | **Vitest** | Tests rapides sous Node, même syntaxe que Jest |
| PWA | `manifest.webmanifest` + `sw.js` (service worker) | Installation sur l'écran d'accueil, fonctionnement hors ligne |
| Vision | Canvas 2D (navigateur) + algorithmes classiques | Variance du laplacien, grille de couleurs : explicable et sans modèle lourd |
| IA repas | Modèle maison en TypeScript | Récupération (RAG) sur l'historique + modèle alimentaire personnalisé, sans API |
| Stockage | `localStorage` | Données sur l'appareil seulement |
| Intégration continue | **GitHub Actions** | Tests + build + déploiement à chaque push |
| Hébergement | **GitHub Pages** | Gratuit, HTTPS (nécessaire pour la caméra) |

---

## 4. Organisation du code

```
glucofoot/
├── index.html                  Point d'entrée HTML (manifest, icône)
├── package.json                Scripts : dev, demo, build, test
├── vite.config.ts              Configuration Vite + Vitest
├── tsconfig.json               TypeScript strict
├── public/
│   ├── manifest.webmanifest    Manifest PWA (nom, couleurs, icône)
│   ├── sw.js                   Service worker : réseau d'abord, cache en secours
│   └── icon.svg                Icône de l'application
├── src/
│   ├── main.tsx                Démarrage React + enregistrement du service worker
│   ├── App.tsx                 Choix du rôle, interface patient (onglets), lancement de l'agent de risque
│   ├── types.ts                Modèle de données (repas, glycémies, contrôles des pieds, réglages)
│   ├── store.ts                Persistance localStorage + canal patient ↔ médecin synchronisé
│   ├── styles.css              Styles mobiles + mise en page impression (PDF)
│   ├── logic/                  ── CŒUR MÉTIER (pur, testé) ──
│   │   ├── mealModel.ts        Meal AI : mémoire, récupération, prédiction, verdict, alternatives
│   │   ├── riskAgent.ts        Agent de risque : signaux, niveaux, alertes à envoyer
│   │   ├── rules.ts            Règles numérotées glycémie / repas (G-*, M-*, P-*, D-*, F-*)
│   │   ├── sources.ts          Références : ADA 2026, IWGDF 2023, heuristiques de l'outil
│   │   ├── footCheck.ts        Évaluation d'un contrôle des pieds (priorité des résultats)
│   │   ├── imageQuality.ts     Contrôle qualité photo : luminosité, surexposition, flou
│   │   ├── compare.ts          Comparaison jour à jour sur une grille 16×16 → carte de chaleur
│   │   ├── imageTools.ts       Navigateur : traitement photo, contour du pied, images de démo
│   │   ├── summary.ts          Synthèse médecin : tableaux, motifs, questions, traçabilité
│   │   └── sharing.ts          Canal : alertes, envois, consentement, « vu », réponses
│   ├── data/
│   │   ├── foods.ts            29 aliments tunisiens (base glucidique, fibres, groupes)
│   │   ├── seed.ts             Patient synthétique : 3 jours de repas et de glycémies
│   │   └── demo.ts             Démo complète : seed + 2 contrôles des pieds générés
│   └── components/             ── PRÉSENTATION ──
│       ├── RoleChooser.tsx     Écran d'accueil « Je suis patient / médecin »
│       ├── MealAI.tsx          « Est-ce que je peux manger ça ? », suggestions, à privilégier / limiter
│       ├── Today.tsx           Journal du jour, formulaires repas / glycémie, motifs
│       ├── Foot.tsx            Contrôle guidé : caméra + contour, qualité, carte de chaleur
│       ├── RiskBanner.tsx      Bandeau du niveau de risque + « médecin alerté »
│       ├── Summary.tsx         Synthèse imprimable / PDF
│       ├── PatientDoctor.tsx   Côté patient : envois, statut « vu », réponses
│       ├── SendToDoctor.tsx    Bouton d'envoi d'un cas par le patient
│       ├── DoctorApp.tsx       Interface médecin : boîte de réception, cas, réponse
│       ├── About.tsx           Réglages : objectifs glycémiques, alerte auto, données
│       └── common.tsx          Badges de règle (ID + source), listes de constats
├── tests/                      79 tests (Vitest) — voir §9
├── docs/
│   ├── ARCHITECTURE.md         Ce document
│   ├── EVIDENCE.md             Tableau de preuves (31 lignes) + limites
│   ├── DEMO_SCRIPT.md          Script de la démo
│   └── ANNEXE_B_DRAFT.md       Brouillon de la fiche projet
└── .github/workflows/
    └── deploy.yml              CI/CD : tests → build → GitHub Pages
```

**Dépendances entre modules** (une flèche signifie « importe ») :

```mermaid
flowchart LR
  types[types.ts]
  foods[data/foods.ts] --> types
  rules[logic/rules.ts] --> foods
  mealModel[logic/mealModel.ts] --> rules & foods
  footCheck[logic/footCheck.ts] --> imageQuality[logic/imageQuality.ts]
  imageTools[logic/imageTools.ts] --> imageQuality & compare[logic/compare.ts] & footCheck
  riskAgent[logic/riskAgent.ts] --> rules & footCheck
  summary[logic/summary.ts] --> rules & footCheck
  sharing[logic/sharing.ts] --> riskAgent
  store[store.ts] --> sharing
  App[App.tsx] --> store & riskAgent & sharing
```

Le cœur (`logic/`) n'importe **jamais** de composant React. La dépendance va toujours de l'interface vers le cœur.

---

## 5. Modèle de données

Défini dans [`src/types.ts`](../src/types.ts) et [`src/logic/sharing.ts`](../src/logic/sharing.ts). Unité de la glycémie : **mg/dL**. Les dates sont en heure locale, au format ISO (`AAAA-MM-JJTHH:mm`).

```mermaid
erDiagram
  AppState ||--o{ GlucoseReading : contient
  AppState ||--o{ Meal : contient
  AppState ||--o{ FootCheck : contient
  AppState ||--|| Settings : a
  Meal ||--o{ MealItem : compose
  GlucoseReading }o--o| Meal : "lié à (2 h après)"
  FootCheck ||--o{ FootPhoto : "gauche / droite"
  FootPhoto ||--|| QualityResult : a
  FootPhoto ||--|| ColorGrid : a
  FootCheck ||--o{ ComparisonResult : "vs contrôle précédent"
  Channel ||--o{ SharedItem : contient
  SharedItem ||--o| FootCheck : "photos jointes"
  SharedItem ||--o{ Reply : "réponses du médecin"
  SharedItem ||--o| RiskSignal : "alerte de l'agent"
```

| Entité | Champs principaux |
|---|---|
| `GlucoseReading` | `value`, `time?`, `context?` (à jeun / avant repas / 2 h après / autre), `tags` (activité, stress…), `mealId?` |
| `Meal` | `label` (petit-déjeuner…), `time?`, `items[]` = `{foodId, portion: small/medium/large}` |
| `FootCheck` | `date` (un par jour), `photos{left,right}`, `comparisons{left,right}`, `symptoms` (rougeur/chaleur, gonflement, plaie, douleur/engourdissement : oui / non / pas sûr), `note?` |
| `FootPhoto` | `dataUrl` (JPEG réduit), `quality` (ok, luminosité, netteté, raisons), `grid` (couleurs 16×16), `synthetic` |
| `Settings` | objectifs glycémiques (80–130 / <180 par défaut), `targetSource` (ADA ou médecin), `autoAlert`, pseudonyme |
| `SharedItem` | `type` (alert / foot_check / summary), `alert{level, signals}`, `footCheck?`, `snapshot?`, `status` (sent / reviewed), `replies[]` |

**Choix importants**
- Un champ manquant (`time`, `context`) est **autorisé**. La donnée est conservée, mais exclue des calculs (règle G-DATA-01). Rien n'est deviné.
- Les photos sont stockées réduites (360 px), avec leur grille de couleurs, pour que la comparaison ne recalcule pas l'ancienne image.
- Un envoi au médecin contient une **copie figée** (snapshot) des données au moment de l'envoi.

---

## 6. Flux

### 6.1 Ouverture de l'application

```mermaid
flowchart LR
  O["Ouverture<br/>URL racine"] --> D{"?demo=1 ?"}
  D -- oui --> L["Charge le patient synthétique<br/>+ vide le canal"] --> C
  D -- non --> C["RoleChooser"]
  C -- "Je suis patient" --> P["Interface patient<br/>(?role=patient)"]
  C -- "Je suis médecin" --> M["Interface médecin<br/>(?role=doctor)"]
  P & M -- "Changer de rôle" --> C
```

### 6.2 Meal AI : « Est-ce que je peux manger ce repas ? »

```mermaid
sequenceDiagram
  actor Pt as Patient
  participant UI as MealAI.tsx
  participant MM as mealModel.ts
  participant ST as Historique (localStorage)
  Pt->>UI: choisit les aliments + portions
  UI->>ST: repas + glycémies passés
  UI->>MM: buildContext(repas, glycémies)
  Note over MM: mémoire = repas liés à une glycémie 2 h<br/>niveau habituel = médiane à jeun / avant repas<br/>sensibilité personnelle apprise
  UI->>MM: predict(repas)
  MM->>MM: récupère les 3 repas les plus similaires (cosinus)
  MM->>MM: mélange mesures récupérées + modèle alimentaire
  MM-->>UI: glycémie 2 h prédite, verdict, confiance, voisins
  UI->>MM: improve(repas)
  MM-->>UI: alternatives classées (remplacer, réduire, ajouter, retirer)
  UI-->>Pt: ✅ / 🟡 / ❌ + « Pourquoi ? » + bouton Appliquer
```

### 6.3 Contrôle des pieds quotidien

```mermaid
flowchart TB
  A["Photo pied gauche / droit<br/>(caméra + contour, ou import)"] --> B["imageTools.processImage<br/>réduction 256 px (analyse) + 360 px (stockage)"]
  B --> Q{"imageQuality.assessQuality<br/>luminosité · surexposition · flou"}
  Q -- échec --> R["« Photo non utilisable : raison »<br/>→ reprendre (F-QC-01)"]
  Q -- ok --> P{"Contrôle précédent<br/>utilisable ?"}
  P -- non --> BL["Référence enregistrée (F-CMP-02)"]
  P -- oui --> CMP["compare.compareGrids<br/>grille 16×16 : luminance normalisée + indice de rougeur"]
  CMP --> H["Carte de chaleur affichée<br/>changement : F-CMP-01 / aucun : F-CMP-03"]
  S["Questionnaire : 4 symptômes<br/>oui / non / pas sûr"] --> E
  BL & H & R --> E["footCheck.evaluateFootCheck<br/>priorité : voir le médecin > incertain > référence > aucun changement"]
  E --> SAVE["Enregistrement (1 contrôle par jour)"]
  SAVE --> AG["Agent de risque (6.4)"]
```

### 6.4 Agent de risque → alerte au médecin

```mermaid
sequenceDiagram
  participant Pt as Interface patient
  participant RA as riskAgent.ts
  participant SH as sharing.ts
  participant CH as Canal (localStorage)
  participant Dr as Interface médecin
  Pt->>Pt: nouvelle donnée (glycémie, repas, contrôle des pieds)
  Pt->>RA: assessRisk(état, aujourd'hui)
  RA-->>Pt: niveau (faible / modéré / élevé) + signaux
  Pt->>Pt: RiskBanner affiche le niveau
  Pt->>SH: signalsToSend(signaux, déjà envoyés)
  alt nouveau signal modéré ou élevé
    SH->>CH: pushAlert(alerte + photos du pied)
    CH-->>Dr: événement "storage" → mise à jour en direct
    Dr->>Dr: 🚨 alerte en tête (non lue, risque le plus élevé)
    Dr->>CH: markReviewed + reply("Venez demain à 9 h…")
    CH-->>Pt: statut « vu » + réponse affichée
  else rien de nouveau
    Note over SH: aucun envoi (déduplication par clé de signal)
  end
```

### 6.5 Envoi manuel et synthèse

- **Envoi par le patient** (`SendToDoctor.tsx`) : un contrôle des pieds ou une synthèse sur 7 jours, avec un message facultatif. Il exige un **consentement** la première fois, et le retrait du consentement efface les éléments partagés.
- **Synthèse imprimable** (`summary.ts` → `Summary.tsx` → `window.print()`) : questions pour la consultation, tableau des glycémies (les valeurs non interprétées sont surlignées), motifs, repas, historique des pieds avec images, liste des règles et sources utilisées.

---

## 7. Composants d'intelligence artificielle

### 7.1 Meal AI ([`mealModel.ts`](../src/logic/mealModel.ts))

C'est un modèle **hybride, personnalisé et explicable**, qui s'exécute sur le téléphone.

| Étape | Méthode |
|---|---|
| **Mémoire (base RAG)** | Chaque repas passé lié à une glycémie mesurée 2 h après (avec heure et contexte) devient une paire *(vecteur du repas, glycémie mesurée)* |
| **Représentation** | Vecteur creux : un poids par aliment (selon la portion) + des totaux par groupe (légumes, légumineuses, céréales raffinées…) |
| **Récupération** | Similarité cosinus ; les 3 meilleurs voisins au-dessus de 0,35 |
| **Modèle a priori** | Hausse glycémique approximative par aliment × portion (0,6 / 1 / 1,5), moins un amortissement par les fibres, × **sensibilité personnelle** (médiane de hausse observée / hausse attendue, bornée entre 0,5 et 2), + niveau habituel avant repas |
| **Mélange** | prédiction = w × (moyenne pondérée des voisins) + (1 − w) × a priori, avec w = Σsim / (Σsim + 1), plafonné à 0,75 |
| **Décision** | < objectif − 20 → ✅ manger ; < objectif → 🟡 portion réduite ; sinon → ❌ ne pas manger tel quel |
| **Alternatives** | Recherche contrefactuelle : remplacer (couscous blanc → couscous d'orge, soda → eau…), réduire une grande portion, ajouter une salade, retirer la boisson sucrée ; classées par baisse prédite |
| **Recommandations** | 8 repas tunisiens types classés par prédiction ; aliments « à privilégier » et « à limiter » selon les mesures propres au patient (seuls les aliments glucidiques peuvent être « à limiter ») |
| **Explicabilité** | Le panneau « Pourquoi ? » affiche les repas récupérés, leur glycémie mesurée, la similarité et la part de chaque composante |

Exemple (patient synthétique) : grand couscous blanc + soda → **213 mg/dL ❌** ; avec couscous d'orge → 194 ; puis eau à la place du soda → 170.

### 7.2 Agent de risque ([`riskAgent.ts`](../src/logic/riskAgent.ts))

Cycle : **observer → détecter → évaluer → agir**, exécuté après chaque modification des données.

| Signal | Niveau |
|---|---|
| Glycémie < 54 mg/dL ou > 300 mg/dL | Élevé |
| Glycémie < 70 mg/dL ou > 250 mg/dL | Modéré |
| Plaie (+ rougeur/gonflement ou changement sur la photo) | Élevé |
| Rougeur/gonflement + changement sur la photo | Élevé |
| Rougeur/gonflement seul, changement photo seul, douleur/engourdissement nouveau | Modéré |
| ≥ 3 jours à jeun au-dessus de l'objectif sur 7 jours | Modéré |
| ≥ 3 (ou ≥ 5) glycémies post-repas au-dessus de l'objectif sur 7 jours | Faible (modéré) |
| Contrôle incomplet / photo inutilisable ; 3 jours sans contrôle | Faible |

- Seuls les signaux **modérés et élevés** sont envoyés au médecin, **une seule fois par événement** (clé stable par signal).
- Les photos du contrôle concerné sont jointes à l'alerte.
- L'envoi automatique peut être désactivé dans les réglages.
- Une glycémie sans heure est ignorée.

### 7.3 Vision : qualité et changement ([`imageQuality.ts`](../src/logic/imageQuality.ts), [`compare.ts`](../src/logic/compare.ts))

| Contrôle | Calcul | Seuil (heuristique) |
|---|---|---|
| Trop sombre | Luminance moyenne | < 45 / 255 |
| Trop clair / surexposé | Luminance moyenne ou part de pixels saturés | > 225 ou > 30 % |
| Flou | Variance du laplacien (image ≤ 256 px) | < 40 |
| Changement | Grille 16×16 : écart de luminance normalisée + écart d'indice de rougeur (R − (V+B)/2) | cellule ≥ 28 ou moyenne ≥ 9 |

La **carte de chaleur** est le calcul lui-même (le score de chaque cellule) : aucune boîte noire. La normalisation de la luminosité supprime l'effet d'un éclairage global différent (testé).

### 7.4 Règles et traçabilité ([`rules.ts`](../src/logic/rules.ts), [`sources.ts`](../src/logic/sources.ts))

Chaque constat affiché porte un **identifiant de règle** (par ex. `G-LOW-01`, `M-FIBER-02`, `F-CMP-01`). Un clic affiche le titre de la règle et sa **source** (ADA Standards of Care 2026, IWGDF 2023, ou heuristique de l'outil). Un test vérifie que chaque règle a une source existante, et que chaque constat de la synthèse renvoie à une règle et à des données.

---

## 8. Données, accès et confidentialité

Cadre : loi tunisienne **2004-63** (protection des données personnelles) ; décret **2022-318** (télémédecine) pour une version connectée.

| Qui | Accès dans ce prototype | Version connectée (non construite) |
|---|---|---|
| Patient | Toutes ses données, sur son appareil | Idem + gestion du consentement |
| Médecin traitant | Alertes de l'agent + éléments envoyés par le patient (canal) | Accès authentifié via une plateforme de télé-expertise autorisée |
| Autres soignants | Aucun | Sur demande du médecin traitant, journalisé |
| Équipe GlucoFoot / hébergeur | Aucun (pas de serveur) | Stockage chiffré, sans accès aux données identifiantes |

- Données de démonstration **100 % synthétiques** ; aucune photo réelle n'est incluse (images de démo générées).
- Aucun appel réseau dans le code source (`fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon` : aucun résultat).
- Bouton « Supprimer toutes mes données » (état + canal).
- L'application ne modifie jamais un traitement ou une dose.

---

## 9. Qualité et tests

`npm test` lance **79 tests, tous réussis**, sous Node avec Vitest. Les images de test sont des tableaux de pixels synthétiques.

| Fichier | Tests | Ce qui est vérifié |
|---|---|---|
| `rules.test.ts` | 16 | Exclusion des données incomplètes, seuils, motifs (≥ 2 occurrences), traçabilité des sources |
| `mealModel.test.ts` | 9 | Mémoire RAG, sensibilité bornée, récupération du bon repas, verdicts, alternatives qui baissent la prédiction, pas d'aliment non glucidique « à limiter » |
| `riskAgent.test.ts` | 6 | Niveaux de risque, glycémie sans heure ignorée, envoi unique (déduplication), livraison au médecin |
| `footCheck.test.ts` | 8 | Photo floue ou manquante → incertain ; symptôme → voir le médecin ; référence ; priorités |
| `imageQuality.test.ts` | 5 | Image nette acceptée ; floue, sombre, surexposée, trop petite refusées |
| `compare.test.ts` | 3 | Pas d'alerte sur bruit ou éclairage global ; tache rouge détectée et localisée |
| `sharing.test.ts` | 6 | Consentement, retrait, statut « vu », réponses, copie limitée à la période |
| `summary.test.ts` | 6 | Chaque constat renvoie à une règle et à des données ; jours sans contrôle signalés |
| `safetyLanguage.test.ts` | 20 | Plus de 200 messages générés : aucun terme de diagnostic, de réassurance ou de dose |

Contrôles supplémentaires :
- Compilation TypeScript stricte (`tsc --noEmit`) dans `npm run build`.
- Tests de bout en bout dans Chrome (patient + médecin dans deux onglets), utilisés aussi pour enregistrer la vidéo de démonstration.

Le tableau de preuves complet (31 lignes, statut honnête de chaque fonction) est dans [EVIDENCE.md](EVIDENCE.md).

---

## 10. Déploiement

```mermaid
flowchart LR
  Dev["git push (main)"] --> GA["GitHub Actions<br/>deploy.yml"]
  GA --> CI["npm ci"] --> T["npm test<br/>(79 tests)"] --> B["npm run build<br/>(tsc + Vite → dist/)"]
  B --> UP["upload-pages-artifact"] --> DP["deploy-pages"] --> GP["GitHub Pages<br/>youssef-rjl.github.io/glucofoot"]
  T -- échec --> X["déploiement bloqué"]
```

- Si un test échoue, rien n'est déployé.
- Le build utilise des chemins relatifs (`base: './'`), donc l'application fonctionne sous `/glucofoot/`.
- **En local** (Node 20+) :

```bash
npm install
npm test          # 79 tests
npm run demo      # ouvre l'app avec le patient synthétique
npm run build     # PWA statique dans dist/
```

---

## 11. Coûts et passage à l'échelle

| Poste | Prototype | À l'échelle (hypothèses **non mesurées**) |
|---|---|---|
| Hébergement | 0 € (GitHub Pages) | CDN statique : < 20 €/mois pour 10 000 utilisateurs |
| Calcul (IA, vision, règles) | Sur le téléphone : 0 € | Identique : coût marginal ≈ 0 par utilisateur |
| API / modèle externe | Aucun | Aucun prévu |
| Messagerie patient ↔ médecin | Simulée (même appareil) | Serveur sécurisé + base chiffrée : à chiffrer |

Les coûts principaux à venir ne sont pas techniques :
- validation clinique des règles et des seuils ;
- mesure de la précision du Meal AI sur de vraies glycémies ;
- traduction en arabe, en darija et en français ;
- relecture du catalogue alimentaire par un diététicien ;
- intégration à un canal de télé-expertise autorisé.

---

## 12. Limites de l'architecture actuelle

- **Connexion patient ↔ médecin simulée** : même navigateur et même stockage ; pas de serveur, pas d'authentification, pas de garantie de réception.
- **Pas de modèle entraîné sur des photos de pieds** : les jeux de données publics exigent une licence. Le risque lié au pied repose sur le questionnaire et la comparaison de photos.
- **Meal AI sans précision mesurée** : les valeurs alimentaires a priori sont approximatives, et la mémoire est petite au début.
- **Seuils d'image heuristiques** : ils ont été réglés sur des images synthétiques.
- **Stockage local limité** (environ 5 Mo) : les photos sont réduites, mais un historique long nécessiterait un serveur ou IndexedDB.
- **Interface en anglais** ; les noms des plats sont en français / tunisien.
