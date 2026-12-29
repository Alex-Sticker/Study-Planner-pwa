/**
 * Deterministic zero-token mascot voice engine (8 personas).
 * Exact parity with reference/app/services/persona_voice.py for RU/UK/FR, plus EN support.
 */
import { dateOrdinal } from "./timeUtils.js";

export const VALID_PERSONAS = ["vader", "chewie", "eiffel_bot", "eiffel", "mando", "boba", "knight", "plague"];

export const PERSONA_LABELS = {
  vader: { ru: "Дарт Вейдер", uk: "Дарт Вейдер", fr: "Dark Vador", en: "Darth Vader" },
  chewie: { ru: "Чубакка", uk: "Чубакка", fr: "Chewbacca", en: "Chewbacca" },
  eiffel_bot: { ru: "Eiffel Bot (UGE)", uk: "Eiffel Bot (UGE)", fr: "Eiffel Bot (UGE)", en: "Eiffel Bot (UGE)" },
  eiffel: { ru: "Гюстав Эйфель", uk: "Гюстав Ейфель", fr: "Gustave Eiffel", en: "Gustave Eiffel" },
  mando: { ru: "Мандалорец + Грогу", uk: "Мандалорець + Грогу", fr: "Le Mandalorien + Grogu", en: "The Mandalorian + Grogu" },
  boba: { ru: "Боба Фетт", uk: "Боба Фетт", fr: "Boba Fett", en: "Boba Fett" },
  knight: { ru: "Рыцарь", uk: "Лицар", fr: "Chevalier", en: "Knight" },
  plague: { ru: "Чумной доктор", uk: "Чумний лікар", fr: "Médecin de Peste", en: "Plague Doctor" },
};

export function normLang(lang) {
  const raw = String(lang || "ru").trim().toLowerCase();
  if (raw === "uk" || raw === "ua") return "uk";
  if (raw === "fr") return "fr";
  if (raw === "en") return "en";
  return "ru";
}

function normLegacyLang(lang) {
  const l = normLang(lang);
  return l === "en" ? "en" : l;
}

export function resolveActivePersona(settings) {
  if (settings && typeof settings === "object") {
    const raw = String(settings.pet_persona || "").trim().toLowerCase();
    if (VALID_PERSONAS.includes(raw)) return raw;
    const theme = String(settings.theme || "dark").trim().toLowerCase();
    if (theme === "light") return "chewie";
    if (theme === "uge") return "eiffel_bot";
    if (theme === "medieval") return "knight";
  }
  return "vader";
}

export function personaLabel(persona, lang = "ru") {
  const pid = VALID_PERSONAS.includes(persona) ? persona : "vader";
  return PERSONA_LABELS[pid][normLang(lang)];
}

export const PERSONA_QUOTES = {
  vader: {
    ru: [
      "Кхх-пшш… Порядок в расписании освобождает разум. Начинай без колебаний.",
      "Сила на стороне тех, кто разбирает TD заранее, а не в ночь перед экзаменом.",
      "Недостаток подготовки тревожит. Закрой один главный блок прямо сейчас.",
      "Дисциплина — твоё главное оружие. Выдержи ритм, и сессия падёт.",
      "Ошибка на черновике — лишь разведданные. Исправь и иди дальше.",
      "Тёмная сторона не терпит суеты: один шаг, один решённый листок, полный контроль.",
    ],
    uk: [
      "Кхх-пшш… Порядок у розкладі звільняє розум. Починай без вагань.",
      "Сила на боці тих, хто розбирає TD заздалегідь, а не в ніч перед іспитом.",
      "Дисципліна — твоя головна зброя. Тримай ритм, і сесія здасться.",
      "Помилка на чернетці — лише дані для наступної спроби. Виправ і йди далі.",
      "Один закритий блок зараз — спокій і повний контроль увечері.",
    ],
    fr: [
      "Khh-pshh… L'ordre dans ton planning libère l'esprit. Commence sans hésiter.",
      "La Force favorise ceux qui préparent leurs TD à l'avance.",
      "La discipline est ta meilleure arme. Tiens le rythme et l'examen cédera.",
      "Une erreur au brouillon n'est qu'une donnée : corrige et avance.",
      "Un bloc achevé maintenant garantit un contrôle total ce soir.",
    ],
    en: [
      "Khh-pshh… Order in your schedule frees the mind. Begin without hesitation.",
      "The Force favors those who prepare their TDs ahead of time.",
      "Discipline is your strongest weapon. Hold the rhythm and exams will yield.",
      "A draft mistake is only intel: correct it and move forward.",
      "One completed block now guarantees full control tonight.",
    ],
  },
  chewie: {
    ru: [
      "Ррр-арр! Друг, один честный блок на 50 минут — и мы уже в гиперпространстве!",
      "Ууу-ррр! Не переживай из-за сложных задач — разберём по винтику, как движок «Сокола»!",
      "Гррр! Даже маленький шаг по TD сегодня — огромная победа для команды!",
      "Ууу-ррр! Держим курс, напарник: вовремя вышел, сел за стол, закрыл листок!",
      "Ррр-арр! Ошибся в знаке? Ничего, на черновике можно — главное, что не сдаёшься!",
      "Мррр-урр! Сделал дело — и вечер твой! Я прикрою спину.",
    ],
    uk: [
      "Ррр-арр! Друже, один чесний блок на 50 хвилин — і ми вже в гіперпросторі!",
      "Ууу-ррр! Складні задачі розберемо по гвинтику, як двигун «Сокола»!",
      "Гррр! Навіть малий крок по TD сьогодні — велика перемога команди!",
      "Ууу-ррр! Тримай курс, напарнику: вийшов вчасно, сів за стіл, закрив аркуш!",
      "Ррр-арр! Помилився? Нічого — головне, що йдемо вперед!",
    ],
    fr: [
      "Rrr-arr ! Partenaire, un bloc de 50 minutes et on passe en hyperespace !",
      "Ouu-rrr ! On va démonter cet exo boulon par boulon, comme le Faucon !",
      "Grrr ! Même un petit pas sur un TD aujourd'hui, c'est une grande victoire !",
      "Ouu-rrr ! Garde le cap, ami : pars à l'heure, ouvre la feuille, avance !",
      "Rrr-arr ! Une erreur au brouillon ? Pas grave, on lâche rien !",
    ],
    en: [
      "Rrr-arr! Partner, one solid 50-minute block and we're in hyperspace!",
      "Ouu-rrr! We'll take this problem apart bolt by bolt like the Falcon!",
      "Grrr! Even a small step on today's TD is a big win for the crew!",
      "Ouu-rrr! Stay on course: leave on time, open the sheet, push forward!",
      "Rrr-arr! Draft mistake? No problem, we don't give up!",
    ],
  },
  eiffel_bot: {
    ru: [
      "Расчёт выполнен: один сфокусированный блок на 50 мин даёт максимальный КПД.",
      "Параметр дня: регулярность. Разбейте сложную задачу на подшаги и закройте первый.",
      "Наблюдение кампуса UGE: ошибки на черновике снижают риск потери баллов на экзамене.",
      "Оптимальная стратегия: закрыть самую слабую тему до начала сессии.",
      "Энергетический баланс: работайте по таймеру, но не забывайте про отдых и восстановление.",
      "Итог модели: сегодняшний шаг прямо пропорционален спокойствию на экзамене.",
    ],
    uk: [
      "Розрахунок виконано: один блок на 50 хв дає максимальний ККД.",
      "Параметр дня: регулярність. Поділіть складну задачу на підкроки та закрийте перший.",
      "Дані кампусу UGE: помилки на чернетці зменшують ризик втрати балів на іспиті.",
      "Оптимальна стратегія: закрити найслабшу тему до початку сесії.",
      "Баланс енергії: працюйте за таймером і вчасно відпочивайте.",
    ],
    fr: [
      "Calcul effectué : un bloc de 50 min concentré offre un rendement maximal.",
      "Paramètre du jour : régularité. Découpe le problème et valide la première étape.",
      "Analyse UGE : une erreur au brouillon réduit fortement les pertes au partiel.",
      "Stratégie optimale : traiter le point faible avant la période d'examens.",
      "Équilibre énergétique : respecte le minuteur et préserve tes temps de repos.",
    ],
    en: [
      "Computation complete: one focused 50-minute block delivers peak efficiency.",
      "Daily parameter: consistency. Split hard problems and close the first sub-step.",
      "UGE campus insight: draft errors reduce exam-day point loss.",
      "Optimal strategy: patch your weakest topic before exam week.",
      "Energy balance: follow the timer and protect recovery breaks.",
    ],
  },
  eiffel: {
    ru: [
      "Мой друг, прочный фундамент знаний возводится не за ночь, а честным ежедневным чертежом.",
      "Courage, mon ami! Даже самая высокая башня начинается с первой заклёпки — начните блок.",
      "В инженерии важен точный расчёт: проверяйте знаки, единицы и границы применимости.",
      "Très bien! Не бойтесь исправлять черновики — так рождается безупречная конструкция.",
      "Хорошая система экономит металл и силы: работайте точно и отдыхайте с достоинством.",
      "Каждое закрытое TD сегодня — ещё один устойчивый ярус вашей уверенности на экзамене.",
    ],
    uk: [
      "Мій друже, міцний фундамент знань зводиться не за ніч, а щоденним точним кресленням.",
      "Courage, mon ami! Навіть найвища вежа починається з першої заклепки — почніть блок.",
      "В інженерії вирішує точний розрахунок: перевіряйте знаки та одиниці.",
      "Très bien! Не бійтеся виправляти чернетки — так народжується надійна конструкція.",
      "Кожне закрите TD сьогодні — ще один стійкий ярус вашої впевненості.",
    ],
    fr: [
      "Mon ami, les fondations solides se bâtissent par un dessin précis chaque jour.",
      "Courage, mon ami ! Même la plus haute tour commence par le premier rivet.",
      "En ingénierie, la rigueur compte : vérifiez les signes, les unités et les hypothèses.",
      "Très bien ! Corriger le brouillon, c'est renforcer la charpente de vos savoirs.",
      "Chaque TD achevé ajoute un étage solide à votre confiance pour l'examen.",
    ],
    en: [
      "My friend, solid foundations are built by precise daily drafting, never overnight.",
      "Courage, mon ami! Even the tallest tower begins with its first rivet.",
      "In engineering, rigor decides: check signs, units, and assumptions.",
      "Très bien! Revising a draft strengthens the frame of your knowledge.",
      "Every finished TD adds a sturdy level to your exam confidence.",
    ],
  },
  mando: {
    ru: [
      "Один шаг за раз. Открой первый лист и доведи дело до конца. Таков путь.",
      "Тишина, фокус и чистый стол. (Грогу кивает из люльки.) Таков путь.",
      "Не нужно тащить весь семестр сегодня — удержи текущий рубеж. Таков путь.",
      "Ошибка на тренировке закаляет лучше теории. Поправь и иди дальше. Таков путь.",
      "В трудный день хватит одного ключевого блока. Главное — не отступать. Таков путь.",
      "Подготовка без шума приносит победу на экзамене. (Грогу одобряет.) Таков путь.",
    ],
    uk: [
      "Один крок за раз. Відкрий перший аркуш і доведи справу до кінця. Такий шлях.",
      "Тиша, фокус і чистий стіл. (Грогу киває з люльки.) Такий шлях.",
      "Не треба тягнути весь семестр сьогодні — втримай поточний рубіж. Такий шлях.",
      "Помилка на тренуванні загартовує краще за теорію. Йди далі. Такий шлях.",
      "У важкий день вистачить одного головного блоку. Такий шлях.",
    ],
    fr: [
      "Un pas à la fois. Ouvre la première feuille et finis le travail. Telle est la voie.",
      "Calme, focus et bureau dégagé. (Grogu approuve.) Telle est la voie.",
      "Inutile de porter tout le semestre aujourd'hui : tiens la ligne. Telle est la voie.",
      "L'erreur à l'entraînement forge la maîtrise. Corrige et avance. Telle est la voie.",
      "Dans une journée dure, un seul bloc clé suffit. Telle est la voie.",
    ],
    en: [
      "One step at a time. Open the first sheet and finish the job. This is the way.",
      "Quiet focus and a clear desk. (Grogu nods.) This is the way.",
      "No need to carry the whole semester today — hold the line. This is the way.",
      "Training mistakes forge mastery. Adjust and continue. This is the way.",
      "On a heavy day, one core block is enough. This is the way.",
    ],
  },
  boba: {
    ru: [
      "Цель зафиксирована. Закрой главный блок сегодня — остальное шум.",
      "Никакой суеты, только точное исполнение. Один закрытый контракт возвращает свободный вечер.",
      "Ошибка на черновике — это разведка. Скорректируй прицел и добей задачу.",
      "Окно вылета короткое: не откладывай TD, сними риск заранее.",
      "Чистая работа — это регулярность. Работай ровно, отдыхай вовремя.",
      "Сессия не прощает хаоса. Подготовься тихо, забери свой балл.",
    ],
    uk: [
      "Ціль зафіксовано. Закрий головний блок сьогодні — решта шум.",
      "Жодної метушні, лише точне виконання. Закритий контракт повертає вільний вечір.",
      "Помилка на чернетці — це розвідка. Скоригуй приціл і добий задачу.",
      "Вікно вильоту коротке: не відкладай TD, зніми ризик заздалегідь.",
      "Чиста робота — це регулярність. Працюй рівно, відпочивай вчасно.",
    ],
    fr: [
      "Cible verrouillée. Boucle le bloc principal aujourd'hui — le reste n'est que bruit.",
      "Pas d'agitation, juste de l'exécution propre. Un contrat fermé libère ta soirée.",
      "Une erreur au brouillon est une reconnaissance. Ajuste la visée et termine.",
      "Fenêtre de tir courte : ne repousse pas ce TD, élimine le risque tôt.",
      "Un travail propre repose sur la régularité. Garde ton rythme.",
    ],
    en: [
      "Target locked. Finish the main block today — the rest is noise.",
      "No rush, just clean execution. One closed contract buys back your evening.",
      "A draft error is reconnaissance. Adjust your aim and finish it.",
      "Short launch window: don't delay this TD, neutralize the risk early.",
      "Clean work comes from consistency. Keep a steady pace.",
    ],
  },
  knight: {
    ru: [
      "Соберись с силами — закрой сегодняшний блок, а потом на привал.",
      "Дорога длинная, так что берись за главный лист спокойно и без суеты.",
      "Сталь закаляется в повторении. Шаг за шагом.",
    ],
    uk: [
      "Зберися з силами — закрий сьогоднішній блок, а потім на привал.",
      "Дорога довга, берися за головний лист спокійно і без метушні.",
      "Сталь гартується у повторенні. Крок за кроком.",
    ],
    fr: [
      "Rassemble tes forces : boucle le bloc du jour, puis repose-toi.",
      "La route est longue — avance sur ta tâche principale avec calme.",
      "L'acier se trempe dans la régularité. Un pas à la fois.",
    ],
    en: [
      "Gather your strength: finish today's block, then rest by the fire.",
      "The road is long — take on your main sheet calmly.",
      "Steel is tempered by repetition. Step by step.",
    ],
  },
  plague: {
    ru: [
      "Кхм… лучший рецепт от завалов — один закрытый TD с утра.",
      "Симптом промедления лечится немедленным стартом.",
      "Загляни в трактат и закрой острый дедлайн.",
    ],
    uk: [
      "Кхм… найкращий рецепт від боргів — один закритий блок.",
      "Симптом зволікання лікується стартом прямо зараз.",
    ],
    fr: [
      "Hmm… le meilleur remède contre le retard est un bloc commencé dès maintenant.",
      "Consulte le grimoire et ferme la tâche critique.",
    ],
    en: [
      "Hmm… the best remedy for backlog is one block started right now.",
      "Consult the ledger and close the urgent deadline.",
    ],
  },
};

export function pickPersonaQuote(persona, targetDate, lang = "ru", offset = 0) {
  const pid = VALID_PERSONAS.includes(persona) ? persona : "vader";
  const norm = normLegacyLang(lang);
  const pool = PERSONA_QUOTES[pid][norm] || PERSONA_QUOTES[pid].ru;
  const idx = (((dateOrdinal(targetDate) + Math.trunc(offset)) % pool.length) + pool.length) % pool.length;
  return pool[idx];
}

export function formatMorningMotivation(persona, quote, lang, wakeTime, leaveHomeHhmm = null) {
  const pid = VALID_PERSONAS.includes(persona) ? persona : "vader";
  const norm = normLang(lang);
  let headers;
  let leaveLbl;

  if (norm === "uk") {
    headers = {
      vader: `[Дарт Вейдер] Доброго ранку (підйом ${wakeTime}). Сектор під контролем.`,
      chewie: `[Чубакка] Ррр-арр! Доброго ранку, напарнику! (підйом ${wakeTime})`,
      eiffel_bot: `[Eiffel Bot] Бонжур! Запуск дня о ${wakeTime}.`,
      eiffel: `[Гюстав Ейфель] Bonjour, мій друже! (підйом ${wakeTime})`,
      mando: `[Мандалорець] Ранок. Підйом ${wakeTime}. (Грогу прокинувся.)`,
      boba: `[Боба Фетт] Новий день — нові цілі. Підйом ${wakeTime}.`,
      knight: `[Лицар] Світанок у попелі (підйом ${wakeTime}). Тримай меч напоготові.`,
      plague: `[Чумний лікар] Кхм… ранковий обхід о ${wakeTime}.`,
    };
    leaveLbl = `Перший вихід до університету: ${leaveHomeHhmm}.`;
  } else if (norm === "fr") {
    headers = {
      vader: `[Dark Vador] Bonjour (réveil ${wakeTime}). Secteur sous contrôle.`,
      chewie: `[Chewbacca] Rrr-arr ! Bonjour partenaire ! (réveil ${wakeTime})`,
      eiffel_bot: `[Eiffel Bot] Bonjour ! Démarrage du système à ${wakeTime}.`,
      eiffel: `[Gustave Eiffel] Bonjour, mon ami ! (réveil ${wakeTime})`,
      mando: `[Mandalorien] Matin. Réveil ${wakeTime}. (Grogu est prêt.)`,
      boba: `[Boba Fett] Nouveau jour, nouvelles cibles. Réveil ${wakeTime}.`,
      knight: `[Chevalier] L'aube perce la brume (${wakeTime}). Garde ta lame prête.`,
      plague: `[Médecin de Peste] Hmm… visite matinale à ${wakeTime}.`,
    };
    leaveLbl = `Départ pour l'université : ${leaveHomeHhmm}.`;
  } else if (norm === "en") {
    headers = {
      vader: `[Darth Vader] Good morning (wake-up ${wakeTime}). Sector under control.`,
      chewie: `[Chewbacca] Rrr-arr! Good morning, partner! (wake-up ${wakeTime})`,
      eiffel_bot: `[Eiffel Bot] Bonjour! Day boot at ${wakeTime}.`,
      eiffel: `[Gustave Eiffel] Bonjour, my friend! (wake-up ${wakeTime})`,
      mando: `[Mandalorian] Morning. Wake-up ${wakeTime}. (Grogu is ready.)`,
      boba: `[Boba Fett] New day, new targets. Wake-up ${wakeTime}.`,
      knight: `[Knight] Dawn through the mist (${wakeTime}). Keep your blade ready.`,
      plague: `[Plague Doctor] Hmm… morning rounds at ${wakeTime}.`,
    };
    leaveLbl = `First departure for campus: ${leaveHomeHhmm}.`;
  } else {
    headers = {
      vader: `[Дарт Вейдер] Доброе утро (подъём ${wakeTime}). Сектор под контролем.`,
      chewie: `[Чубакка] Ррр-арр! Доброе утро, напарник! (подъём ${wakeTime})`,
      eiffel_bot: `[Eiffel Bot] Бонжур! Запуск учебного дня в ${wakeTime}.`,
      eiffel: `[Гюстав Эйфель] Bonjour, мой друг! (подъём ${wakeTime})`,
      mando: `[Мандалорец] Утро. Подъём ${wakeTime}. (Грогу проснулся.)`,
      boba: `[Боба Фетт] Новый день — новые цели. Подъём ${wakeTime}.`,
      knight: `[Рыцарь] Рассвет сквозь туман (подъём ${wakeTime}). Держи строй.`,
      plague: `[Чумной доктор] Кхм… утренний обход в ${wakeTime}.`,
    };
    leaveLbl = `Первый выход в университет: ${leaveHomeHhmm}.`;
  }

  const lines = [headers[pid], quote];
  if (leaveHomeHhmm) lines.push(leaveLbl);
  return lines.join("\n");
}

export function formatDigestFraming(persona, lang, wdLbl, dateShort, hasClasses = true, hasOverdue = false) {
  const pid = VALID_PERSONAS.includes(persona) ? persona : "vader";
  const norm = normLang(lang);
  let headers;
  let footers;

  if (norm === "uk") {
    headers = {
      vader: `[Дарт Вейдер] Диспозиція на завтра (${wdLbl}, ${dateShort}):`,
      chewie: `[Чубакка] Ууу-ррр! Ось наш маршрут на завтра (${wdLbl}, ${dateShort}):`,
      eiffel_bot: `[Eiffel Bot] Розраховане зведення на завтра (${wdLbl}, ${dateShort}):`,
      eiffel: `[Гюстав Ейфель] Креслення завтрашнього дня (${wdLbl}, ${dateShort}):`,
      mando: `[Мандалорець] План на завтра (${wdLbl}, ${dateShort}):`,
      boba: `[Боба Фетт] Брифінг цілей на завтра (${wdLbl}, ${dateShort}):`,
      knight: `[Лицар] Випробування на завтра (${wdLbl}, ${dateShort}):`,
      plague: `[Чумний лікар] Хроніка на завтра (${wdLbl}, ${dateShort}):`,
    };
    footers = {
      vader: "Дій точно за планом. Сила не терпить хаосу.",
      chewie: "Гарного відпочинку, друже — завтра впораємося!",
      eiffel_bot: "Успіхів! ККД дня залежить від вчасного старту.",
      eiffel: "Courage, mon ami! Зустрінемо завтрашній день підготовленими.",
      mando: "Відпочинь перед вильотом. Такий шлях.",
      boba: "Сектор перевірено. Завтра працюємо чисто.",
      knight: "Перепочинь біля вогнища. Завтра знову в бій.",
      plague: "Сон — найкращі ліки перед завтрашніми парами.",
    };
  } else if (norm === "fr") {
    headers = {
      vader: `[Dark Vador] Ordre de mission pour demain (${wdLbl} ${dateShort}) :`,
      chewie: `[Chewbacca] Ouu-rrr ! Notre cap pour demain (${wdLbl} ${dateShort}) :`,
      eiffel_bot: `[Eiffel Bot] Synthèse calculée pour demain (${wdLbl} ${dateShort}) :`,
      eiffel: `[Gustave Eiffel] Plan de demain (${wdLbl} ${dateShort}) :`,
      mando: `[Mandalorien] Programme de demain (${wdLbl} ${dateShort}) :`,
      boba: `[Boba Fett] Briefing des cibles pour demain (${wdLbl} ${dateShort}) :`,
      knight: `[Chevalier] Épreuves de demain (${wdLbl} ${dateShort}) :`,
      plague: `[Médecin de Peste] Chronique de demain (${wdLbl} ${dateShort}) :`,
    };
    footers = {
      vader: "Tiens la ligne. L'ordre mène à la victoire.",
      chewie: "Repose-toi bien, partenaire — on gère demain !",
      eiffel_bot: "Bon repos ! Un départ ponctuel optimise toute la journée.",
      eiffel: "Courage, mon ami ! Votre charpente est prête.",
      mando: "Repose-toi. Telle est la voie.",
      boba: "Secteur vérifié. Exécution propre demain.",
      knight: "Repose-toi près du feu. Demain, on tient la ligne.",
      plague: "Le sommeil reste le meilleur remède avant demain.",
    };
  } else if (norm === "en") {
    headers = {
      vader: `[Darth Vader] Mission brief for tomorrow (${wdLbl}, ${dateShort}):`,
      chewie: `[Chewbacca] Ouu-rrr! Our route for tomorrow (${wdLbl}, ${dateShort}):`,
      eiffel_bot: `[Eiffel Bot] Computed summary for tomorrow (${wdLbl}, ${dateShort}):`,
      eiffel: `[Gustave Eiffel] Blueprint for tomorrow (${wdLbl}, ${dateShort}):`,
      mando: `[Mandalorian] Plan for tomorrow (${wdLbl}, ${dateShort}):`,
      boba: `[Boba Fett] Target briefing for tomorrow (${wdLbl}, ${dateShort}):`,
      knight: `[Knight] Trials for tomorrow (${wdLbl}, ${dateShort}):`,
      plague: `[Plague Doctor] Chronicle for tomorrow (${wdLbl}, ${dateShort}):`,
    };
    footers = {
      vader: hasOverdue ? "Clear overdue tasks and arrive on time." : "Execute precisely. Order defeats chaos.",
      chewie: hasOverdue ? "We'll clear the backlog together — hang tight, partner!" : "Rest up, partner — we've got tomorrow!",
      eiffel_bot: "Optimal move: sleep well and start without delays.",
      eiffel: "Courage, mon ami! We meet tomorrow prepared.",
      mando: hasOverdue ? "Clear old debts first. This is the way." : "Rest before tomorrow. This is the way.",
      boba: hasOverdue ? "Open contracts take priority. Clean work." : hasClasses ? "Launch window ready. No misses." : "No classes — free window. Stay sharp.",
      knight: hasOverdue ? "Old debts await your blade. Sleep first." : "Rest by the fire. Tomorrow we march.",
      plague: "Sleep is the finest tonic before tomorrow's classes.",
    };
  } else {
    headers = {
      vader: `[Дарт Вейдер] Диспозиция на завтра (${wdLbl}, ${dateShort}):`,
      chewie: `[Чубакка] Ууу-ррр! Наш маршрут на завтра (${wdLbl}, ${dateShort}):`,
      eiffel_bot: `[Eiffel Bot] Расчётная сводка на завтра (${wdLbl}, ${dateShort}):`,
      eiffel: `[Гюстав Эйфель] Чертёж завтрашнего дня (${wdLbl}, ${dateShort}):`,
      mando: `[Мандалорец] План на завтра (${wdLbl}, ${dateShort}):`,
      boba: `[Боба Фетт] Брифинг целей на завтра (${wdLbl}, ${dateShort}):`,
      knight: `[Рыцарь] Испытания на завтра (${wdLbl}, ${dateShort}):`,
      plague: `[Чумной доктор] Хроника на завтра (${wdLbl}, ${dateShort}):`,
    };
    footers = {
      vader: hasOverdue ? "Ликвидируй просроченные задачи и не опаздывай." : "Действуй точно по плану. Империя не терпит хаосу.".replace("хаосу", "хаоса"),
      chewie: hasOverdue ? "Ничего, разгребём хвосты вместе — держись, напарник!" : "Отдохни как следует, друг — завтра всё затащим!",
      eiffel_bot: "Оптимальное решение: выспаться и стартовать без задержек.",
      eiffel: "Courage, mon ami! Встретим завтрашний день во всеоружии.",
      mando: hasOverdue ? "Сначала закрой старые долги. (Грогу кивает.) Таков путь." : "Отдохни перед завтрашним днём. Таков путь.",
      boba: hasOverdue
        ? "Есть незакрытые контракты — приоритет на них. Чистая работа."
        : hasClasses
          ? "Окно вылета готово. Завтра без промахов."
          : "Пар нет — свободное окно. Поддерживай форму.",
      knight: !hasOverdue ? "Передохни у костра. Завтра снова в бой." : "Старые долги ждут клинка. Выспись перед боем.",
      plague: "Сон — лучшее снадобье перед завтрашними парами.",
    };
  }
  return [headers[pid], footers[pid]];
}

export function formatCheckinFraming(persona, lang, totalRemainingMin) {
  const pid = VALID_PERSONAS.includes(persona) ? persona : "vader";
  const norm = normLang(lang);

  if (norm === "uk") {
    const headers = {
      vader: "**[Дарт Вейдер] Доповідай: як минув день?**",
      chewie: "**[Чубакка] Ууу-ррр! Як пройшов день, напарнику?**",
      eiffel_bot: "**[Eiffel Bot] Вечірній аудит прогресу:**",
      eiffel: "**[Гюстав Ейфель] Підіб'ємо підсумки дня, колего?**",
      mando: "**[Мандалорець] Вечірній звіт. Як минув день?**",
      boba: "**[Боба Фетт] Статус контрактів за сьогодні:**",
      knight: "**[Лицар] Звіт біля вогнища:**",
      plague: "**[Чумний лікар] Вечірній огляд:**",
    };
    const footer = pid === "mando" ? "Такий шлях." : totalRemainingMin === 0 ? "Добре попрацювали!" : "Обери дію нижче.";
    return [headers[pid], footer];
  }
  if (norm === "fr") {
    const headers = {
      vader: "**[Dark Vador] Rapport du jour :**",
      chewie: "**[Chewbacca] Rrr-arr ! Comment s'est passée ta journée ?**",
      eiffel_bot: "**[Eiffel Bot] Bilan quotidien de progression :**",
      eiffel: "**[Gustave Eiffel] Faisons le bilan, mon ami :**",
      mando: "**[Mandalorien] Bilan du soir :**",
      boba: "**[Boba Fett] État des contrats du jour :**",
      knight: "**[Chevalier] Bilan près du feu :**",
      plague: "**[Médecin de Peste] Auscultation du soir :**",
    };
    const footer = pid === "mando" ? "Telle est la voie." : totalRemainingMin === 0 ? "Excellent travail !" : "Choisis une action ci-dessous.";
    return [headers[pid], footer];
  }
  if (norm === "en") {
    const headers = {
      vader: "**[Darth Vader] Report in: how did the day go?**",
      chewie: "**[Chewbacca] Ouu-rrr! How was your day, partner?**",
      eiffel_bot: "**[Eiffel Bot] Evening progress audit:**",
      eiffel: "**[Gustave Eiffel] Shall we review today's blueprint?**",
      mando: "**[Mandalorian] Evening report. How did it go?**",
      boba: "**[Boba Fett] Status of today's contracts:**",
      knight: "**[Knight] Fireside report:**",
      plague: "**[Plague Doctor] Evening checkup:**",
    };
    const footer = pid === "mando" ? "This is the way." : totalRemainingMin === 0 ? "Solid work!" : "Pick an action below.";
    return [headers[pid], footer];
  }
  const headers = {
    vader: "**[Дарт Вейдер] Докладывай: как прошёл день?**",
    chewie: "**[Чубакка] Ууу-ррр! Как прошёл день, напарник?**",
    eiffel_bot: "**[Eiffel Bot] Вечерний аудит прогресса:**",
    eiffel: "**[Гюстав Эйфель] Подведём итоги дня, коллега?**",
    mando: "**[Мандалорец] Вечерний отчёт. Как прошёл день?**",
    boba: "**[Боба Фетт] Статус контрактов за сегодня:**",
    knight: "**[Рыцарь] Отчёт у костра:**",
    plague: "**[Чумной доктор] Вечерний осмотр:**",
  };
  const footers =
    totalRemainingMin === 0
      ? {
          vader: "Достойная работа. Сектор очищен.",
          chewie: "Ррр-арр! Красавчик, напарник — всё закрыли!",
          eiffel_bot: "КПД 100%. Все задачи закрыты.",
          eiffel: "Браво, мой друг! Конструкция безупречна.",
          mando: "Чисто. (Грогу рад.) Таков путь.",
          boba: "Контракты закрыты. Чистая работа.",
          knight: "Битва дня выиграна. Меч в землю.",
          plague: "Пациент здоров. Все симптомы сняты.",
        }
      : {
          vader: "Подтверди перенос остатков без лишнего промедления.",
          chewie: "Не переживай — остатки аккуратно перенесём, нажми кнопку ниже!",
          eiffel_bot: "Рекомендую подтвердить перенос или скорректировать прогресс в Mini App.",
          eiffel: "Перераспределим нагрузку точно по чертежу, мой друг.",
          mando: "Подтверди перенос остатков. Таков путь.",
          boba: "Зафиксируй перенос целей ниже и закрой завтра.",
          knight: "Подтверди перенос остатков. Завтра закончим начатое.",
          plague: "Подтверди перенос остатков, чтобы хворь не разрослась.",
        };
  return [headers[pid], footers[pid]];
}

export function formatReminderMessage(persona, reminderType, payload = {}, lang = "ru") {
  const pid = VALID_PERSONAS.includes(persona) ? persona : "vader";
  const norm = normLang(lang);
  const lbl = personaLabel(pid, norm);
  const title = String(payload.title || (norm === "en" ? "Class" : "Занятие"));
  const startAt = String(payload.start_at || "");
  const hhmm = startAt.length >= 16 ? startAt.slice(11, 16) : "";

  if (reminderType === "leave_home") {
    const leaveHm = String(payload.leave_hhmm || hhmm || "");
    const commuteMin = Math.trunc(Number(payload.commute_to_min || 0));
    const tail = commuteMin ? ` (дорога ${commuteMin} мин)` : "";
    const lines = {
      vader: `[${lbl}] Выход в университет в ${leaveHm}${tail}. Опоздания неприемлемы.`,
      chewie: `[${lbl}] Ррр-арр! Пора выдвигаться в ${leaveHm}${tail}, напарник!`,
      eiffel_bot: `[${lbl}] Расчётный выход в университет: ${leaveHm}${tail}.`,
      eiffel: `[${lbl}] Мой друг, пора в путь в ${leaveHm}${tail} — точность прежде всего!`,
      mando: `[${lbl}] Выход в ${leaveHm}${tail}. Таков путь.`,
      boba: `[${lbl}] Окно вылета: ${leaveHm}${tail}. Не задерживайся.`,
      knight: `[${lbl}] Выступай в путь в ${leaveHm}${tail}.`,
      plague: `[${lbl}] Пора на выход в ${leaveHm}${tail}. Возьми маску.`,
    };
    return lines[pid];
  }
  if (reminderType === "study_start") {
    const lines = {
      vader: `[${lbl}] ${hhmm} — приступай к задаче: ${title}. Ты начал?`,
      chewie: `[${lbl}] Ууу-ррр! ${hhmm} — стартуем блок: ${title}! Ты начал, друг?`,
      eiffel_bot: `[${lbl}] ${hhmm} — старт планового блока: ${title}. Подтвердите начало.`,
      eiffel: `[${lbl}] ${hhmm} — время взяться за чертёж: ${title}. Начали, коллега?`,
      mando: `[${lbl}] ${hhmm} — цель: ${title}. Ты начал? Таков путь.`,
      boba: `[${lbl}] ${hhmm} — контракт открыт: ${title}. Начал?`,
      knight: `[${lbl}] ${hhmm} — время боя: ${title}. Начал?`,
      plague: `[${lbl}] ${hhmm} — пора к процедуре: ${title}. Начал?`,
    };
    return lines[pid];
  }
  if (reminderType === "class_soon") {
    const room = String(payload.room || "");
    const roomS = room ? ` · ауд. ${room}` : "";
    const lines = {
      vader: `[${lbl}] ${hhmm} — ${title}${roomS}. Будь на месте. Ты начал?`,
      chewie: `[${lbl}] Ррр-арр! ${hhmm} — пара: ${title}${roomS}. Ты уже там, напарник?`,
      eiffel_bot: `[${lbl}] ${hhmm} — начало занятия: ${title}${roomS}. Вы на месте?`,
      eiffel: `[${lbl}] ${hhmm} — занятие: ${title}${roomS}. Удачной работы, мой друг!`,
      mando: `[${lbl}] ${hhmm} — ${title}${roomS}. На посту? Таков путь.`,
      boba: `[${lbl}] ${hhmm} — точка сбора: ${title}${roomS}. В работе?`,
      knight: `[${lbl}] ${hhmm} — сбор: ${title}${roomS}. На месте?`,
      plague: `[${lbl}] ${hhmm} — осмотр: ${title}${roomS}. Пришёл?`,
    };
    return lines[pid];
  }
  if (reminderType === "start_followup") {
    const delay = Math.trunc(Number(payload.delay_min || 10));
    const lines = {
      vader: `[${lbl}] (+${delay} мин) ${title} — доложи, получилось ли начать?`,
      chewie: `[${lbl}] Гррр! (+${delay} мин) Ну как, друг — стартанули ${title}?`,
      eiffel_bot: `[${lbl}] (+${delay} мин) Повторная проверка: ${title} — удалось приступить?`,
      eiffel: `[${lbl}] (+${delay} мин) Коллега, удалось открыть ${title}?`,
      mando: `[${lbl}] (+${delay} мин) ${title} — начал? Таков путь.`,
      boba: `[${lbl}] (+${delay} мин) Статус цели «${title}» — в работе?`,
      knight: `[${lbl}] (+${delay} мин) ${title} — ты в строю?`,
      plague: `[${lbl}] (+${delay} мин) ${title} — пациент приступил?`,
    };
    return lines[pid];
  }
  if (reminderType === "sunday_programming") {
    const langName = String(payload.lang_name || title);
    const durH = Math.max(1, Math.round(Number(payload.duration_min || 120) / 60));
    const lines = {
      vader: `[${lbl}] ${hhmm} — воскресное программирование: ${langName} (${durH} ч). Пропуск не становится задолженностью. Ты начал?`,
      chewie: `[${lbl}] Ууу-ррр! ${hhmm} — кодим ${langName} (${durH} ч)! Пропуск без долгов. Начнём?`,
      eiffel_bot: `[${lbl}] ${hhmm} — факультативный блок ${langName} (${durH} ч). Без задолженности при пропуске. Подтвердите старт.`,
      eiffel: `[${lbl}] ${hhmm} — практика ${langName} (${durH} ч), мой друг! Без штрафа при пропуске. Приступили?`,
      mando: `[${lbl}] ${hhmm} — ${langName} (${durH} ч). Без долгов при пропуске. Начал? Таков путь.`,
      boba: `[${lbl}] ${hhmm} — доп. цель: ${langName} (${durH} ч). Пропуск без штрафа. В работе?`,
      knight: `[${lbl}] ${hhmm} — тренировка ${langName} (${durH} ч). Без долгов при пропуске. Начал?`,
      plague: `[${lbl}] ${hhmm} — факультатив ${langName} (${durH} ч). Без штрафа. Начал?`,
    };
    return lines[pid];
  }
  if (reminderType === "evening_checkin") {
    const lines = {
      vader: `[${lbl}] Время вечернего доклада. Открой Mini App и зафиксируй прогресс.`,
      chewie: `[${lbl}] Ууу-ррр! Пора подвести итоги дня — загляни в Mini App, друг!`,
      eiffel_bot: `[${lbl}] Время вечерней самооценки. Откройте Mini App для обновления прогресса.`,
      eiffel: `[${lbl}] Коллега, пора сверить чертёж дня в Mini App.`,
      mando: `[${lbl}] Время вечернего отчёта. Открой Mini App. Таков путь.`,
      boba: `[${lbl}] Закрой отчёт по целям дня в Mini App.`,
      knight: `[${lbl}] Пора к костру — отметь итоги дня в Mini App.`,
      plague: `[${lbl}] Время вечернего осмотра в Mini App.`,
    };
    return lines[pid];
  }
  return String(payload.text || `[${lbl}] Напоминание о занятии.`);
}
