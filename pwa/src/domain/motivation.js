/**
 * Deterministic zero-token daily motivational phrases (RU/UK/FR exact parity + EN).
 * Mirrors reference/app/services/motivation.py.
 */
import { db as defaultDb, getSettings } from "../db/database.js";
import { getDayRegime } from "./commute.js";
import { VALID_PERSONAS, formatMorningMotivation, normLang, pickPersonaQuote, resolveActivePersona } from "./personaVoice.js";
import { resolveSemesterId } from "./semesters.js";
import { addMinutes, dateOrdinal, dayIso, nowDate, nowIso, parseDate, parseIso, toIso } from "./timeUtils.js";

export const QUOTES = {
  ru: [
    "Порядок в расписании освобождает ум для самой физики, а не для суеты.",
    "Один честно разобранный блок на 50 минут сильнее трёх часов тревожного листания конспектов.",
    "Дисциплина — это спокойное решение начать сейчас, не дожидаясь идеального настроения.",
    "Сложная теорема или формула сдаётся не силой, а точным разбиением на малые шаги.",
    "Даже небольшой шаг по TD сегодня снимает половину давления перед экзаменом.",
    "Тишина, ясная цель и закрытый таймер дают больше результата, чем многозадачность.",
    "Ошибки на черновике — это не провал, а бесплатные данные для следующей попытки.",
    "Стабильный ритм сильнее рывков: держи курс, а перерывы воспринимай как часть системы.",
    "Если день тяжёлый, удержи минимум: один ключевой пункт лучше полного отказа.",
    "Каждая задача, доведённая до 100%, возвращает тебе свободный вечер и чистую голову.",
    "Настоящий контроль начинается с простого: выйди вовремя, сядь за стол, открой первый лист.",
    "Точность в расчётах рождается из привычки проверять знаки, единицы и границы применимости.",
    "Не нужно выигрывать весь семестр за утро — достаточно спокойно забрать сегодняшний день.",
    "Прогресс не всегда заметен за час, но через четыре недели он выглядит как спокойная уверенность.",
    "Сильная система бережёт силы: она знает, когда работать, а когда вовремя остановиться.",
    "Разбери одно слабое место сегодня — завтра оно перестанет быть угрозой.",
    "Усталость проходит после нормального отдыха; спокойствие от выполненного плана остаётся.",
    "Лучшая подготовка к сессии — та, которая идёт тихо и ровно ещё до её объявления.",
    "Фокус на одном уравнении сейчас экономит часы перепроверок вечером.",
    "Делай ставку на регулярность, и даже самые плотные недели станут управляемыми.",
    "Сегодняшний фокус — твой тихий резерв уверенности на экзамене.",
  ],
  uk: [
    "Порядок у розкладі звільняє розум для самої фізики, а не для метушні.",
    "Один чесно розібраний блок на 50 хвилин сильніший за три години тривожного гортання конспектів.",
    "Дисципліна — це спокійне рішення почати зараз, не чекаючи ідеального настрою.",
    "Складна теорема чи формула піддається не силі, а точному поділу на малі кроки.",
    "Навіть невеликий крок по TD сьогодні знімає половину тиску перед іспитом.",
    "Тиша, чітка ціль і увімкнений таймер дають більше результату, ніж багатозадачність.",
    "Помилки на чернетці — це не поразка, а безкоштовні дані для наступної спроби.",
    "Стабільний ритм сильніший за ривки: тримай курс, а перерви сприймай як частину системи.",
    "Якщо день важкий, втримай мінімум: один ключовий пункт краще за повну відмову.",
    "Кожна задача, доведена до 100%, повертає тобі вільний вечір і ясну голову.",
    "Справжній контроль починається з простого: вийди вчасно, сядь за стіл, відкрий перший аркуш.",
    "Точність у розрахунках народжується зі звички перевіряти знаки, одиниці та межі застосовності.",
    "Не потрібно вигравати весь семестр за ранок — достатньо спокійно забрати сьогоднішній день.",
    "Прогрес не завжди помітний за годину, але за чотири тижні він виглядає як спокійна впевненість.",
    "Сильна система береже сили: вона знає, коли працювати, а коли вчасно зупинитися.",
    "Розбери одне слабке місце сьогодні — завтра воно перестане бути загрозою.",
    "Втома минає після нормального відпочинку; спокій від виконаного плану залишається.",
    "Найкраща підготовка до сесії — та, що йде тихо і рівно ще до її оголошення.",
    "Фокус на одному рівнянні зараз економить години перевірок увечері.",
    "Роби ставку на регулярність, і навіть найщільніші тижні стануть керованими.",
    "Сьогоднішній фокус — твій тихий резерв упевненості на іспиті.",
  ],
  fr: [
    "L'ordre dans l'emploi du temps libère l'esprit pour la physique, pas pour la précipitation.",
    "Un bloc de 50 minutes travaillé avec précision vaut mieux que trois heures d'agitation.",
    "La discipline, c'est la décision calme de commencer maintenant sans attendre l'élan parfait.",
    "Un problème difficile ne cède pas à la force, mais à un découpage clair en étapes simples.",
    "Même une courte avancée sur un TD aujourd'hui enlève la moitié de la pression avant l'examen.",
    "Le calme, un objectif net et un minuteur donnent plus de résultats que le multitâche.",
    "Les erreurs au brouillon ne sont pas un échec, mais des données utiles pour la suite.",
    "Un rythme régulier bat toujours les sprints : garde le cap, les pauses font partie du plan.",
    "Dans une journée lourde, tiens le minimum : une étape clé vaut mieux que zéro.",
    "Chaque tâche menée à 100 % te rend une soirée libre et l'esprit clair.",
    "La maîtrise commence simplement : partir à l'heure, s'asseoir et ouvrir la première feuille.",
    "La rigueur naît de l'habitude de vérifier les signes, les unités et les conditions de validité.",
    "Inutile de gagner tout le semestre ce matin : remporte calmement la journée d'aujourd'hui.",
    "Le progrès se voit peu en une heure, mais après quatre semaines il devient une assurance solide.",
    "Un bon système économise l'énergie : il sait quand accélérer et quand s'arrêter.",
    "Traite un seul point faible aujourd'hui : demain il ne sera plus une menace.",
    "La fatigue passe avec du repos ; la sérénité du plan tenu reste.",
    "La meilleure préparation aux partiels avance calmement bien avant le calendrier d'examen.",
    "Se concentrer sur une équation maintenant épargne des heures de doute ce soir.",
    "Miser sur la régularité rend même les semaines les plus denses parfaitement gérables.",
    "Ta concentration d'aujourd'hui est ta réserve silencieuse de confiance le jour du partiel.",
  ],
  en: [
    "Order in your schedule frees your mind for physics itself instead of rushing.",
    "One honest 50-minute block beats three hours of anxious skimming.",
    "Discipline is the calm decision to start now without waiting for the ideal mood.",
    "A hard formula yields not to force, but to precise small steps.",
    "Even a short step on today's TD removes half the pressure before the exam.",
    "Silence, a clear goal, and a running timer beat multitasking every time.",
    "Draft mistakes aren't failure — they're free data for your next attempt.",
    "Steady rhythm beats sprints: keep your course and treat breaks as part of the system.",
    "On a heavy day, hold the minimum: one key item beats giving up completely.",
    "Every task pushed to 100% buys back a free evening and a clear head.",
    "Real control starts simply: leave on time, sit at your desk, open the first sheet.",
    "Accuracy comes from checking signs, units, and validity bounds every time.",
    "You don't need to win the whole semester this morning — calmly claim today.",
    "Progress hides in a single hour, yet after four weeks it looks like quiet confidence.",
    "A strong system protects energy: it knows when to push and when to stop.",
    "Fix one weak spot today — tomorrow it stops being a threat.",
    "Fatigue fades after real rest; the calm of a completed plan stays.",
    "The best exam prep runs quietly and steadily long before exam week.",
    "Focus on one equation now saves hours of double-checking tonight.",
    "Bet on consistency and even the densest weeks become manageable.",
    "Today's focus is your quiet reserve of confidence on exam day.",
  ],
};

export function getDailyQuote(targetDate = null, lang = "ru", offset = 0, persona = null) {
  const d = targetDate != null ? parseDate(targetDate) : nowDate();
  const norm = normLang(lang);
  const pid = String(persona || "").trim().toLowerCase();
  if (VALID_PERSONAS.includes(pid)) {
    return { date: d, lang: norm, persona: pid, text: pickPersonaQuote(pid, d, norm, offset) };
  }
  const pool = QUOTES[norm] || QUOTES.ru;
  const idx = (((dateOrdinal(d) + Math.trunc(offset)) % pool.length) + pool.length) % pool.length;
  return { date: d, lang: norm, text: pool[idx] };
}

export function formatMorningMotivationText(quote, lang, wakeTime, leaveHomeHhmm = null, persona = null) {
  const pid = String(persona || "").trim().toLowerCase();
  if (VALID_PERSONAS.includes(pid)) {
    return formatMorningMotivation(pid, quote, lang, wakeTime, leaveHomeHhmm);
  }
  const norm = normLang(lang);
  let lines;
  if (norm === "uk") {
    lines = [`☀️ Доброго ранку! (підйом ${wakeTime})`, `⚡ ${quote}`];
    if (leaveHomeHhmm) lines.push(`🚶 Перший вихід до університету: ${leaveHomeHhmm}.`);
  } else if (norm === "fr") {
    lines = [`☀️ Bonjour ! (réveil ${wakeTime})`, `⚡ ${quote}`];
    if (leaveHomeHhmm) lines.push(`🚶 Départ pour l'université : ${leaveHomeHhmm}.`);
  } else if (norm === "en") {
    lines = [`☀️ Good morning! (wake-up ${wakeTime})`, `⚡ ${quote}`];
    if (leaveHomeHhmm) lines.push(`🚶 First departure for campus: ${leaveHomeHhmm}.`);
  } else {
    lines = [`☀️ Доброе утро! (подъём ${wakeTime})`, `⚡ ${quote}`];
    if (leaveHomeHhmm) lines.push(`🚶 Первый выход в университет: ${leaveHomeHhmm}.`);
  }
  return lines.join("\n");
}

export async function ensureDailyMotivationReminder(db = defaultDb, dayDate = null, semesterId = null) {
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const target = dayDate != null ? parseDate(dayDate, tz) : nowDate(tz);
  const sid = await resolveSemesterId(db, semesterId);
  const lang = normLang(settings.ui_lang);
  const persona = resolveActivePersona(settings);
  const regime = await getDayRegime(db, target, sid);
  const wakeTime = String(regime.wake_time || "08:00");
  const fireS = toIso(addMinutes(dayIso(target, wakeTime, tz), 5, tz), tz);
  const leaveHhmm = regime.leave_home_at ? parseIso(regime.leave_home_at, tz).hhmm : null;

  const quoteObj = getDailyQuote(target, lang, 0, persona);
  const text = formatMorningMotivationText(quoteObj.text, lang, wakeTime, leaveHhmm, persona);
  const dedupKey = `morning_motivation:${sid}:${target}`;
  const payloadJson = JSON.stringify({
    date: target,
    lang,
    persona,
    wake_time: wakeTime,
    leave_home_hhmm: leaveHhmm,
    quote: quoteObj.text,
    text,
  });

  const existing = await db.reminders.where("dedup_key").equals(dedupKey).first();
  if (!existing) {
    await db.reminders.add({
      event_id: null,
      task_id: null,
      reminder_type: "morning_motivation",
      fire_at: fireS,
      status: "pending",
      dedup_key: dedupKey,
      payload_json: payloadJson,
      created_at: nowIso(tz),
    });
  } else if (existing.status === "pending" && (existing.fire_at !== fireS || existing.payload_json !== payloadJson)) {
    await db.reminders.update(existing.id, { fire_at: fireS, payload_json: payloadJson });
  }

  return {
    dedup_key: dedupKey,
    fire_at: fireS,
    quote: quoteObj.text,
    lang,
    persona,
    text,
  };
}
