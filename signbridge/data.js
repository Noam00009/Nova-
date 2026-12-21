/* SignBridge phrase data. Hebrew-first, English second.
   Arabic is a small set of common phrases only. */
(function (root) {
  "use strict";
  var CATEGORIES = [
    { id: "greetings", he: "שלום והיכרות", en: "Greetings", icon: "wave" },
    { id: "shop", he: "בחנות", en: "Shop", icon: "bag" },
    { id: "clinic", he: "רופא ומרפאה", en: "Doctor & clinic", icon: "cross" },
    { id: "emergency", he: "חירום", en: "Emergency", icon: "alert" },
    { id: "school", he: "בית ספר", en: "School", icon: "book" },
    { id: "transport", he: "תחבורה", en: "Transport", icon: "bus" },
    { id: "feelings", he: "רגשות וצרכים", en: "Feelings & needs", icon: "heart" }
  ];

  var PHRASES = [
    // greetings
    { id: "g1", cat: "greetings", he: "שלום, נעים מאוד", en: "Hello, nice to meet you" },
    { id: "g2", cat: "greetings", he: "אני לא שומע/ת. בבקשה כתבו לי", en: "I am deaf. Please write to me" },
    { id: "g3", cat: "greetings", he: "אני קורא/ת שפתיים, דברו לאט בבקשה", en: "I lip-read, please speak slowly" },
    { id: "g4", cat: "greetings", he: "תודה רבה", en: "Thank you very much" },
    { id: "g5", cat: "greetings", he: "סליחה, לא הבנתי. אפשר שוב?", en: "Sorry, I did not understand. Again please?" },
    { id: "g6", cat: "greetings", he: "להתראות, יום טוב", en: "Goodbye, have a good day" },
    // shop
    { id: "s1", cat: "shop", he: "כמה זה עולה?", en: "How much does this cost?" },
    { id: "s2", cat: "shop", he: "אני מחפש/ת את זה", en: "I am looking for this" },
    { id: "s3", cat: "shop", he: "יש לכם מידה אחרת?", en: "Do you have another size?" },
    { id: "s4", cat: "shop", he: "אפשר לשלם בכרטיס?", en: "Can I pay by card?" },
    { id: "s5", cat: "shop", he: "איפה הקופה?", en: "Where is the checkout?" },
    { id: "s6", cat: "shop", he: "אני רק מסתכל/ת, תודה", en: "I am just looking, thank you" },
    // clinic
    { id: "c1", cat: "clinic", he: "יש לי תור לרופא", en: "I have an appointment with the doctor" },
    { id: "c2", cat: "clinic", he: "כואב לי כאן", en: "It hurts here" },
    { id: "c3", cat: "clinic", he: "יש לי חום", en: "I have a fever" },
    { id: "c4", cat: "clinic", he: "אני צריך/ה מרשם", en: "I need a prescription" },
    { id: "c5", cat: "clinic", he: "בבקשה כתבו את ההוראות", en: "Please write down the instructions" },
    { id: "c6", cat: "clinic", he: "מתי התור הבא שלי?", en: "When is my next appointment?" },
    // emergency
    { id: "e1", cat: "emergency", he: "אני צריך/ה עזרה, בבקשה", en: "I need help, please" },
    { id: "e2", cat: "emergency", he: "בבקשה התקשרו לאמבולנס", en: "Please call an ambulance" },
    { id: "e3", cat: "emergency", he: "בבקשה התקשרו למשטרה", en: "Please call the police" },
    { id: "e4", cat: "emergency", he: "אני לא מרגיש/ה טוב", en: "I do not feel well" },
    { id: "e5", cat: "emergency", he: "איבדתי את הדרך. איפה אני?", en: "I am lost. Where am I?" },
    { id: "e6", cat: "emergency", he: "בבקשה התקשרו לאיש הקשר שלי", en: "Please call my emergency contact" },
    // school
    { id: "sc1", cat: "school", he: "אפשר לחזור על השאלה?", en: "Can you repeat the question?" },
    { id: "sc2", cat: "school", he: "אני צריך/ה את החומר בכתב", en: "I need the material in writing" },
    { id: "sc3", cat: "school", he: "מה שיעורי הבית?", en: "What is the homework?" },
    { id: "sc4", cat: "school", he: "מתי המבחן?", en: "When is the exam?" },
    { id: "sc5", cat: "school", he: "אפשר לשבת מקדימה?", en: "Can I sit at the front?" },
    { id: "sc6", cat: "school", he: "הבנתי, תודה", en: "I understood, thank you" },
    // transport
    { id: "t1", cat: "transport", he: "איזה אוטובוס מגיע לשם?", en: "Which bus goes there?" },
    { id: "t2", cat: "transport", he: "איפה התחנה?", en: "Where is the station?" },
    { id: "t3", cat: "transport", he: "כרטיס אחד, בבקשה", en: "One ticket, please" },
    { id: "t4", cat: "transport", he: "בבקשה סמנו לי כשהגענו", en: "Please signal me when we arrive" },
    { id: "t5", cat: "transport", he: "כמה זמן הנסיעה?", en: "How long is the ride?" },
    { id: "t6", cat: "transport", he: "עצרו כאן, בבקשה", en: "Stop here, please" },
    // feelings
    { id: "f1", cat: "feelings", he: "אני שמח/ה", en: "I am happy" },
    { id: "f2", cat: "feelings", he: "אני עייף/ה", en: "I am tired" },
    { id: "f3", cat: "feelings", he: "אני רעב/ה", en: "I am hungry" },
    { id: "f4", cat: "feelings", he: "אני צמא/ה. אפשר מים?", en: "I am thirsty. Water please?" },
    { id: "f5", cat: "feelings", he: "איפה השירותים?", en: "Where is the bathroom?" },
    { id: "f6", cat: "feelings", he: "אני צריך/ה הפסקה", en: "I need a break" }
  ];

  /* Small verified set of common Arabic phrases (text + speech only). */
  var ARABIC_PHRASES = [
    { id: "a1", ar: "مرحبا", he: "שלום", en: "Hello" },
    { id: "a2", ar: "شكرا جزيلا", he: "תודה רבה", en: "Thank you very much" },
    { id: "a3", ar: "أنا لا أسمع، من فضلك اكتب لي", he: "אני לא שומע/ת, בבקשה כתבו לי", en: "I am deaf, please write to me" },
    { id: "a4", ar: "أنا بحاجة إلى مساعدة", he: "אני צריך/ה עזרה", en: "I need help" },
    { id: "a5", ar: "كم السعر؟", he: "כמה זה עולה?", en: "How much does it cost?" },
    { id: "a6", ar: "أين الحمام؟", he: "איפה השירותים?", en: "Where is the bathroom?" },
    { id: "a7", ar: "اتصل بالإسعاف من فضلك", he: "בבקשה התקשרו לאמבולנס", en: "Please call an ambulance" },
    { id: "a8", ar: "لم أفهم، مرة أخرى من فضلك", he: "לא הבנתי, שוב בבקשה", en: "I did not understand, again please" }
  ];

  var data = { CATEGORIES: CATEGORIES, PHRASES: PHRASES, ARABIC_PHRASES: ARABIC_PHRASES };
  root.SignBridgeData = data;
  if (typeof module !== "undefined" && module.exports) module.exports = data;
})(typeof window !== "undefined" ? window : globalThis);
