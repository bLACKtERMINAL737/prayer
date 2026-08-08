/**
 * Offline knowledge engine used when OPENAI_API_KEY is absent or the upstream
 * call fails. Answers are limited to broadly accepted basics; anything that
 * would require a ruling defers to a qualified local scholar.
 */

const scholarNote =
  "This is a short offline answer from the app's built-in notes. For anything specific to your situation, please ask a qualified local scholar.";

type Topic = {
  keywords: string[];
  answer: string;
};

const topics: Topic[] = [
  {
    keywords: ["rakah", "rakat", "rakaah", "raka", "how many units"],
    answer:
      "The obligatory (fard) rak'ahs of the five daily prayers are: Fajr 2, Dhuhr 4, Asr 4, Maghrib 3, and Isha 4. Sunnah and nafl prayers are additional to these and vary by prayer."
  },
  {
    keywords: ["five prayers", "5 prayers", "daily prayers", "prayer names", "salah names"],
    answer:
      "The five daily prayers are Fajr (before sunrise), Dhuhr (after midday), Asr (afternoon), Maghrib (just after sunset), and Isha (night). Each has a window of time rather than a single instant."
  },
  {
    keywords: ["wudu", "ablution", "ozu", "wudhu"],
    answer:
      "Wudu in outline: make your intention, wash the hands, rinse the mouth, rinse the nose, wash the face, wash each arm up to the elbow, wipe over the head and ears, then wash each foot up to the ankle. Details differ slightly between the schools of law."
  },
  {
    keywords: ["tayammum", "no water"],
    answer:
      "Tayammum is the dry purification used when water is unavailable or would cause harm: strike clean earth or dust with the palms, then wipe the face and the hands. It is valid until water becomes available."
  },
  {
    keywords: ["qibla", "direction", "face which way"],
    answer:
      "The qibla is the direction of the Kaaba in Makkah. Use the app's compass, a mosque's mihrab, or a trusted qibla tool. If you genuinely cannot determine it, pray facing your best estimate."
  },
  {
    keywords: ["missed", "qada", "qadha", "overslept", "forgot to pray"],
    answer:
      "A prayer missed through sleep or forgetfulness is generally made up as soon as you remember or wake. Try not to let it become a habit, and speak to a local scholar about making up prayers missed over a long period."
  },
  {
    keywords: ["ramadan", "fast", "fasting", "roza", "sawm", "suhoor", "iftar"],
    answer:
      "Fasting in Ramadan runs from just before Fajr (suhoor ends) until Maghrib (iftar), abstaining from food, drink, and intimacy. Travellers, the ill, and others with a valid excuse have concessions; ask a scholar about your own case."
  },
  {
    keywords: ["dua", "supplication", "what should i say"],
    answer:
      "Duas can be made in any language and at any time. Especially encouraged moments include after the obligatory prayers, in the last part of the night, while prostrating, and between the adhan and iqamah."
  },
  {
    keywords: ["zakat", "charity", "sadaqah"],
    answer:
      "Zakat is an annual obligation on qualifying wealth held for a lunar year above the nisab threshold, commonly calculated at 2.5% on cash, gold, silver, and trade goods. Because the calculation depends on your assets, have it checked by a knowledgeable person."
  },
  {
    keywords: ["quran", "recite", "surah", "memorise", "memorize", "hifz"],
    answer:
      "For Quran reading, consistency matters more than volume: a fixed short daily portion, ideally with a teacher for pronunciation. Reading a reliable translation alongside the Arabic helps with reflection."
  },
  {
    keywords: ["witr", "tahajjud", "night prayer", "qiyam"],
    answer:
      "Witr is an odd-numbered prayer offered after Isha and up to just before Fajr, commonly one or three rak'ahs. Tahajjud is voluntary night prayer performed after sleeping, before Fajr."
  },
  {
    keywords: ["jumuah", "jummah", "friday", "juma"],
    answer:
      "Jumuah replaces Dhuhr on Friday and consists of the khutbah (sermon) followed by two rak'ahs in congregation. Arriving early and listening quietly to the khutbah are part of its etiquette."
  }
];

const defaultAnswer =
  "I can help with the basics of prayer, wudu, prayer times, fasting, duas, and Quran reflection. Salah AI's full conversational mode needs an OpenAI API key to be configured; in the meantime, try asking about something specific such as the number of rak'ahs in a prayer or the steps of wudu.";

/** Lowercases and drops apostrophes so "rak'ah" and "rakah" match the same keyword. */
function normalize(text: string): string {
  return text.toLowerCase().replace(/['’`\u02bc]/g, "");
}

export function answerOffline(question: string): string {
  const normalized = normalize(question);
  const match = topics.find((topic) =>
    topic.keywords.some((keyword) => normalized.includes(normalize(keyword)))
  );
  return `${match ? match.answer : defaultAnswer}\n\n${scholarNote}`;
}
