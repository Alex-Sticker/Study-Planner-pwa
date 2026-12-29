# Guide étudiant (Français)

**Study Planner S4** est votre planificateur universitaire autonome directement dans le navigateur. Aucun compte, numéro de téléphone, Telegram ou abonnement requis.

## 1. Premier lancement et installation
1. Ouvrez le lien de l'application et suivez l'assistant de configuration en 7 étapes (chaque étape facultative peut être ignorée).
2. **Installer sur l'écran d'accueil :**
   - **iPhone / iPad (Safari) :** appuyez sur **Partager** → **Sur l'écran d'accueil**.
   - **Android (Chrome) :** menu `⋮` → **Installer l'application**.
   - **Ordinateur (Chrome / Edge) :** icône d'installation dans la barre d'adresse.
3. Une fois chargé, tout fonctionne **hors ligne**.

## 2. Fonctionnalités principales
- **Aujourd'hui / Semaine / Mois :** cours (CM/TD/TP), calcul automatique de l'heure de départ, planification automatique, glisser-déposer, mode vacances.
- **Progression :** notes sur `/20`, moyennes pondérée, arithmétique et annuelle, courbe d'évolution.
- **Tâches et matériaux :** suivi de progression (`3 sur 4`, `75 %`), coffre local de PDF par matière.
- **Examens & IA :** calcul des priorités, détection des collisions d'examens.
- **Réglages :** langues (`FR` / `UK` / `RU` / `EN`), 4 thèmes (`University`, `Alliance`, `Empire`, `Dark Medieval`), interrupteur **« Mascottes animées »** (**désactivé par défaut** pour une interface sobre), export calendrier `.ics` avec rappels `VALARM`.

## 3. Partage d'emploi du temps et sauvegardes
- **Exporter l'emploi du temps** génère un fichier JSON propre contenant uniquement les cours et examens (sans vos tâches, notes ni clés API) pour votre groupe.
- **Importer (JSON / ICS / CSV / PDF)** affiche un aperçu des différences (diff) et préserve vos notes et tâches personnelles.
- **Sauvegardes JSON :** exportez régulièrement une sauvegarde (optionnellement chiffrée par mot de passe AES-256-GCM). Effacer les données du navigateur ou supprimer la PWA supprime les données locales sans sauvegarde.

## 4. Assistant IA optionnel (BYOK)
L'IA est désactivée par défaut. Si vous le souhaitez, connectez votre propre clé API personnelle (mode **Session uniquement** en mémoire par défaut, ou stockage local chiffré par mot de passe). Un consentement explicite est demandé avant le premier envoi externe.
