"use strict";
/* SignBridge v2.1.0 — text/speech/captions bridge, two-hand camera
   recognition: 39 built-in gestures (19 static + 20 motion) plus teachable template matching
   for any of the 962 ISL signs (user records samples on-device).
   Full automatic ISL recognition still needs a trained model. */
var DATA = window.SignBridgeData;
var SIGNS = window.SignBridgeSigns;
var CORE = window.SignBridgeCore;

var STR = {
  he: {
    tagline: "גשר תקשורת בין חירשים לשומעים",
    speakIntro: "לחצו על משפט — הוא יופיע בגדול וייאמר בקול.",
    typeAnything: "כתבו כל דבר", typePlaceholder: "כתבו כאן...",
    showAndSpeak: "הצג ואמור בקול", savePhrase: "שמור משפט", myPhrases: "המשפטים שלי",
    getAttention: "למשוך תשומת לב", attentionHelp: "הבהוב מסך ורטט, כדי שמישהו ישים לב אליכם.",
    flashAndVibrate: "הבהב ורטט",
    listenIntro: "האדם השומע מדבר — המילים מופיעות בגדול.",
    captionEmpty: "הכתוביות יופיעו כאן",
    typeInstead: "או הקלידו כאן", typeHere: "הקלידו כאן...", add: "הוסף",
    captionHistory: "מה נאמר", clear: "נקה",
    chatIntro: "כל השיחה במקום אחד, משני הצדדים.",
    chatEmpty: "עדיין אין שיחה. בחרו למעלה ״אני מדבר״ או ״כתוביות״.",
    clearConversation: "נקה שיחה",
    speakAloud: "אמור בקול", callContact: "התקשר לאיש הקשר", flashingBorder: "מסגרת מהבהבת",
    myDetails: "הפרטים שלי", myName: "השם שלי", contactName: "איש קשר לחירום",
    contactPhone: "טלפון של איש הקשר", note: "הערה חשובה (למשל אלרגיה)",
    save: "שמור", storedLocally: "הפרטים נשמרים רק במכשיר הזה.",
    honestTitle: "בכנות, מה האפליקציה עושה",
    honestBody: "זו גשר של טקסט, קול וכתוביות, עם מצלמה לצילום והקלטת סימנים, וסימנים אמיתיים בשפת הסימנים הישראלית ממאגר ISL-LEX של אוניברסיטת חיפה, עם קישור לסרטון של כל סימן. המצלמה עוקבת אחרי שתי הידיים, מזהה 39 מחוות מובנות (19 קבועות ו-20 בתנועה) ועוד כל סימן שמלמדים אותה, והאווטאר מתרגם דיבור וטקסט לסימנים מתוך מאגר 962 הסימנים, בצורה מסוגננת לתרגול. משפטים מלאים בשפת הסימנים הישראלית עדיין צריכים מודל מאומן בשס״י. לא המצאנו סימנים.",
    cameraIntro: "הפעילו זיהוי סימנים, הראו יד אחת או שתי ידיים למצלמה, והמילה תופיע ותיאמר בקול.",
    guideLabel: "פנים וידיים בתוך המסגרת",
    cameraOff: "המצלמה כבויה",
    cameraPrivacy: "הווידאו נשאר במכשיר הזה. שום דבר לא נשלח ולא נשמר בשרת.",
    motionDetected: "זוהתה תנועה",
    cameraErrorTitle: "המצלמה לא נפתחה",
    tryAgain: "נסו שוב",
    motionToggle: "הבהוב כשיש תנועה במסגרת (ניסיוני)",
    yourPhoto: "התמונה שלכם", yourClip: "הסרטון שלכם",
    share: "שתף", download: "הורד", deleteItem: "מחק",
    framingTipsTitle: "איך למסגר סימן טוב",
    tipLight: "אור טוב על הפנים והידיים, לא חלון מאחוריכם.",
    tipFrame: "הפנים והידיים בתוך המסגרת, מהמותניים ומעלה.",
    tipStill: "החזיקו את הטלפון יציב, או הניחו אותו על שולחן.",
    tipSlow: "סמנו לאט וברור. סרטון של עד 10 שניות מספיק למשפט.",
    gestureTitle: "זיהוי סימנים",
    gestureIntro: "המצלמה עוקבת אחרי שתי הידיים בתנועה ומזהה 39 מחוות מובנות: 19 קבועות ועוד 20 בתנועה, ועוד כל סימן שתלמדו אותה למטה. המילה תופיע בגדול, תיאמר בקול ותיכנס לשיחה.",
    gestureOn: "הפעל זיהוי סימנים", gestureOff: "עצור זיהוי",
    gestureMute: "בלי קול (רק להציג)",
    gestureLoading: "טוען את מודל הזיהוי... בפעם הראשונה זה יכול לקחת כמה שניות.",
    gestureReady: "הזיהוי פועל. הראו יד אחת או שתי ידיים למצלמה.",
    gestureShowHand: "הראו ידיים למצלמה",
    gestureHold: "מחזיקים...",
    gestureConfirmed: "זוהה ונוסף לשיחה:",
    gestureLoadFailed: "מודל הזיהוי לא נטען. בדקו חיבור לאינטרנט ונסו שוב. שאר האפליקציה עובדת כרגיל.",
    gestureGuideTitle: "נסו את 39 המחוות",
    staticGuideTitle: "מחוות קבועות (19)", dynamicGuideTitle: "מחוות בתנועה (20)",
    motionSeeing: "רואה תנועה...",
    frameDark: "חשוך מדי — הוסיפו אור על הידיים", frameNoHands: "לא רואה ידיים — הרימו ידיים למסגרת",
    frameTooClose: "קרוב מדי — התרחקו קצת", frameTooFar: "רחוק מדי — קרבו את הידיים",
    frameEdge: "ידיים מחוץ למסגרת — מרכזו אותן", frameGood: "מסגור טוב",
    sensitivityTitle: "רגישות זיהוי", sensitivityNormal: "רגיל", sensitivityHigh: "רגיש (תנועות קטנות)",
    testModeTitle: "מצב בדיקה — ציונים חיים", testModeHint: "הפעילו וסמנו: תראו מה המצלמה רואה ולמה סימן לא נתפס. צלמו מסך אם משהו לא עובד.",
    gestureHonest: "המצלמה מכירה 39 מחוות מובנות (19 קבועות ו-20 בתנועה) ועוד כל אחד מ-962 הסימנים שתלמדו אותה. זיהוי אוטומטי של כל שפת הסימנים הישראלית עדיין צריך מודל מאומן. הווידאו והדוגמאות נשארים במכשיר.",
    gestureConfidence: "ביטחון",
    handsNone: "לא נראות ידיים", handsOne: "יד אחת", handsTwo: "שתי ידיים",
    gestureUnsure: "לא בטוח — נסו שוב לאט וברור",
    gestureCandidates: "אולי התכוונתם ל:",
    teachTitle: "למדו את המצלמה",
    teachIntro: "בחרו כל סימן מתוך 962 הסימנים, צפו בסרטון, וסמנו אותו למצלמה 2–3 פעמים. אחר כך המצלמה תזהה את הסימן שלכם, עם יד אחת או שתי ידיים. הדוגמאות נשמרות רק במכשיר הזה.",
    teachSeedTitle: "התחילו עם אלה", teachSearchLabel: "חפשו סימן ללמד",
    teachTrainedTitle: "סימנים שהמצלמה מכירה", teachClearAll: "מחקו את כל הדוגמאות",
    teachHonest: "המצלמה מכירה 39 מחוות מובנות ועוד כל סימן שתלמדו אותה. זיהוי אוטומטי של כל שפת הסימנים הישראלית עדיין צריך מודל מאומן.",
    teachCountPrefix: "המצלמה מכירה: 39 מחוות מובנות +",
    teachCountSuffix: "סימנים שלימדתם",
    teachRecord: "הקליטו דוגמה", teachCancel: "בטל", teachDelete: "מחק", teachRerecord: "למדו שוב",
    teachSamples: "דוגמאות", teachNeedMore: "עוד דוגמה אחת לפחות וזה יעבוד טוב יותר.",
    teachReady: "המצלמה מכירה את הסימן הזה. נסו לסמן אותו עכשיו.",
    teachCountdown: "התכוננו... סמנו בעוד",
    teachCapturing: "מקליט את הסימן... סמנו עכשיו",
    teachSaved: "הדוגמה נשמרה במכשיר.",
    teachRejected: "לא ראיתי ידיים מספיק זמן. נסו שוב, עם הידיים בתוך המסגרת.",
    teachRejectedTwoHands: "הסימן הזה צריך שתי ידיים. נסו שוב עם שתי הידיים בתוך המסגרת כל הזמן.",
    teachDuration: "אורך הקלטה", teachDurationShort: "רגיל (2.2 שניות)", teachDurationLong: "סימן בתנועה (3.5 שניות)",
    teachNeedRecognition: "מפעיל זיהוי ומצלמה... אחר כך לחצו הקליטו דוגמה.",
    teachNoneTrained: "עדיין לא לימדתם סימנים. בחרו סימן למעלה והקליטו 2–3 דוגמאות.",
    teachThisSign: "למדו את המצלמה",
    navCamera: "מצלמה",
    startCamera: "הפעל מצלמה", stopCamera: "עצור מצלמה",
    flipCamera: "הפוך מצלמה", takePhoto: "צלם תמונה",
    recordClip: "הקלט סרטון", stopRecording: "עצור הקלטה",
    cameraStarting: "פותח מצלמה...",
    cameraOn: "המצלמה פועלת. מסגרו פנים וידיים, ואז צלמו או הקליטו.",
    cameraStopped: "המצלמה עצרה.",
    photoTaken: "התמונה מוכנה למטה. אפשר לשתף או להוריד.",
    recordingNow: "מקליט... סמנו עכשיו",
    clipReady: "הסרטון מוכן למטה. אפשר לצפות, לשתף או להוריד.",
    recorderUnsupported: "הדפדפן הזה לא יכול להקליט סרטון כאן. אפשר עדיין לצלם תמונה, או להקליט באפליקציית המצלמה של הטלפון.",
    shareUnsupported: "שיתוף לא נתמך כאן. הורידו את הקובץ ושלחו אותו משם.",
    camErrDenied: "אין הרשאה למצלמה. בהגדרות הדפדפן או הטלפון, אפשרו מצלמה לאתר הזה ונסו שוב.",
    camErrNoCamera: "לא נמצאה מצלמה במכשיר הזה.",
    camErrBusy: "המצלמה עסוקה באפליקציה אחרת. סגרו אותה ונסו שוב.",
    camErrInsecure: "המצלמה עובדת רק בחיבור מאובטח (https). פתחו את האתר מהקישור הרשמי.",
    camErrUnsupported: "הדפדפן הזה לא תומך במצלמה כאן. נסו דפדפן מעודכן.",
    camErrUnknown: "משהו השתבש בפתיחת המצלמה. נסו שוב.",
    commonPhrases: "משפטים נפוצים", searchPhrases: "חפשו משפט...",
    arabicPhrases: "משפטים בערבית", arabicHelp: "סט קטן של משפטים נפוצים. לחצו כדי להציג בגדול ולומר בקול.",
    speakAgain: "אמור שוב", close: "סגור",
    navSpeak: "אני מדבר", navListen: "כתוביות", navChat: "שיחה", navEmergency: "חירום", emergencyCardLink: "כרטיס חירום", navLearn: "ללמוד",
    startMic: "התחל להקשיב", stopMic: "עצור",
    micUnsupported: "הדפדפן הזה לא תומך בהקשבה למיקרופון. אפשר להקליד במקום, למטה. ב-iPhone, הכתוביות החיות של Apple בהגדרות הנגישות עובדות טוב יותר.",
    micListening: "מקשיב... דברו עכשיו", micStopped: "ההקשבה עצרה.",
    micDenied: "אין הרשאה למיקרופון. אפשר להקליד במקום, למטה.",
    micError: "ההקשבה נכשלה. נסו שוב או הקלידו למטה.",
    saved: "נשמר במכשיר הזה.", phraseSaved: "המשפט נשמר.",
    attentionDone: "המסך הבהב. אם המכשיר תומך, הוא גם רטט.",
    whoDeaf: "אני", whoHearing: "הצד השני",
    deletePhrase: "מחק משפט", noResults: "לא נמצאו משפטים.",
    signsTitle: "סימנים בשפת הסימנים הישראלית",
    signsIntro: "962 סימנים בשפת הסימנים הישראלית. חפשו מילה או בחרו קטגוריה. בכל כרטיס: איך עושים את הסימן, וקישור לסרטון אמיתי. התיאור הוא סיכום קצר — צפו בסרטון כדי ללמוד נכון.",
    searchSigns: "חפשו סימן...",
    signsSource: "מקור הסימנים והסרטונים: ISL-LEX, אוניברסיטת חיפה (CC BY-NC 4.0). הסרטונים נפתחים באתר המקור.",
    watchSign: "צפו בסימן", practiseCamera: "תרגלו עם המצלמה",
    islBadge: "שס״י · ISL", aslBadge: "ASL",
    noSigns: "לא נמצאו סימנים.", signsShown: "מוצגים", signsOf: "מתוך", showMoreSigns: "הצג עוד סימנים",
    practiceTitle: "תרגול סימנים",
    practiceIntro: "קראו את התיאור ובחרו את המילה הנכונה. או נסו לסמן בעצמכם ואז גלו.",
    practiceScore: "נקודות", practiceStreak: "רצף", practiceBest: "שיא",
    practiceQuestion: "איזו מילה הסימן הזה?",
    practiceCorrect: "נכון! כל הכבוד.", practiceWrong: "לא בדיוק. התשובה הנכונה:",
    practiceNext: "הסימן הבא", practiceReveal: "גלו את התשובה",
    practiceFlash: "כרטיס תרגול: נסו לסמן את המילה, ואז גלו את התיאור.",
    practiceModeQuiz: "חידון", practiceModeFlash: "כרטיסים",
    practiseSignNow: "מתרגלים את הסימן:",
    navAvatar: "אווטאר", navLibrary: "ספריה",
    libraryTitle: "ספריית הסימנים · 962 סימנים",
    libraryIntro: "ספריית הסימנים: כל 962 הסימנים בשפת הסימנים הישראלית במקום אחד.",
    avatarSignThis: "האווטאר יסמן",
    goAvatar: "רובוט שמסמן: דברו והוא יתרגם לשפת סימנים",
    avatarTitle: "רובוט מסמן",
    avatarIntro: "דברו או הקלידו משפט — הרובוט יסמן אותו בשפת הסימנים הישראלית, סימן אחרי סימן.",
    avatarPlaceholder: "כתבו משפט, למשל: שלום תודה",
    avatarTranslate: "תרגם וסמן",
    avatarTalk: "דברו אל האווטאר", avatarStopTalk: "עצור",
    avatarPlay: "נגן", avatarPause: "השהה", avatarReplay: "נגן שוב",
    avatarSlow: "איטי", avatarNormal: "רגיל",
    avatarPrev: "הקודם", avatarNext: "הבא",
    avatarQuick: "נסו משפט",
    avatarNoSign: "אין סימן עדיין",
    avatarCoverage: "מילים עם סימן:",
    avatarUnknownNote: "למילים באדום אין עדיין סימן במאגר של 962 הסימנים. האווטאר מדלג עליהן.",
    avatarEmpty: "כתבו או אמרו משפט, והאווטאר יסמן אותו.",
    avatarListening: "מקשיב... דברו עכשיו",
    avatarMicUnsupported: "הדפדפן הזה לא תומך בהקשבה למיקרופון. הקלידו את המשפט במקום.",
    avatarMicDenied: "אין הרשאה למיקרופון. הקלידו את המשפט במקום.",
    avatarMicError: "ההקשבה נכשלה. נסו שוב או הקלידו.",
    watchRealSign: "צפו בסימן האמיתי",
    avatarHonest: "אווטאר מסוגנן לתרגול ולמידה, לפי 962 סימנים מ-ISL-LEX. הסימון האמיתי הוא הסרטון, או אדם חירש."
  },
  en: {
    tagline: "A bridge between deaf and hearing people",
    speakIntro: "Tap a phrase — it shows huge and speaks aloud.",
    typeAnything: "Type anything", typePlaceholder: "Type here...",
    showAndSpeak: "Show & speak", savePhrase: "Save phrase", myPhrases: "My phrases",
    getAttention: "Get attention", attentionHelp: "Flash the screen and vibrate, so someone notices you.",
    flashAndVibrate: "Flash & vibrate",
    listenIntro: "The hearing person speaks — words appear huge.",
    captionEmpty: "Captions will appear here",
    typeInstead: "Or type here", typeHere: "Type here...", add: "Add",
    captionHistory: "What was said", clear: "Clear",
    chatIntro: "The whole conversation in one place, both sides.",
    chatEmpty: "No conversation yet. Start in “I speak” or “Captions”.",
    clearConversation: "Clear conversation",
    speakAloud: "Speak aloud", callContact: "Call contact", flashingBorder: "Flashing border",
    myDetails: "My details", myName: "My name", contactName: "Emergency contact",
    contactPhone: "Contact phone", note: "Important note (e.g. allergy)",
    save: "Save", storedLocally: "Details are stored only on this device.",
    honestTitle: "Honestly, what this app does",
    honestBody: "This is a bridge of text, speech and captions, with a camera for sign photos and clips, and real Israeli Sign Language signs from the University of Haifa ISL-LEX database, each linked to its source video. The camera tracks both hands, recognises 39 built-in gestures (19 static, 20 motion) plus any sign you teach it, and the avatar translates speech and text into signs from the 962-sign vocabulary as a stylised practice approximation. Full Israeli Sign Language sentences still need a trained ISL model. We did not invent signs.",
    cameraIntro: "Turn on sign recognition, show one or two hands to the camera, and the word appears and speaks aloud.",
    guideLabel: "Face and hands inside the frame",
    cameraOff: "Camera is off",
    cameraPrivacy: "Video stays on this device. Nothing is uploaded or stored on a server.",
    motionDetected: "Movement detected",
    cameraErrorTitle: "Camera did not open",
    tryAgain: "Try again",
    motionToggle: "Flash when there is movement in frame (experimental)",
    yourPhoto: "Your photo", yourClip: "Your clip",
    share: "Share", download: "Download", deleteItem: "Delete",
    framingTipsTitle: "How to frame a sign well",
    tipLight: "Good light on your face and hands, no window behind you.",
    tipFrame: "Face and hands inside the frame, from the waist up.",
    tipStill: "Hold the phone steady, or rest it on a table.",
    tipSlow: "Sign slowly and clearly. A clip of up to 10 seconds fits a sentence.",
    gestureTitle: "Sign recognition",
    gestureIntro: "The camera tracks both hands in motion and recognises 39 built-in gestures: 19 static plus 20 motion gestures, plus any sign you teach it below. The word shows huge, speaks aloud and joins the conversation.",
    gestureOn: "Turn on sign recognition", gestureOff: "Stop recognition",
    gestureMute: "No voice (show only)",
    gestureLoading: "Loading the recognition model... first time can take a few seconds.",
    gestureReady: "Recognition is on. Show one or two hands to the camera.",
    gestureShowHand: "Show your hands to the camera",
    gestureHold: "Hold it...",
    gestureConfirmed: "Recognised and added to the conversation:",
    gestureLoadFailed: "The recognition model did not load. Check your internet connection and try again. The rest of the app works as usual.",
    gestureGuideTitle: "Try the 39 gestures",
    staticGuideTitle: "Static gestures (19)", dynamicGuideTitle: "Motion gestures (20)",
    motionSeeing: "Seeing movement...",
    frameDark: "Too dark — add light on your hands", frameNoHands: "No hands seen — raise your hands into frame",
    frameTooClose: "Too close — move back a little", frameTooFar: "Too far — bring your hands closer",
    frameEdge: "Hands leaving the frame — centre them", frameGood: "Good framing",
    sensitivityTitle: "Recognition sensitivity", sensitivityNormal: "Normal", sensitivityHigh: "Sensitive (small movements)",
    testModeTitle: "Test mode — live scores", testModeHint: "Turn on and sign: see what the camera sees and why a sign did not trigger. Screenshot it if something fails.",
    gestureHonest: "The camera knows 39 built-in gestures (19 static, 20 motion) plus any of the 962 signs you teach it. Automatic recognition of all Israeli Sign Language still needs a trained model. Video and samples stay on this device.",
    gestureConfidence: "confidence",
    handsNone: "No hands seen", handsOne: "One hand", handsTwo: "Two hands",
    gestureUnsure: "Not sure — try again, slow and clear",
    gestureCandidates: "Maybe you meant:",
    teachTitle: "Teach the camera",
    teachIntro: "Pick any of the 962 signs, watch the video, and sign it to the camera 2-3 times. Then the camera recognises your sign, one hand or two. Samples are stored only on this device.",
    teachSeedTitle: "Start with these", teachSearchLabel: "Search a sign to teach",
    teachTrainedTitle: "Signs the camera knows", teachClearAll: "Delete all samples",
    teachHonest: "The camera knows 39 built-in gestures plus any sign you teach it. Automatic recognition of all Israeli Sign Language still needs a trained model.",
    teachCountPrefix: "The camera knows: 39 built-in gestures +",
    teachCountSuffix: "signs you taught it",
    teachRecord: "Record a sample", teachCancel: "Cancel", teachDelete: "Delete", teachRerecord: "Teach again",
    teachSamples: "samples", teachNeedMore: "One more sample at least and it will work better.",
    teachReady: "The camera knows this sign. Try signing it now.",
    teachCountdown: "Get ready... sign in",
    teachCapturing: "Recording the sign... sign now",
    teachSaved: "Sample saved on this device.",
    teachRejected: "I did not see hands long enough. Try again with hands inside the frame.",
    teachRejectedTwoHands: "This sign needs two hands. Try again with both hands inside the frame the whole time.",
    teachDuration: "Recording length", teachDurationShort: "Normal (2.2 seconds)", teachDurationLong: "Motion sign (3.5 seconds)",
    teachNeedRecognition: "Turning on recognition and camera... then tap Record a sample.",
    teachNoneTrained: "No taught signs yet. Pick a sign above and record 2-3 samples.",
    teachThisSign: "Teach the camera",
    navCamera: "Camera",
    startCamera: "Start camera", stopCamera: "Stop camera",
    flipCamera: "Flip camera", takePhoto: "Take photo",
    recordClip: "Record clip", stopRecording: "Stop recording",
    cameraStarting: "Opening camera...",
    cameraOn: "Camera is on. Frame your face and hands, then take a photo or record.",
    cameraStopped: "Camera stopped.",
    photoTaken: "Your photo is ready below. Share or download it.",
    recordingNow: "Recording... sign now",
    clipReady: "Your clip is ready below. Watch, share or download it.",
    recorderUnsupported: "This browser cannot record a clip here. You can still take a photo, or record with the phone camera app.",
    shareUnsupported: "Sharing is not supported here. Download the file and send it from there.",
    camErrDenied: "Camera permission denied. In your browser or phone settings, allow the camera for this site and try again.",
    camErrNoCamera: "No camera was found on this device.",
    camErrBusy: "The camera is busy in another app. Close it and try again.",
    camErrInsecure: "The camera only works on a secure connection (https). Open the site from its official link.",
    camErrUnsupported: "This browser does not support the camera here. Try an updated browser.",
    camErrUnknown: "Something went wrong opening the camera. Try again.",
    commonPhrases: "Common phrases", searchPhrases: "Search phrases...",
    arabicPhrases: "Arabic phrases", arabicHelp: "A small set of common phrases. Tap to show huge and speak aloud.",
    speakAgain: "Speak again", close: "Close",
    navSpeak: "I speak", navListen: "Captions", navChat: "Chat", navEmergency: "Emergency", emergencyCardLink: "Emergency card", navLearn: "Learn",
    startMic: "Start listening", stopMic: "Stop",
    micUnsupported: "This browser cannot listen to the microphone. Type below instead. On iPhone, Apple's Live Captions in Accessibility settings work better.",
    micListening: "Listening... speak now", micStopped: "Listening stopped.",
    micDenied: "Microphone permission denied. Type below instead.",
    micError: "Listening failed. Try again or type below.",
    saved: "Saved on this device.", phraseSaved: "Phrase saved.",
    attentionDone: "Screen flashed. If the device supports it, it also vibrated.",
    whoDeaf: "Me", whoHearing: "Other side",
    deletePhrase: "Delete phrase", noResults: "No phrases found.",
    signsTitle: "Signs in Israeli Sign Language",
    signsIntro: "962 signs in Israeli Sign Language. Search a word or pick a category. Each card: how to make the sign, and a link to a real video. The description is a short summary — watch the video to learn it properly.",
    searchSigns: "Search signs...",
    signsSource: "Signs and videos source: ISL-LEX, University of Haifa (CC BY-NC 4.0). Videos open on the source site.",
    watchSign: "Watch the sign", practiseCamera: "Practise with camera",
    islBadge: "ISL", aslBadge: "ASL",
    noSigns: "No signs found.", signsShown: "Showing", signsOf: "of", showMoreSigns: "Show more signs",
    practiceTitle: "Sign practice",
    practiceIntro: "Read the description and pick the right word. Or try signing it yourself, then reveal.",
    practiceScore: "Score", practiceStreak: "Streak", practiceBest: "Best",
    practiceQuestion: "Which word is this sign?",
    practiceCorrect: "Correct! Well done.", practiceWrong: "Not quite. The right answer:",
    practiceNext: "Next sign", practiceReveal: "Reveal the answer",
    practiceFlash: "Flashcard: try to sign the word, then reveal the description.",
    practiceModeQuiz: "Quiz", practiceModeFlash: "Flashcards",
    practiseSignNow: "Practising the sign:",
    navAvatar: "Avatar", navLibrary: "Library",
    libraryTitle: "Signs library · 962 signs",
    libraryIntro: "The signs library: all 962 Israeli Sign Language signs in one place.",
    avatarSignThis: "Avatar signs it",
    goAvatar: "Signing robot: talk and it translates to sign language",
    avatarTitle: "Signing robot",
    avatarIntro: "Speak or type a sentence — the robot signs it in Israeli Sign Language, sign by sign.",
    avatarPlaceholder: "Type a sentence, e.g. hello thank you",
    avatarTranslate: "Translate & sign",
    avatarTalk: "Talk to the avatar", avatarStopTalk: "Stop",
    avatarPlay: "Play", avatarPause: "Pause", avatarReplay: "Play again",
    avatarSlow: "Slow", avatarNormal: "Normal",
    avatarPrev: "Prev", avatarNext: "Next",
    avatarQuick: "Try a sentence",
    avatarNoSign: "No sign yet",
    avatarCoverage: "Words with a sign:",
    avatarUnknownNote: "Red words have no sign yet in the 962-sign vocabulary. The avatar skips them.",
    avatarEmpty: "Type or say a sentence and the avatar will sign it.",
    avatarListening: "Listening... speak now",
    avatarMicUnsupported: "This browser cannot listen to the microphone. Type the sentence instead.",
    avatarMicDenied: "Microphone permission denied. Type the sentence instead.",
    avatarMicError: "Listening failed. Try again or type.",
    watchRealSign: "Watch the real sign",
    avatarHonest: "A stylised avatar for practice and learning, from 962 ISL-LEX signs. Real signing is the video, or a deaf person."
  }
};

var ICONS = {
  wave: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 11V5a1.5 1.5 0 0 1 3 0v5V4a1.5 1.5 0 0 1 3 0v6V5a1.5 1.5 0 0 1 3 0v7c0 5-3 8-7 8s-6-2-7.5-6L.8 9.6C.4 8.4 1.9 7.4 3 8.2L5 10V6a1.5 1.5 0 0 1 2-1.4z" transform="translate(1.5 1) scale(.92)"/></svg>',
  bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 8h14l-1.2 12H6.2L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
  cross: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 4v16M4 12h16"/></svg>',
  alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3 2.5 20h19L12 3z"/><path d="M12 10v5M12 17.8v.2"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2V5z"/><path d="M4 19a2 2 0 0 1 2-2h14"/></svg>',
  bus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="3" width="16" height="14" rx="2"/><path d="M4 11h16M8 21l1.5-4M16 21l-1.5-4"/><circle cx="8" cy="14.5" r=".6" fill="currentColor"/><circle cx="16" cy="14.5" r=".6" fill="currentColor"/></svg>',
  heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 20.5S3.5 15 3.5 9.3A4.6 4.6 0 0 1 12 6a4.6 4.6 0 0 1 8.5 3.3c0 5.7-8.5 11.2-8.5 11.2z"/></svg>',
  speak: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 10v4h3l5 4V6l-5 4H4z"/><path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>',
  captions: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M7 12h4M7 15.5h7M14.5 12H17"/></svg>',
  chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 5h16v11H9l-5 4V5z"/></svg>',
  learn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 4 2.5 8.5 12 13l9.5-4.5L12 4z"/><path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',
  camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 8h3l2-2.5h6L17 8h3v11H4V8z"/><circle cx="12" cy="13.5" r="3.5"/></svg>',
  flip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 9a7 7 0 0 1 12-3l2 2M19 15a7 7 0 0 1-12 3l-2-2"/><path d="M19 3v5h-5M5 21v-5h5"/></svg>',
  photo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.5" fill="currentColor" stroke="none"/></svg>',
  record: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4" fill="currentColor" stroke="none"/></svg>',
  hand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 12V5.5a1.5 1.5 0 0 1 3 0V11V4a1.5 1.5 0 0 1 3 0v7V5.5a1.5 1.5 0 0 1 3 0V13c0 4.5-2.5 8-6.5 8S5 18.5 4 14.5L2.8 10c-.3-1.2 1.2-2 2.2-1.2L7 10.5V7a1.5 1.5 0 0 1 1-1.4z" transform="translate(1.5 .5) scale(.92)"/></svg>',
  avatar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2.5v3"/><circle cx="12" cy="2.5" r="1" fill="currentColor"/><rect x="4.5" y="5.5" width="15" height="11" rx="3.5"/><circle cx="9" cy="11" r="1.1" fill="currentColor" stroke="none"/><circle cx="15" cy="11" r="1.1" fill="currentColor" stroke="none"/><path d="M9.5 14.2q2.5 1.6 5 0M8 20.5h8M12 16.5v4"/></svg>',
  library: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 3.5h13.5v17H5z"/><path d="M5 3.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2M8.5 8h6M8.5 12h6"/></svg>',
  stop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><rect x="9" y="9" width="6" height="6" fill="currentColor" stroke="none"/></svg>'
};

var store = {
  get: function (key, fallback) {
    try { var v = localStorage.getItem("signbridge." + key); return v ? JSON.parse(v) : fallback; }
    catch (e) { return fallback; }
  },
  set: function (key, value) {
    try { localStorage.setItem("signbridge." + key, JSON.stringify(value)); } catch (e) {}
  }
};

var state = {
  lang: store.get("lang", "he") === "en" ? "en" : "he",
  category: "greetings",
  conversation: store.get("conversation", []),
  custom: store.get("custom", []),
  emergency: CORE.sanitizeEmergency(store.get("emergency", {})),
  captionSize: CORE.clampCaptionSize(store.get("captionSize", 34)),
  captions: [],
  bigText: "", bigLang: "he",
  listening: false,
  signCategory: "all", signLimit: 60,
  practice: CORE.sanitizePractice(store.get("signPractice", {})),
  practiceMode: "quiz",
  quiz: null, quizAnswered: false, flashSign: null, flashRevealed: false,
  avatar: {
    result: null, index: -1, playing: false, speed: 1, slow: false,
    raf: null, startedAt: 0, elapsed: 0, lastAddedText: "", listening: false
  },
  camera: {
    stream: null, facing: "user", starting: false,
    recorder: null, chunks: [], recording: false, recordTimer: null, recordStartedAt: 0,
    photoBlob: null, photoUrl: "", clipBlob: null, clipUrl: "", clipMime: "",
    motionTimer: null, prevFrame: null, lastMotionFlashAt: 0, statusKey: "",
    gesture: {
      enabled: false, loading: false, recognizer: null, loadPromise: null,
      raf: null, lastInferAt: 0, lastVideoTime: -1, generation: 0,
      stabilizer: { candidate: null, since: 0, confirmedId: null },
      currentId: null, currentScore: 0, statusKey: "", failed: false,
      handCount: 0, candidates: [], unsure: false,
      currentWord: "", currentMeaning: "", buffer: [], lastMatchAt: 0,
      motionBuffer: [], motionState: { lockedId: null, lockedAt: 0 },
      motionConfirmedId: null, moving: false,
      sensitivity: store.get("gestureSensitivity", "normal") === "high" ? "high" : "normal",
      testMode: false, debug: [], framing: "", brightness: null, lastBrightnessAt: 0,
      prevCentres: [], prevLandmarks: []
    },
    teach: {
      templates: [], selectedSignId: "", phase: "idle",
      frames: [], framesWithHands: 0, framesWithTwoHands: 0, totalFrames: 0, maxHands: 0, captureMs: 2200,
      phaseStartedAt: 0, pendingRecord: false, statusText: ""
    }
  }
};
if (!Array.isArray(state.conversation)) state.conversation = [];
if (!Array.isArray(state.custom)) state.custom = [];

function t(key) { return STR[state.lang][key] || key; }
function $(id) { return document.getElementById(id); }
function esc(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

function speak(text, lang) {
  var clean = CORE.cleanText(text);
  if (!clean || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(clean);
    u.lang = CORE.speechLangFor(lang || state.lang);
    u.rate = 0.95;
    var voices = window.speechSynthesis.getVoices() || [];
    var match = voices.filter(function (v) { return v.lang && v.lang.toLowerCase().indexOf(u.lang.slice(0, 2)) === 0; })[0];
    if (match) u.voice = match;
    window.speechSynthesis.speak(u);
  } catch (e) {}
}

function addToConversation(side, text) {
  state.conversation = CORE.addMessage(state.conversation, side, text);
  store.set("conversation", state.conversation);
  renderChat();
}

function showBig(text, lang) {
  var clean = CORE.cleanText(text);
  if (!clean) return;
  state.bigText = clean;
  state.bigLang = lang || state.lang;
  $("bigText").textContent = clean;
  $("bigOverlay").hidden = false;
  speak(clean, state.bigLang);
  addToConversation("deaf", clean);
}

/* ---------- rendering ---------- */
function renderStatic() {
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === "he" ? "rtl" : "ltr";
  document.querySelectorAll("[data-i18n]").forEach(function (el) {
    el.textContent = t(el.getAttribute("data-i18n"));
  });
  document.querySelectorAll("[data-i18n-ph]").forEach(function (el) {
    el.placeholder = t(el.getAttribute("data-i18n-ph"));
  });
  $("langToggle").textContent = state.lang === "he" ? "EN" : "עברית";
  var nav = { chat: ["chat", "navChat"], camera: ["camera", "navCamera"], avatar: ["avatar", "navAvatar"], library: ["library", "navLibrary"] };
  document.querySelectorAll(".nav-btn").forEach(function (btn) {
    var cfg = nav[btn.getAttribute("data-view")];
    btn.innerHTML = ICONS[cfg[0]] + "<span>" + esc(t(cfg[1])) + "</span>";
  });
  renderMenu();
  renderMicButton();
  renderCameraButtons();
  renderGesture();
  renderTeach();
}

function renderCategories() {
  $("categoryRow").innerHTML = DATA.CATEGORIES.map(function (c) {
    var active = c.id === state.category ? " active" : "";
    return '<button type="button" class="cat-btn' + active + '" data-cat="' + c.id + '">' +
      (ICONS[c.icon] || "") + esc(state.lang === "he" ? c.he : c.en) + "</button>";
  }).join("");
  document.querySelectorAll(".cat-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.category = btn.getAttribute("data-cat");
      renderCategories(); renderPhrases();
    });
  });
}

function phraseButton(main, sub, onClick) {
  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "phrase-btn";
  btn.innerHTML = '<span class="phrase-main">' + esc(main) + '</span>' +
    (sub ? '<span class="phrase-sub">' + esc(sub) + "</span>" : "");
  btn.addEventListener("click", onClick);
  return btn;
}

function renderPhrases() {
  var grid = $("phraseGrid");
  grid.innerHTML = "";
  CORE.phrasesForCategory(DATA, state.category).forEach(function (p) {
    var main = state.lang === "he" ? p.he : p.en;
    var sub = state.lang === "he" ? p.en : p.he;
    grid.appendChild(phraseButton(main, sub, function () { showBig(main, state.lang); }));
  });
  renderCustom();
}

function renderCustom() {
  var card = $("customCard");
  var grid = $("customGrid");
  grid.innerHTML = "";
  card.hidden = state.custom.length === 0;
  state.custom.forEach(function (text) {
    var wrap = document.createElement("div");
    wrap.className = "custom-wrap";
    wrap.appendChild(phraseButton(text, "", function () { showBig(text, state.lang); }));
    var del = document.createElement("button");
    del.type = "button"; del.className = "custom-del"; del.textContent = "×";
    del.setAttribute("aria-label", t("deletePhrase"));
    del.addEventListener("click", function () {
      state.custom = CORE.removeCustomPhrase(state.custom, text);
      store.set("custom", state.custom);
      renderCustom();
    });
    wrap.appendChild(del);
    grid.appendChild(wrap);
  });
}

function renderChat() {
  var list = $("chatList");
  list.innerHTML = state.conversation.map(function (m) {
    var who = m.side === "deaf" ? t("whoDeaf") : t("whoHearing");
    return '<div class="bubble ' + m.side + '"><span class="who">' + esc(who) + "</span>" + esc(m.text) + "</div>";
  }).join("");
  $("chatEmpty").hidden = state.conversation.length > 0;
  $("chatClear").hidden = state.conversation.length === 0;
  var cs=$("chatShare"); if(cs) cs.hidden = state.conversation.length===0;
  renderQuickReplies();
}

function renderCaptions() {
  $("captionLive").style.fontSize = state.captionSize + "px";
  $("captionHistory").innerHTML = state.captions.slice().reverse().map(function (c) {
    return "<li>" + esc(c) + "</li>";
  }).join("");
}

function setCaption(text, final) {
  var clean = CORE.cleanText(text);
  $("captionLive").textContent = clean;
  $("captionEmpty").hidden = !!clean;
  if (final && clean) {
    state.captions.push(clean);
    if (state.captions.length > 50) state.captions = state.captions.slice(-50);
    addToConversation("hearing", clean);
    renderCaptions();
  }
}

function renderEmergency() {
  var lines = CORE.emergencyLines(state.emergency, state.lang);
  $("emergencyLines").innerHTML = lines.map(function (line, i) {
    var html = esc(line);
    if (state.emergency.phone) {
      html = html.replace(esc(state.emergency.phone), '<bdi dir="ltr">' + esc(state.emergency.phone) + "</bdi>");
    }
    return '<div class="em-line' + (i > 1 ? " small" : "") + '">' + html + "</div>";
  }).join("");
  var call = $("emergencyCall");
  if (state.emergency.phone) {
    call.hidden = false;
    call.href = "tel:" + state.emergency.phone;
  } else {
    call.hidden = true;
  }
  $("emName").value = state.emergency.name;
  $("emContact").value = state.emergency.contactName;
  $("emPhone").value = state.emergency.phone;
  $("emNote").value = state.emergency.note;
}

function renderLearn() {
  var q = CORE.cleanText($("learnSearch").value).toLowerCase();
  var html = "";
  DATA.CATEGORIES.forEach(function (c) {
    var items = CORE.phrasesForCategory(DATA, c.id).filter(function (p) {
      return !q || p.he.toLowerCase().indexOf(q) >= 0 || p.en.toLowerCase().indexOf(q) >= 0;
    });
    if (!items.length) return;
    html += '<div class="learn-group"><h3>' + esc(state.lang === "he" ? c.he : c.en) + "</h3>";
    items.forEach(function (p) {
      var main = state.lang === "he" ? p.he : p.en;
      var sub = state.lang === "he" ? p.en : p.he;
      html += '<div class="learn-item" data-phrase="' + esc(main) + '"><div><div class="learn-he">' +
        esc(main) + '</div><div class="learn-en">' + esc(sub) + '</div></div>' +
        '<span class="learn-speak">' + ICONS.speak + "</span></div>";
    });
    html += "</div>";
  });
  $("learnList").innerHTML = html || '<p class="muted">' + esc(t("noResults")) + "</p>";
  document.querySelectorAll(".learn-item").forEach(function (el) {
    el.addEventListener("click", function () { showBig(el.getAttribute("data-phrase"), state.lang); });
  });

  var ar = $("arabicList");
  ar.innerHTML = "";
  DATA.ARABIC_PHRASES.forEach(function (p) {
    ar.appendChild(phraseButton(p.ar, state.lang === "he" ? p.he : p.en, function () { showBig(p.ar, "ar"); }));
  });
}

/* ---------- signs (ISL, from ISL-LEX) ---------- */
function signWord(sign) { return state.lang === "he" ? sign.he : sign.en; }
function signSub(sign) { return state.lang === "he" ? sign.en : sign.he; }
function signDesc(sign) { return state.lang === "he" ? sign.descHe : sign.descEn; }

function renderSignCategories() {
  var cats = [{ id: "all", he: "הכול", en: "All" }].concat(SIGNS.SIGN_CATEGORIES);
  $("signCategoryRow").innerHTML = cats.map(function (c) {
    var active = c.id === state.signCategory ? " active" : "";
    return '<button type="button" class="cat-btn' + active + '" data-signcat="' + c.id + '">' +
      esc(state.lang === "he" ? c.he : c.en) + "</button>";
  }).join("");
  document.querySelectorAll("[data-signcat]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.signCategory = btn.getAttribute("data-signcat");
      state.signLimit = 60;
      renderSignCategories(); renderSigns();
    });
  });
}

function renderSigns() {
  var list = CORE.searchSigns(SIGNS, $("signSearch").value, state.signCategory);
  if (!list.length) {
    $("signList").innerHTML = '<p class="muted">' + esc(t("noSigns")) + "</p>";
    return;
  }
  /* 962 signs: render in pages so an iPhone never builds 962 cards. */
  var shown = list.slice(0, state.signLimit || 60);
  var countHtml = '<p class="muted sign-count">' + esc(t("signsShown")) + " " + shown.length +
    " " + esc(t("signsOf")) + " " + list.length + "</p>";
  $("signList").innerHTML = countHtml + shown.map(function (sign) {
    var badge = sign.lang === "ISL" ? t("islBadge") : t("aslBadge");
    return '<article class="sign-card">' +
      '<div class="sign-head"><span class="sign-word">' + esc(signWord(sign)) + "</span>" +
      '<span class="sign-sub">' + esc(signSub(sign)) + "</span>" +
      '<span class="sign-badge">' + esc(badge) + "</span></div>" +
      '<p class="sign-desc">' + esc(signDesc(sign)) + "</p>" +
      '<div class="row sign-actions">' +
      '<a class="btn primary" target="_blank" rel="noopener" href="' + esc(sign.video) + '">' + esc(t("watchSign")) + "</a>" +
      '<button type="button" class="btn" data-avatar-sign="' + esc(sign.id) + '">' + esc(t("avatarSignThis")) + "</button>" +
      '<button type="button" class="btn" data-practise="' + esc(sign.id) + '">' + esc(t("practiseCamera")) + "</button>" +
      '<button type="button" class="btn" data-teach-sign="' + esc(sign.id) + '">' + esc(t("teachThisSign")) + "</button>" +
      "</div></article>";
  }).join("") + (list.length > shown.length
    ? '<button type="button" class="btn primary big" id="signMoreBtn">' + esc(t("showMoreSigns")) +
      " (" + (list.length - shown.length) + ")</button>" : "");
  var moreBtn = $("signMoreBtn");
  if (moreBtn) moreBtn.addEventListener("click", function () {
    state.signLimit = (state.signLimit || 60) + 60;
    renderSigns();
  });
  document.querySelectorAll("[data-practise]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var sign = SIGNS.SIGNS.filter(function (s) { return s.id === btn.getAttribute("data-practise"); })[0];
      var navBtn = document.querySelector('.nav-btn[data-view="camera"]');
      if (navBtn) navBtn.click();
      if (sign) $("camStatus").textContent = t("practiseSignNow") + " " + signWord(sign) + " — " + signDesc(sign);
    });
  });
  document.querySelectorAll("[data-teach-sign]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      selectTeachSign(btn.getAttribute("data-teach-sign"));
      showView("camera");
      var card = $("teachCard");
      if (card) card.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
  document.querySelectorAll("[data-avatar-sign]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var sign = SIGNS.SIGNS.filter(function (s) { return s.id === btn.getAttribute("data-avatar-sign"); })[0];
      if (!sign) return;
      showView("avatar");
      $("avatarText").value = signWord(sign);
      translateAvatar(signWord(sign), false);
    });
  });
}

function renderPracticeStats() {
  var p = state.practice;
  $("practiceStats").textContent =
    t("practiceScore") + ": " + p.score + " · " +
    t("practiceStreak") + ": " + p.streak + " · " +
    t("practiceBest") + ": " + p.best;
}

function newQuiz() {
  state.quiz = CORE.buildSignQuiz(SIGNS.SIGNS);
  state.quizAnswered = false;
}

function newFlash() {
  var list = SIGNS.SIGNS;
  state.flashSign = list[Math.floor(Math.random() * list.length)];
  state.flashRevealed = false;
}

function renderPractice() {
  renderPracticeStats();
  var box = $("practiceBox");
  var modeRow = '<div class="row practice-modes">' +
    '<button type="button" class="btn' + (state.practiceMode === "quiz" ? " primary" : "") + '" data-pmode="quiz">' + esc(t("practiceModeQuiz")) + "</button>" +
    '<button type="button" class="btn' + (state.practiceMode === "flash" ? " primary" : "") + '" data-pmode="flash">' + esc(t("practiceModeFlash")) + "</button></div>";
  var html = modeRow;
  if (state.practiceMode === "quiz") {
    if (!state.quiz) newQuiz();
    if (state.quiz) {
      html += '<p class="practice-q">' + esc(t("practiceQuestion")) + "</p>" +
        '<p class="sign-desc big-desc">' + esc(signDesc(state.quiz.sign)) + "</p>" +
        '<div class="phrase-grid">' + state.quiz.options.map(function (opt) {
          var cls = "phrase-btn";
          if (state.quizAnswered && opt.id === state.quiz.answerId) cls += " correct";
          return '<button type="button" class="' + cls + '" data-answer="' + esc(opt.id) + '">' +
            '<span class="phrase-main">' + esc(signWord(opt)) + "</span></button>";
        }).join("") + "</div>" +
        '<p id="practiceFeedback" class="status" role="status"></p>' +
        (state.quizAnswered
          ? '<div class="row"><a class="btn" target="_blank" rel="noopener" href="' + esc(state.quiz.sign.video) + '">' + esc(t("watchSign")) + "</a>" +
            '<button type="button" class="btn primary big" id="practiceNextBtn">' + esc(t("practiceNext")) + "</button></div>"
          : "");
    }
  } else {
    if (!state.flashSign) newFlash();
    if (state.flashSign) {
      html += '<p class="muted">' + esc(t("practiceFlash")) + "</p>" +
        '<div class="flash-word">' + esc(signWord(state.flashSign)) +
        ' <span class="sign-sub">' + esc(signSub(state.flashSign)) + "</span></div>" +
        (state.flashRevealed
          ? '<p class="sign-desc big-desc">' + esc(signDesc(state.flashSign)) + "</p>" +
            '<div class="row"><a class="btn" target="_blank" rel="noopener" href="' + esc(state.flashSign.video) + '">' + esc(t("watchSign")) + "</a>" +
            '<button type="button" class="btn primary big" id="practiceNextBtn">' + esc(t("practiceNext")) + "</button></div>"
          : '<button type="button" class="btn primary big" id="flashRevealBtn">' + esc(t("practiceReveal")) + "</button>");
    }
  }
  box.innerHTML = html;
  box.querySelectorAll("[data-pmode]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.practiceMode = btn.getAttribute("data-pmode");
      if (state.practiceMode === "quiz") newQuiz(); else newFlash();
      renderPractice();
    });
  });
  box.querySelectorAll("[data-answer]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (state.quizAnswered || !state.quiz) return;
      var correct = btn.getAttribute("data-answer") === state.quiz.answerId;
      state.quizAnswered = true;
      state.practice = CORE.applyPracticeAnswer(state.practice, correct);
      store.set("signPractice", state.practice);
      renderPractice();
      var fb = $("practiceFeedback");
      if (fb) {
        fb.textContent = correct
          ? t("practiceCorrect")
          : t("practiceWrong") + " " + signWord(state.quiz.sign);
      }
    });
  });
  var nextBtn = $("practiceNextBtn");
  if (nextBtn) nextBtn.addEventListener("click", function () {
    if (state.practiceMode === "quiz") newQuiz(); else newFlash();
    renderPractice();
  });
  var revealBtn = $("flashRevealBtn");
  if (revealBtn) revealBtn.addEventListener("click", function () {
    state.flashRevealed = true;
    renderPractice();
  });
}

function renderAll() {
  renderStatic(); renderCategories(); renderPhrases();
  renderChat(); renderCaptions(); renderEmergency(); renderLearn();
  renderSignCategories(); renderSigns(); renderPractice(); renderAvatarStatic();
}

/* ---------- captions / mic ---------- */
var recognition = null;
function recognitionCtor() {
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}
function renderMicButton() {
  $("micBtn").innerHTML = ICONS.mic + "<span>" + esc(state.listening ? t("stopMic") : t("startMic")) + "</span>";
}
function stopMic(message) {
  state.listening = false;
  renderMicButton();
  if (message) $("micStatus").textContent = message;
  if (recognition) { try { recognition.stop(); } catch (e) {} recognition = null; }
}
function toggleMic() {
  if (state.listening) { stopMic(t("micStopped")); return; }
  var Ctor = recognitionCtor();
  if (!Ctor) { $("micStatus").textContent = t("micUnsupported"); return; }
  recognition = new Ctor();
  recognition.lang = CORE.speechLangFor(state.lang);
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.onresult = function (event) {
    var interim = "", finalText = "";
    for (var i = event.resultIndex; i < event.results.length; i++) {
      var r = event.results[i];
      if (r.isFinal) finalText += r[0].transcript;
      else interim += r[0].transcript;
    }
    if (finalText) setCaption(finalText, true);
    else if (interim) setCaption(interim, false);
  };
  recognition.onerror = function (event) {
    if (event.error === "not-allowed" || event.error === "service-not-allowed") stopMic(t("micDenied"));
    else if (event.error === "no-speech" || event.error === "aborted") stopMic(t("micStopped"));
    else stopMic(t("micError"));
  };
  recognition.onend = function () {
    if (state.listening) stopMic(t("micStopped"));
  };
  try {
    recognition.start();
    state.listening = true;
    renderMicButton();
    $("micStatus").textContent = t("micListening");
  } catch (e) {
    stopMic(t("micError"));
  }
}

/* ---------- camera ----------
   Framing, sign photos, short sign clips, movement flash, and real
   on-device recognition of 39 built-in gestures, static and motion (below).
   Video never leaves the device. */
function setCamStatus(key) {
  state.camera.statusKey = key || "";
  $("camStatus").textContent = key ? t(key) : "";
}

function renderCameraButtons() {
  var cam = state.camera;
  var on = !!cam.stream;
  $("camPlaceholderIcon").innerHTML = ICONS.camera;
  $("camStartStop").innerHTML = ICONS.camera + "<span>" + esc(t(on ? "stopCamera" : "startCamera")) + "</span>";
  $("camFlip").innerHTML = ICONS.flip + "<span>" + esc(t("flipCamera")) + "</span>";
  $("camSnapshot").innerHTML = ICONS.photo + "<span>" + esc(t("takePhoto")) + "</span>";
  $("camRecord").innerHTML = (cam.recording ? ICONS.stop : ICONS.record) +
    "<span>" + esc(t(cam.recording ? "stopRecording" : "recordClip")) + "</span>";
  $("camFlip").hidden = !on;
  $("camSnapshot").hidden = !on;
  $("camRecord").hidden = !on;
  $("camPlaceholder").hidden = on;
  $("camGuide").hidden = !on;
  $("camVideo").hidden = !on;
  $("camVideo").classList.toggle("mirrored", cam.facing === "user");
  $("camRecBadge").hidden = !cam.recording;
  if (cam.statusKey) $("camStatus").textContent = t(cam.statusKey);
}

function showCameraError(kind) {
  var key = {
    denied: "camErrDenied", "no-camera": "camErrNoCamera", busy: "camErrBusy",
    insecure: "camErrInsecure", unsupported: "camErrUnsupported", unknown: "camErrUnknown"
  }[kind] || "camErrUnknown";
  $("camErrorText").textContent = t(key);
  $("camError").hidden = false;
  setCamStatus("");
}

function stopMotionWatch() {
  var cam = state.camera;
  if (cam.motionTimer) { clearInterval(cam.motionTimer); cam.motionTimer = null; }
  cam.prevFrame = null;
  $("camMotionBadge").hidden = true;
  $("camStage").classList.remove("motion-flash");
}

function startMotionWatch() {
  var cam = state.camera;
  stopMotionWatch();
  if (!cam.stream || !$("camMotionToggle").checked) return;
  var canvas = document.createElement("canvas");
  canvas.width = 64; canvas.height = 48;
  var ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;
  cam.motionTimer = setInterval(function () {
    var video = $("camVideo");
    if (!cam.stream || video.readyState < 2) return;
    try {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      var frame = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      if (cam.prevFrame) {
        var level = CORE.changedPixelRatio(cam.prevFrame, frame);
        var now = Date.now();
        if (CORE.motionTriggered(level) && now - cam.lastMotionFlashAt > 3000) {
          cam.lastMotionFlashAt = now;
          $("camStage").classList.add("motion-flash");
          $("camMotionBadge").hidden = false;
          if (navigator.vibrate) { try { navigator.vibrate(120); } catch (e) {} }
          setTimeout(function () {
            $("camStage").classList.remove("motion-flash");
            $("camMotionBadge").hidden = true;
          }, 900);
        }
      }
      cam.prevFrame = frame;
    } catch (e) { stopMotionWatch(); }
  }, 350);
}

/* ---------- gesture recognition (v1.3) ----------
   Real on-device recognition of 39 built-in gestures (19 static via Google's
   MediaPipe GestureRecognizer (WASM + model loaded from CDN on first
   use; inference runs on this device, video never leaves it).
   This is NOT full Israeli Sign Language recognition. */
var GESTURE_CDN = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
var GESTURE_MODEL = "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task";
var HAND_CONNECTIONS = [
  [0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],
  [9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]
];

function gestureWord(info) { return state.lang === "he" ? info.he : info.en; }
function gestureMeaning(info) { return state.lang === "he" ? info.meaningHe : info.meaningEn; }
function gestureHow(info) { return state.lang === "he" ? info.howHe : info.howEn; }

function renderGesture() {
  var g = state.camera.gesture;
  var btn = $("gestureToggle");
  if (!btn) return;
  btn.innerHTML = ICONS.hand + "<span>" + esc(t(g.enabled || g.loading ? "gestureOff" : "gestureOn")) + "</span>";
  btn.classList.toggle("primary", !g.enabled && !g.loading);
  btn.classList.toggle("warn", g.enabled || g.loading);
  $("gestureRetry").hidden = !g.failed;
  if (g.statusKey) $("gestureStatus").textContent = t(g.statusKey);
  function guideGroup(titleKey, list) {
    return '<h4 class="gesture-guide-group">' + esc(t(titleKey)) + "</h4>" +
      list.map(function (info) {
        var active = g.currentId === info.id ? " active" : "";
        return '<div class="gesture-guide-item' + active + '" data-gesture-id="' + esc(info.id) + '">' +
          '<span class="gesture-guide-word">' + esc(gestureMeaning(info)) + "</span>" +
          '<span class="gesture-guide-how">' + esc(gestureHow(info)) + "</span></div>";
      }).join("");
  }
  $("gestureGuide").innerHTML =
    guideGroup("staticGuideTitle", CORE.GESTURES) +
    guideGroup("dynamicGuideTitle", CORE.DYNAMIC_GESTURES);
  renderGestureResult();
}

function handCountText(n) {
  return t(n >= 2 ? "handsTwo" : n === 1 ? "handsOne" : "handsNone");
}
function renderGestureResult() {
  var g = state.camera.gesture;
  var banner = $("gestureBanner");
  var badge = $("handCountBadge");
  if (badge) {
    badge.hidden = !g.enabled;
    badge.textContent = handCountText(g.handCount);
    badge.classList.toggle("two", g.handCount >= 2);
  }
  $("gestureHands").textContent = g.enabled ? handCountText(g.handCount) : "";
  var frameBadge = $("framingBadge");
  if (frameBadge) {
    var frameKeys = { dark: "frameDark", "no-hands": "frameNoHands", "too-close": "frameTooClose",
      "too-far": "frameTooFar", edge: "frameEdge", good: "frameGood" };
    frameBadge.hidden = !g.enabled || !g.framing;
    frameBadge.textContent = g.framing ? t(frameKeys[g.framing] || "frameGood") : "";
    frameBadge.classList.toggle("good", g.framing === "good");
  }
  var testPanel = $("gestureTestPanel");
  if (testPanel) {
    testPanel.hidden = !g.testMode;
    if (g.testMode) {
      testPanel.innerHTML =
        '<div class="test-row"><span>' + esc(handCountText(g.handCount)) + "</span><span>" +
        esc(g.framing ? t({ dark: "frameDark", "no-hands": "frameNoHands", "too-close": "frameTooClose",
          "too-far": "frameTooFar", edge: "frameEdge", good: "frameGood" }[g.framing]) : "") + "</span></div>" +
        (g.debug.length ? g.debug.map(function (d) {
          return '<div class="test-row"><span>' + esc(d.label) + "</span><span>" +
            CORE.gestureConfidencePercent(d.score) + "%</span></div>";
        }).join("") : '<div class="test-row"><span>—</span><span>0%</span></div>');
    }
  }
  var motionBadge = $("motionLiveBadge");
  if (motionBadge) {
    motionBadge.hidden = !(g.enabled && g.moving);
    motionBadge.textContent = t("motionSeeing");
  }
  var candBox = $("gestureCandidates");
  if (g.candidates && g.candidates.length) {
    candBox.innerHTML = '<span class="gesture-candidates-title">' + esc(t("gestureCandidates")) + "</span>" +
      g.candidates.map(function (c) {
        return '<span class="gesture-candidate">' + esc(state.lang === "he" ? c.he : c.en) +
          " " + CORE.gestureConfidencePercent(c.confidence) + "%</span>";
      }).join("");
  } else candBox.innerHTML = "";
  if (g.currentWord && g.enabled) {
    $("gestureWord").textContent = g.currentWord;
    $("gestureMeaning").textContent = g.currentMeaning +
      (g.unsure ? " · " + t("gestureUnsure")
        : (g.stabilizer.confirmedId === g.currentId || g.motionConfirmedId === g.currentId) ? "" : " · " + t("gestureHold"));
    $("gestureScore").textContent = t("gestureConfidence") + " " +
      CORE.gestureConfidencePercent(g.currentScore) + "%";
    $("gestureBannerWord").textContent = g.currentWord;
    $("gestureBannerScore").textContent = CORE.gestureConfidencePercent(g.currentScore) + "%";
    banner.hidden = false;
    banner.classList.toggle("confirmed", (g.stabilizer.confirmedId === g.currentId || g.motionConfirmedId === g.currentId) && !g.unsure);
    banner.classList.toggle("unsure", !!g.unsure);
  } else {
    $("gestureWord").textContent = g.enabled ? t("gestureShowHand") : "";
    $("gestureMeaning").textContent = "";
    $("gestureScore").textContent = "";
    banner.hidden = true;
  }
  document.querySelectorAll(".gesture-guide-item").forEach(function (el) {
    el.classList.toggle("active", !!g.currentId && el.getAttribute("data-gesture-id") === g.currentId);
  });
}

function setGestureStatus(key) {
  state.camera.gesture.statusKey = key || "";
  $("gestureStatus").textContent = key ? t(key) : "";
}

function clearGestureOverlay() {
  var canvas = $("gestureCanvas");
  canvas.hidden = true;
  var ctx = canvas.getContext("2d");
  if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
}

/* Draw BOTH hands: first hand cyan, second hand amber, so Noam can
   see the camera really catches two hands at a time. */
function drawLandmarks(hands) {
  var canvas = $("gestureCanvas");
  var stage = $("camStage");
  var video = $("camVideo");
  var list = Array.isArray(hands) ? hands.filter(function (h) { return Array.isArray(h) && h.length >= 21; }) : [];
  if (!list.length || !video.videoWidth) { clearGestureOverlay(); return; }
  var w = stage.clientWidth, h = stage.clientHeight;
  if (!w || !h) return;
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  var ctx = canvas.getContext("2d");
  if (!ctx) return;
  var scale = Math.min(w / video.videoWidth, h / video.videoHeight); /* contain: whole frame visible */
  var dispW = video.videoWidth * scale, dispH = video.videoHeight * scale;
  var offX = (w - dispW) / 2, offY = (h - dispH) / 2;
  var mirrored = state.camera.facing === "user";
  function point(lm) {
    var x = offX + lm.x * dispW;
    if (mirrored) x = w - x;
    return [x, offY + lm.y * dispH];
  }
  var colours = [
    { line: "rgba(34,211,238,.95)", dot: "#a5f3fc" },
    { line: "rgba(251,191,36,.95)", dot: "#fde68a" }
  ];
  ctx.clearRect(0, 0, w, h);
  list.slice(0, 2).forEach(function (landmarks, handIndex) {
    var colour = colours[handIndex];
    ctx.strokeStyle = colour.line;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    HAND_CONNECTIONS.forEach(function (pair) {
      var a = landmarks[pair[0]], b = landmarks[pair[1]];
      if (!a || !b) return;
      var pa = point(a), pb = point(b);
      ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
    });
    ctx.fillStyle = colour.dot;
    landmarks.forEach(function (lm) {
      var pt = point(lm);
      ctx.beginPath(); ctx.arc(pt[0], pt[1], 4, 0, Math.PI * 2); ctx.fill();
    });
    var wrist = point(landmarks[0]);
    ctx.font = "900 15px -apple-system, sans-serif";
    ctx.fillStyle = colour.line;
    ctx.fillText(state.lang === "he" ? "יד " + (handIndex + 1) : "Hand " + (handIndex + 1),
      wrist[0] + 8, wrist[1] + 18);
  });
  canvas.hidden = false;
}

var brightnessCanvas = null;
function sampleBrightness(video) {
  try {
    if (!brightnessCanvas) brightnessCanvas = document.createElement("canvas");
    brightnessCanvas.width = 32; brightnessCanvas.height = 24;
    var ctx = brightnessCanvas.getContext("2d", { willReadFrequently: true });
    if (!ctx || video.readyState < 2) return null;
    ctx.drawImage(video, 0, 0, 32, 24);
    var data = ctx.getImageData(0, 0, 32, 24).data;
    var total = 0, n = 0;
    for (var i = 0; i < data.length; i += 4) {
      total += (data[i] + data[i + 1] + data[i + 2]) / 3; n++;
    }
    return n ? total / n / 255 : null;
  } catch (e) { return null; }
}

function loadGestureRecognizer() {
  var g = state.camera.gesture;
  if (g.recognizer) return Promise.resolve(g.recognizer);
  if (g.loadPromise) return g.loadPromise;
  var load = import(GESTURE_CDN + "/vision_bundle.mjs").then(function (vision) {
    return vision.FilesetResolver.forVisionTasks(GESTURE_CDN + "/wasm").then(function (fileset) {
      function create(delegate) {
        return vision.GestureRecognizer.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: GESTURE_MODEL, delegate: delegate },
          runningMode: "VIDEO",
          numHands: 2,
          minHandDetectionConfidence: 0.4,
          minHandPresenceConfidence: 0.4,
          minTrackingConfidence: 0.4,
          cannedGesturesClassifierOptions: { scoreThreshold: 0.3 }
        });
      }
      /* GPU first (fast), CPU fallback where WebGL/GPU delegate fails,
         which happens on some iPhone Safari versions. */
      return create("GPU").catch(function () { return create("CPU"); });
    });
  });
  var timeout = new Promise(function (resolve, reject) {
    setTimeout(function () { reject(new Error("gesture model load timeout")); }, 45000);
  });
  g.loadPromise = Promise.race([load, timeout]).then(function (recognizer) {
    g.recognizer = recognizer;
    g.loadPromise = null;
    return recognizer;
  }).catch(function (err) {
    g.loadPromise = null;
    throw err;
  });
  return g.loadPromise;
}

function onRecognitionConfirmed(word, meaning) {
  state.conversation = CORE.addGestureMessage(state.conversation, meaning, Date.now());
  store.set("conversation", state.conversation);
  renderChat();
  setGestureStatus("");
  $("gestureStatus").textContent = t("gestureConfirmed") + " " + meaning;
  if (!$("gestureMute").checked) speak(word, state.lang);
  if (navigator.vibrate) { try { navigator.vibrate(60); } catch (e) {} }
}

function gestureLoop() {
  var cam = state.camera;
  var g = cam.gesture;
  if (!g.enabled || !g.recognizer || !cam.stream) return;
  g.raf = requestAnimationFrame(gestureLoop);
  var now = performance.now();
  /* About 15 fps: motion signs need denser trajectories than the old
     10 fps (a 0.8s sign was only 8 frames and often missed). */
  if (now - g.lastInferAt < 66) return;
  var video = $("camVideo");
  if (video.readyState < 2 || video.currentTime === g.lastVideoTime) return;
  g.lastInferAt = now;
  g.lastVideoTime = video.currentTime;
  if (cam.recording) return; /* do not fight the recorder for CPU */
  var result;
  try {
    result = g.recognizer.recognizeForVideo(video, now);
  } catch (e) {
    stopGestureRecognition();
    g.failed = true;
    setGestureStatus("gestureLoadFailed");
    renderGesture();
    return;
  }
  var rawHands = (result && result.landmarks) || [];
  /* Stable hand identity (MediaPipe order swaps corrupt trajectories)
     + landmark smoothing to kill jitter. */
  var hands = CORE.assignHandSlots(g.prevCentres, rawHands).map(function (lm, i) {
    return CORE.smoothHandLandmarks(g.prevLandmarks[i], lm, 0.65);
  });
  g.prevLandmarks = hands;
  g.prevCentres = hands.map(function (lm) {
    return { x: (lm[0].x + lm[9].x) / 2, y: (lm[0].y + lm[9].y) / 2 };
  });
  g.handCount = Math.min(2, hands.length);
  drawLandmarks(hands);
  /* Framing feedback + brightness sample (about 2x/sec). */
  if (Date.now() - g.lastBrightnessAt > 500) {
    g.lastBrightnessAt = Date.now();
    g.brightness = sampleBrightness(video);
  }
  g.framing = CORE.framingFeedback(hands, g.brightness);
  /* Normalised two-hand frame for teachable matching + recording. */
  var teach = state.camera.teach;
  var frame = CORE.normalizeHandFrame(hands, { mirrored: cam.facing === "user" });
  g.buffer.push({ vector: frame.vector, hands: frame.hands, at: Date.now() });
  if (g.buffer.length > 54) g.buffer = g.buffer.slice(g.buffer.length - 54);
  /* Raw hand trajectories for dynamic two-hand motion gestures. */
  g.motionBuffer.push(CORE.motionFrame(hands, { mirrored: cam.facing === "user", at: Date.now() }));
  if (g.motionBuffer.length > 42) g.motionBuffer = g.motionBuffer.slice(g.motionBuffer.length - 42);
  var motionLevel = CORE.handMotionLevel(g.motionBuffer);
  g.moving = motionLevel >= (g.sensitivity === "high" ? 0.06 : 0.045);
  var dynamic = teach.phase === "capturing" || teach.phase === "countdown"
    ? null : CORE.detectMotionGesture(g.motionBuffer, { sensitivity: g.sensitivity });
  teachOnFrame(frame);

  /* Built-in gestures: canned model across BOTH hands, plus the 4
     experimental landmark handshapes checked on each hand. */
  var pickThreshold = g.sensitivity === "high" ? 0.45 : CORE.GESTURE_SCORE_THRESHOLD;
  var picked = CORE.pickGesture(result && result.gestures, pickThreshold);
  hands.slice(0, 2).forEach(function (lm) {
    var experimental = CORE.classifyHandshape(lm);
    if (experimental && (!picked || experimental.score > picked.score)) picked = experimental;
  });
  var twoHandStatic = CORE.classifyTwoHandStatic(hands);
  if (twoHandStatic && (!picked || twoHandStatic.score > picked.score)) picked = twoHandStatic;
  /* Live debug scores for test mode: nearest candidates, always. */
  g.debug = [];
  (result && result.gestures || []).forEach(function (handCats, hi) {
    (handCats || []).slice(0, 2).forEach(function (cat) {
      if (cat && cat.categoryName && cat.categoryName !== "None") {
        g.debug.push({ label: cat.categoryName + " ·" + (hi + 1), score: cat.score || 0 });
      }
    });
  });
  if (picked) g.debug.push({ label: picked.id, score: picked.score });
  if (dynamic) g.debug.push({ label: dynamic.id, score: dynamic.score });
  g.debug.sort(function (a, b) { return b.score - a.score; });
  g.debug = g.debug.slice(0, 5);

  /* Taught signs: match rolling windows (about 1.2s / 1.8s / 2.4s at
     10fps) against stored templates, evaluated about 4x per second. */
  var trainedMatch = null;
  if (teach.templates.length && teach.phase !== "capturing" && teach.phase !== "countdown" &&
      Date.now() - g.lastMatchAt >= 240 && g.buffer.length >= 10) {
    g.lastMatchAt = Date.now();
    [18, 27, 36].forEach(function (len) {
      if (g.buffer.length < Math.min(len, 18)) return;
      var windowFrames = g.buffer.slice(-len);
      var withHands = windowFrames.filter(function (f) { return f.hands > 0; }).length;
      if (withHands / windowFrames.length < 0.7) return;
      var match = CORE.matchTemplates(windowFrames.map(function (f) { return f.vector; }), teach.templates);
      if (match.best && (!trainedMatch || match.best.distance < trainedMatch.best.distance)) {
        trainedMatch = match;
      }
    });
    g.candidates = trainedMatch ? trainedMatch.candidates : [];
    g.unsure = !!(trainedMatch && trainedMatch.unsure);
  } else if (!teach.templates.length) {
    g.candidates = [];
    g.unsure = false;
  }

  /* One result flow, no fighting (CORE.recognitionPriority): a
     confident taught sign wins; a dynamic motion gesture needs real
     movement and beats static handshapes seen mid-motion; a static
     gesture confirms only when the hands are fairly still; an unsure
     taught match is shown as "not sure" instead of guessing. */
  var priority = CORE.recognitionPriority({
    trainedAccepted: !!(trainedMatch && trainedMatch.accepted),
    trainedUnsure: !!(trainedMatch && trainedMatch.unsure),
    dynamic: !!dynamic,
    staticGesture: !!picked,
    staticScore: picked ? picked.score : 0,
    moving: g.moving
  });
  var current = null;
  if (priority === "trained") {
    var sign = signById(trainedMatch.best.signId);
    current = {
      id: "trained:" + trainedMatch.best.signId,
      word: sign ? signWord(sign) : (state.lang === "he" ? trainedMatch.best.he : trainedMatch.best.en),
      meaning: sign ? signWord(sign) : (state.lang === "he" ? trainedMatch.best.he : trainedMatch.best.en),
      score: trainedMatch.best.confidence
    };
    g.unsure = false;
  } else if (priority === "dynamic" && dynamic) {
    var dinfo = CORE.dynamicGestureInfo(dynamic.id);
    if (dinfo) {
      current = { id: dinfo.id, word: gestureWord(dinfo), meaning: gestureMeaning(dinfo), score: dynamic.score };
      g.unsure = false;
    }
  } else if (priority === "static" && picked) {
    var info = CORE.gestureInfo(picked.id);
    if (info) {
      current = { id: info.id, word: gestureWord(info), meaning: gestureMeaning(info), score: picked.score };
      if (g.unsure && trainedMatch && trainedMatch.best &&
          trainedMatch.best.confidence > picked.score) {
        /* Unsure taught sign looks closer than the built-in: show the
           unsure state, do not confirm the built-in either. */
        current = {
          id: "unsure:" + trainedMatch.best.signId,
          word: state.lang === "he" ? trainedMatch.best.he : trainedMatch.best.en,
          meaning: state.lang === "he" ? trainedMatch.best.he : trainedMatch.best.en,
          score: trainedMatch.best.confidence
        };
      } else {
        g.unsure = false;
      }
    }
  } else if ((priority === "unsure" || priority === "moving") && trainedMatch && trainedMatch.unsure) {
    current = {
      id: "unsure:" + trainedMatch.best.signId,
      word: state.lang === "he" ? trainedMatch.best.he : trainedMatch.best.en,
      meaning: state.lang === "he" ? trainedMatch.best.he : trainedMatch.best.en,
      score: trainedMatch.best.confidence
    };
  }

  var confirmable = current && current.id.indexOf("unsure:") !== 0 ? current : null;
  var isDynamic = !!(confirmable && CORE.dynamicGestureInfo(confirmable.id));
  var step = CORE.nextGestureState(g.stabilizer,
    confirmable && !isDynamic ? confirmable.id : null, Date.now(),
    g.sensitivity === "high" ? 450 : CORE.GESTURE_HOLD_MS);
  g.stabilizer = step.state;
  var motionStep = CORE.nextMotionState(g.motionState,
    isDynamic ? confirmable.id : null, Date.now());
  g.motionState = motionStep.state;
  if (!isDynamic) g.motionConfirmedId = null;
  g.currentId = current ? current.id : null;
  g.currentWord = current ? current.word : "";
  g.currentMeaning = current ? current.meaning : "";
  g.currentScore = current ? current.score : 0;
  if (isDynamic && motionStep.confirmed) {
    g.motionConfirmedId = confirmable.id;
    onRecognitionConfirmed(confirmable.word, confirmable.meaning);
  } else if (step.confirmed && confirmable && !isDynamic) {
    onRecognitionConfirmed(confirmable.word, confirmable.meaning);
  }
  renderGestureResult();
}

function startGestureLoop() {
  var g = state.camera.gesture;
  if (g.raf) cancelAnimationFrame(g.raf);
  g.lastInferAt = 0;
  g.lastVideoTime = -1;
  gestureLoop();
}

function stopGestureRecognition() {
  var g = state.camera.gesture;
  g.enabled = false;
  g.loading = false;
  g.generation++;
  if (g.raf) { cancelAnimationFrame(g.raf); g.raf = null; }
  g.stabilizer = { candidate: null, since: 0, confirmedId: null };
  g.currentId = null;
  g.currentScore = 0;
  g.currentWord = "";
  g.currentMeaning = "";
  g.handCount = 0;
  g.candidates = [];
  g.unsure = false;
  g.buffer = [];
  g.motionBuffer = [];
  g.motionState = { lockedId: null, lockedAt: 0 };
  g.motionConfirmedId = null;
  g.moving = false;
  g.framing = ""; g.debug = []; g.prevCentres = []; g.prevLandmarks = [];
  cancelTeachCapture(true);
  clearGestureOverlay();
  renderGesture();
}

function enableGestureRecognition() {
  var cam = state.camera;
  var g = cam.gesture;
  if (g.enabled || g.loading) { stopGestureRecognition(); setGestureStatus(""); return; }
  g.failed = false;
  g.loading = true;
  var generation = ++g.generation;
  setGestureStatus("gestureLoading");
  renderGesture();
  /* Recognition replaces the movement flash; both would burn CPU. */
  if ($("camMotionToggle").checked) { $("camMotionToggle").checked = false; stopMotionWatch(); }
  if (!cam.stream) startCamera();
  loadGestureRecognizer().then(function () {
    if (generation !== g.generation) return; /* user turned it off meanwhile */
    g.loading = false;
    g.enabled = true;
    setGestureStatus("gestureReady");
    renderGesture();
    if (cam.stream) startGestureLoop();
    if (cam.teach.pendingRecord) {
      cam.teach.pendingRecord = false;
      startTeachCountdown();
    }
    /* If the camera is still starting, startCamera starts the loop. */
  }).catch(function () {
    if (generation !== g.generation) return;
    g.loading = false;
    g.enabled = false;
    g.failed = true;
    setGestureStatus("gestureLoadFailed");
    renderGesture();
  });
}


/* ---------- teach the camera (v1.7) ----------
   Any of the 962 library signs can be taught: pick a sign, watch its
   reference video, sign it to the camera 2-3 times. Normalised
   two-hand landmark sequences are stored on-device (IndexedDB,
   localStorage fallback) and matched live by CORE.matchTemplates.
   Nothing is uploaded. */
var TEACH_SEED_IDS = ["sign1", "sign2", "sign9", "sign8", "sign3"];
function signById(id) {
  return SIGNS.SIGNS.filter(function (x) { return x.id === id; })[0] || null;
}
function teachSamplesFor(signId) {
  return state.camera.teach.templates.filter(function (x) { return x.signId === signId; }).length;
}

var teachDbPromise = null;
function teachDb() {
  if (!("indexedDB" in window)) return Promise.reject(new Error("no indexeddb"));
  if (teachDbPromise) return teachDbPromise;
  teachDbPromise = new Promise(function (resolve, reject) {
    var req = indexedDB.open("signbridge-teach", 1);
    req.onupgradeneeded = function () {
      req.result.createObjectStore("templates", { keyPath: "id" });
    };
    req.onsuccess = function () { resolve(req.result); };
    req.onerror = function () { reject(req.error); };
  });
  return teachDbPromise;
}
function teachStoreAll() {
  return teachDb().then(function (db) {
    return new Promise(function (resolve, reject) {
      var req = db.transaction("templates", "readonly").objectStore("templates").getAll();
      req.onsuccess = function () { resolve(req.result || []); };
      req.onerror = function () { reject(req.error); };
    });
  });
}
function teachStorePut(tpl) {
  return teachDb().then(function (db) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction("templates", "readwrite");
      tx.objectStore("templates").put(tpl);
      tx.oncomplete = resolve;
      tx.onerror = function () { reject(tx.error); };
    });
  });
}
function teachStoreDeleteSign(signId) {
  return teachDb().then(function (db) {
    return new Promise(function (resolve, reject) {
      var storeObj = db.transaction("templates", "readwrite").objectStore("templates");
      var req = storeObj.getAll();
      req.onsuccess = function () {
        (req.result || []).forEach(function (tpl) {
          if (tpl.signId === signId) storeObj.delete(tpl.id);
        });
        resolve();
      };
      req.onerror = function () { reject(req.error); };
    });
  });
}
function teachStoreClear() {
  return teachDb().then(function (db) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction("templates", "readwrite");
      tx.objectStore("templates").clear();
      tx.oncomplete = resolve;
      tx.onerror = function () { reject(tx.error); };
    });
  });
}
function loadTeachTemplates() {
  teachStoreAll().then(function (rows) {
    state.camera.teach.templates = CORE.sanitizeTemplates(rows);
    renderTeach();
  }).catch(function () {
    state.camera.teach.templates = CORE.sanitizeTemplates(store.get("teachTemplates", []));
    renderTeach();
  });
}
function persistTeachTemplate(tpl) {
  teachStorePut(tpl).catch(function () {
    store.set("teachTemplates", state.camera.teach.templates);
  });
}

function renderTeach() {
  var teach = state.camera.teach;
  var countEl = $("teachCount");
  if (!countEl) return;
  var summary = CORE.trainedSignSummary(teach.templates);
  countEl.textContent = t("teachCountPrefix") + " " + summary.length + " " + t("teachCountSuffix");
  $("teachSeeds").innerHTML = TEACH_SEED_IDS.map(function (id) {
    var sign = signById(id);
    if (!sign) return "";
    var active = teach.selectedSignId === id ? " active" : "";
    var known = teachSamplesFor(id) ? " · " + teachSamplesFor(id) : "";
    return '<button type="button" class="cat-btn' + active + '" data-teach-pick="' + esc(id) + '">' +
      esc(signWord(sign)) + esc(known) + "</button>";
  }).join("");
  var query = $("teachSearch") ? $("teachSearch").value : "";
  var results = CORE.cleanText(query) ? CORE.searchSigns(SIGNS, query, "all").slice(0, 8) : [];
  $("teachResults").innerHTML = results.map(function (sign) {
    var known = teachSamplesFor(sign.id) ? " · " + teachSamplesFor(sign.id) + " " + t("teachSamples") : "";
    return '<button type="button" class="teach-result" data-teach-pick="' + esc(sign.id) + '">' +
      "<span>" + esc(signWord(sign)) + "</span>" +
      '<span class="sign-sub">' + esc(signSub(sign)) + esc(known) + "</span></button>";
  }).join("");
  var sign = signById(teach.selectedSignId);
  $("teachSelected").hidden = !sign;
  if (sign) {
    $("teachSignWord").textContent = signWord(sign);
    $("teachSignSub").textContent = signSub(sign);
    $("teachSignDesc").textContent = signDesc(sign);
    $("teachWatch").href = sign.video;
    var samples = teachSamplesFor(sign.id);
    var busy = teach.phase === "countdown" || teach.phase === "capturing";
    var durSel = $("teachDuration");
    if (durSel) {
      durSel.value = String(CORE.teachCaptureMs(teach.captureMs));
      durSel.disabled = busy;
      durSel.options[0].textContent = t("teachDurationShort");
      durSel.options[1].textContent = t("teachDurationLong");
    }
    $("teachRecord").textContent = t("teachRecord") + " (" + samples + "/3)";
    $("teachRecord").disabled = busy;
    $("teachCancel").hidden = !busy;
    if (!teach.statusText) {
      $("teachProgress").textContent = samples >= 2 ? t("teachReady")
        : samples === 1 ? t("teachNeedMore") : "";
    } else {
      $("teachProgress").textContent = teach.statusText;
    }
  }
  $("teachTrained").innerHTML = summary.length ? summary.map(function (row) {
    var rowSign = signById(row.signId);
    var word = rowSign ? signWord(rowSign) : (state.lang === "he" ? row.he : row.en);
    return '<div class="teach-trained-row">' +
      '<span class="teach-trained-word">' + esc(word) + "</span>" +
      '<span class="sign-sub">' + row.samples + " " + esc(t("teachSamples")) +
      " · " + esc(handCountText(row.handCount)) + "</span>" +
      '<button type="button" class="btn small" data-teach-again="' + esc(row.signId) + '">' + esc(t("teachRerecord")) + "</button>" +
      '<button type="button" class="btn small danger" data-teach-delete="' + esc(row.signId) + '">' + esc(t("teachDelete")) + "</button>" +
      "</div>";
  }).join("") : '<p class="muted">' + esc(t("teachNoneTrained")) + "</p>";
  $("teachClearAll").hidden = !summary.length;
  document.querySelectorAll("[data-teach-pick]").forEach(function (btn) {
    btn.addEventListener("click", function () { selectTeachSign(btn.getAttribute("data-teach-pick")); });
  });
  document.querySelectorAll("[data-teach-again]").forEach(function (btn) {
    btn.addEventListener("click", function () { selectTeachSign(btn.getAttribute("data-teach-again")); });
  });
  document.querySelectorAll("[data-teach-delete]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var signId = btn.getAttribute("data-teach-delete");
      state.camera.teach.templates = CORE.removeTemplatesForSign(state.camera.teach.templates, signId);
      teachStoreDeleteSign(signId).catch(function () {
        store.set("teachTemplates", state.camera.teach.templates);
      });
      renderTeach();
    });
  });
}

function selectTeachSign(signId) {
  var teach = state.camera.teach;
  if (!signById(signId)) return;
  cancelTeachCapture(true);
  teach.selectedSignId = signId;
  teach.phase = "selected";
  teach.statusText = "";
  renderTeach();
}

function cancelTeachCapture(silent) {
  var teach = state.camera.teach;
  if (teach.timer) { clearTimeout(teach.timer); teach.timer = null; }
  if (teach.phase === "countdown" || teach.phase === "capturing") {
    teach.phase = teach.selectedSignId ? "selected" : "idle";
    teach.frames = [];
    if (!silent) teach.statusText = "";
  }
  teach.pendingRecord = false;
}

function startTeachCountdown() {
  var teach = state.camera.teach;
  var sign = signById(teach.selectedSignId);
  if (!sign) return;
  var next = CORE.teachFlowNext({ phase: teach.phase, samples: teachSamplesFor(sign.id) }, "record");
  if (next.phase !== "countdown") teach.phase = "countdown";
  else teach.phase = next.phase;
  teach.frames = [];
  teach.framesWithHands = 0;
  teach.framesWithTwoHands = 0;
  teach.totalFrames = 0;
  teach.maxHands = 0;
  var seconds = 2;
  teach.statusText = t("teachCountdown") + " " + seconds + "...";
  renderTeach();
  var tick = function () {
    seconds--;
    if (teach.phase !== "countdown") return;
    if (seconds > 0) {
      teach.statusText = t("teachCountdown") + " " + seconds + "...";
      renderTeach();
      teach.timer = setTimeout(tick, 700);
      return;
    }
    teach.phase = CORE.teachFlowNext({ phase: "countdown", samples: 0 }, "countdown-done").phase;
    teach.statusText = t("teachCapturing");
    renderTeach();
    teach.timer = setTimeout(finishTeachCapture, CORE.teachCaptureMs(teach.captureMs));
  };
  teach.timer = setTimeout(tick, 700);
}

function teachOnFrame(frame) {
  var teach = state.camera.teach;
  if (teach.phase !== "capturing") return;
  teach.totalFrames++;
  if (frame.hands >= 2) teach.framesWithTwoHands++;
  if (frame.hands > 0) {
    teach.framesWithHands++;
    teach.maxHands = Math.max(teach.maxHands, frame.hands);
    teach.frames.push(frame.vector);
  }
}

function finishTeachCapture() {
  var teach = state.camera.teach;
  if (teach.phase !== "capturing") return;
  var sign = signById(teach.selectedSignId);
  var quality = CORE.teachSampleQuality(teach.framesWithHands, teach.totalFrames);
  var needsTwoHands = !!(sign && CORE.poseForSign(sign).hands === 2);
  var twoHandFraction = teach.totalFrames ? teach.framesWithTwoHands / teach.totalFrames : 0;
  if (!sign || !CORE.teachQualityOk({
    quality: quality, frames: teach.frames.length,
    needsTwoHands: needsTwoHands, twoHandFraction: twoHandFraction
  })) {
    teach.phase = CORE.teachFlowNext({ phase: "capturing", samples: 0 }, "capture-bad").phase;
    teach.statusText = t(needsTwoHands && twoHandFraction < 0.5 && quality >= 0.6
      ? "teachRejectedTwoHands" : "teachRejected");
    teach.frames = [];
    renderTeach();
    return;
  }
  var tpl = {
    id: sign.id + "-" + Date.now(),
    signId: sign.id, he: sign.he, en: sign.en,
    handCount: teach.maxHands >= 2 ? 2 : 1,
    createdAt: Date.now(),
    frames: CORE.resampleSequence(teach.frames, CORE.TEACH_FRAME_COUNT)
  };
  teach.templates = CORE.addTemplate(teach.templates, tpl);
  persistTeachTemplate(CORE.sanitizeTemplate(tpl));
  teach.phase = CORE.teachFlowNext({ phase: "capturing", samples: teachSamplesFor(sign.id) - 1 }, "capture-good").phase;
  var samples = teachSamplesFor(sign.id);
  teach.statusText = t("teachSaved") + " (" + samples + "/3) " +
    (samples >= 2 ? t("teachReady") : t("teachNeedMore"));
  teach.frames = [];
  if (navigator.vibrate) { try { navigator.vibrate(80); } catch (e) {} }
  renderTeach();
}

function startTeachRecord() {
  var teach = state.camera.teach;
  if (!signById(teach.selectedSignId)) return;
  if (!state.camera.gesture.enabled) {
    teach.pendingRecord = true;
    teach.statusText = t("teachNeedRecognition");
    renderTeach();
    enableGestureRecognition();
    return;
  }
  startTeachCountdown();
}

function stopRecording() {
  var cam = state.camera;
  if (cam.recordTimer) { clearInterval(cam.recordTimer); cam.recordTimer = null; }
  if (cam.recorder && cam.recorder.state !== "inactive") {
    try { cam.recorder.stop(); } catch (e) {}
  }
  cam.recording = false;
  renderCameraButtons();
}

function stopCamera(messageKey, keepGesture) {
  var cam = state.camera;
  stopMotionWatch();
  if (!keepGesture) stopGestureRecognition();
  else if (cam.gesture.raf) { cancelAnimationFrame(cam.gesture.raf); cam.gesture.raf = null; }
  if (cam.recording) stopRecording();
  if (cam.stream) {
    cam.stream.getTracks().forEach(function (track) { try { track.stop(); } catch (e) {} });
    cam.stream = null;
  }
  var video = $("camVideo");
  try { video.pause(); } catch (e) {}
  video.srcObject = null;
  renderCameraButtons();
  if (messageKey) setCamStatus(messageKey);
}

function startCamera() {
  var cam = state.camera;
  if (cam.stream || cam.starting) return;
  $("camError").hidden = true;
  var hasMedia = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  if (!hasMedia || window.isSecureContext === false) {
    showCameraError(CORE.cameraErrorKind("", window.isSecureContext, hasMedia));
    return;
  }
  cam.starting = true;
  setCamStatus("cameraStarting");
  navigator.mediaDevices.getUserMedia({
    video: {
      facingMode: { ideal: cam.facing },
      width: { ideal: 1080 },
      height: { ideal: 1440 },
      aspectRatio: { ideal: 0.75 },
      frameRate: { ideal: 30 }
    },
    audio: false
  }).then(function (stream) {
    cam.starting = false;
    cam.stream = stream;
    var video = $("camVideo");
    video.srcObject = stream;
    var playPromise = video.play();
    if (playPromise && playPromise.catch) playPromise.catch(function () {});
    renderCameraButtons();
    setCamStatus("cameraOn");
    startMotionWatch();
    if (cam.gesture.enabled && cam.gesture.recognizer) startGestureLoop();
  }).catch(function (err) {
    cam.starting = false;
    cam.stream = null;
    renderCameraButtons();
    showCameraError(CORE.cameraErrorKind(err && err.name, window.isSecureContext, true));
  });
}

function flipCamera() {
  var cam = state.camera;
  cam.facing = CORE.nextFacingMode(cam.facing);
  if (!cam.stream) { renderCameraButtons(); return; }
  var wasRecording = cam.recording;
  stopCamera("", true);
  if (wasRecording) setCamStatus("clipReady");
  startCamera();
}

function takePhoto() {
  var cam = state.camera;
  var video = $("camVideo");
  if (!cam.stream || video.readyState < 2) return;
  var dims = CORE.snapshotDimensions(video.videoWidth, video.videoHeight, 1280);
  var canvas = document.createElement("canvas");
  canvas.width = dims.width; canvas.height = dims.height;
  var ctx = canvas.getContext("2d");
  if (!ctx) return;
  /* Saved as the camera sees it (not mirrored), so the sign reads
     correctly to the person facing the signer. Preview is mirrored. */
  ctx.drawImage(video, 0, 0, dims.width, dims.height);
  var done = function (blob) {
    if (!blob) return;
    if (cam.photoUrl) URL.revokeObjectURL(cam.photoUrl);
    cam.photoBlob = blob;
    cam.photoUrl = URL.createObjectURL(blob);
    $("photoPreview").src = cam.photoUrl;
    $("photoDownload").href = cam.photoUrl;
    $("photoCard").hidden = false;
    setCamStatus("photoTaken");
    $("photoCard").scrollIntoView({ behavior: "smooth", block: "nearest" });
  };
  if (canvas.toBlob) canvas.toBlob(done, "image/jpeg", 0.9);
  else {
    try {
      var dataUrl = canvas.toDataURL("image/jpeg", 0.9);
      fetch(dataUrl).then(function (r) { return r.blob(); }).then(done).catch(function () {});
    } catch (e) {}
  }
}

function startRecording() {
  var cam = state.camera;
  if (!cam.stream || cam.recording) return;
  if (typeof MediaRecorder === "undefined") { setCamStatus("recorderUnsupported"); return; }
  var mime = CORE.pickRecorderMimeType(function (m) { return MediaRecorder.isTypeSupported(m); });
  var recorder;
  try {
    recorder = mime ? new MediaRecorder(cam.stream, { mimeType: mime }) : new MediaRecorder(cam.stream);
  } catch (e) {
    setCamStatus("recorderUnsupported");
    return;
  }
  cam.recorder = recorder;
  cam.clipMime = recorder.mimeType || mime || "";
  cam.chunks = [];
  recorder.ondataavailable = function (event) {
    if (event.data && event.data.size > 0) cam.chunks.push(event.data);
  };
  recorder.onstop = function () {
    var blob = new Blob(cam.chunks, { type: cam.clipMime || "video/webm" });
    if (cam.clipUrl) URL.revokeObjectURL(cam.clipUrl);
    cam.clipBlob = blob;
    cam.clipUrl = URL.createObjectURL(blob);
    $("clipPreview").src = cam.clipUrl;
    var ext = CORE.fileExtensionForMime(cam.clipMime);
    var download = $("clipDownload");
    download.href = cam.clipUrl;
    download.setAttribute("download", "signbridge-sign." + ext);
    $("clipCard").hidden = false;
    setCamStatus("clipReady");
    renderCameraButtons();
    $("clipCard").scrollIntoView({ behavior: "smooth", block: "nearest" });
  };
  try { recorder.start(250); } catch (e) { setCamStatus("recorderUnsupported"); return; }
  cam.recording = true;
  cam.recordStartedAt = Date.now();
  var maxSeconds = CORE.clampClipSeconds(CORE.MAX_CLIP_SECONDS);
  $("camRecTime").textContent = CORE.formatClipTime(maxSeconds);
  renderCameraButtons();
  setCamStatus("recordingNow");
  cam.recordTimer = setInterval(function () {
    var elapsed = (Date.now() - cam.recordStartedAt) / 1000;
    var left = maxSeconds - elapsed;
    $("camRecTime").textContent = CORE.formatClipTime(Math.max(0, left));
    if (left <= 0) stopRecording();
  }, 200);
}

function shareFile(blob, filename, fallbackKey) {
  if (!blob) return;
  var file = null;
  try { file = new File([blob], filename, { type: blob.type || "application/octet-stream" }); } catch (e) {}
  if (file && navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
    navigator.share({ files: [file], title: "SignBridge" }).catch(function () {});
  } else if (navigator.share && file) {
    navigator.share({ files: [file], title: "SignBridge" }).catch(function () { setCamStatus(fallbackKey); });
  } else {
    setCamStatus(fallbackKey);
  }
}

/* ---------- signing avatar (v1.4): speech/text -> ISL signs ----------
   The opposite direction: talk or type, the avatar performs the
   sentence sign by sign from the 962 verified ISL signs. Poses come
   from each sign's ISL-LEX phonology summary via CORE.avatarKeyframes.
   Stylised approximation for learning; the reference video is real. */
var AVATAR_QUICK = {
  he: ["שלום, תודה רבה", "אני אוהב אותך", "בבקשה תעזור לי", "אני רעב", "אמא, איפה המים", "ללמוד לסמן", "אני רוצה כלב", "הכלב בבית"],
  en: ["Hello, thank you", "I love you", "Please help me", "I am hungry", "Mother, where is water", "Learn to sign", "I want a dog", "The dog is at home"]
};
var avatarRecognition = null;

/* Robot avatar (v1.6): friendly modern robot, glowing visor eyes,
   antenna, segmented arms, clear robot hands for handshapes. */
function avatarHandSvg(p, shape, side) {
  var metal = "#dbe7f3", joint = "#7dd3fc", dark = "#334155";
  var fingers = "";
  function finger(dx, dy, len, tilt) {
    var x2 = p.x + dx * 1.75 + (tilt || 0), y2 = p.y + dy - len;
    var mx = p.x + dx * 1.35 + (tilt || 0) * 0.4, my = p.y + dy - len * 0.55;
    return '<path d="M' + (p.x + dx) + " " + (p.y + dy) + " L" + mx + " " + my + " L" + x2 + " " + y2 +
      '" fill="none" stroke="' + metal + '" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="' + mx + '" cy="' + my + '" r="2.6" fill="' + joint + '"/>' +
      '<circle cx="' + x2 + '" cy="' + y2 + '" r="3.4" fill="' + joint + '"/>';
  }
  if (shape === "spread") fingers = finger(-10, -6, 16) + finger(-3.5, -9, 19) + finger(3.5, -9, 18) + finger(10, -6, 15);
  else if (shape === "flat" || shape === "open") fingers = finger(-7, -8, 16) + finger(-2.5, -9, 18) + finger(2.5, -9, 17) + finger(7, -8, 14);
  else if (shape === "index") fingers = finger(0, -9, 22);
  else if (shape === "v") fingers = finger(-6, -8, 20) + finger(6, -8, 20);
  else if (shape === "thumb-pinky") {
    fingers = finger(side === "left" ? -9 : 9, -2, 6, side === "left" ? -12 : 12) +
      finger(side === "left" ? 7 : -7, -8, 18);
  } else if (shape === "pinch" || shape === "ok") fingers = finger(-5, -9, 15, 4) + finger(5, -9, 15, -4);
  else if (shape === "claw") {
    fingers = [-9, -3, 3, 9].map(function (dx) {
      return '<path d="M' + (p.x + dx) + " " + (p.y - 7) + " q" + dx + " -14 " + (dx * 2) + ' -9" fill="none" stroke="' +
        metal + '" stroke-width="7" stroke-linecap="round"/>' +
        '<circle cx="' + (p.x + dx * 2) + '" cy="' + (p.y - 16) + '" r="3.2" fill="' + joint + '"/>';
    }).join("");
  } else if (shape === "c") {
    fingers = '<path d="M' + (p.x + 10) + " " + (p.y - 14) + " a15 15 0 1 0 0 26" +
      '" fill="none" stroke="' + metal + '" stroke-width="7.5" stroke-linecap="round"/>' +
      '<circle cx="' + (p.x + 10) + '" cy="' + (p.y - 14) + '" r="3.4" fill="' + joint + '"/>' +
      '<circle cx="' + (p.x + 10) + '" cy="' + (p.y + 12) + '" r="3.4" fill="' + joint + '"/>';
  } else if (shape === "thumb-fist") fingers = finger(side === "left" ? -8 : 8, -5, 17, side === "left" ? -4 : 4);
  else if (shape === "relaxed") fingers = finger(-6, 5, -9) + finger(0, 7, -10) + finger(6, 5, -9);
  var palmW = (shape === "fist" || shape === "thumb-fist") ? 30 : 26;
  return fingers +
    '<rect x="' + (p.x - palmW / 2) + '" y="' + (p.y - 13) + '" width="' + palmW + '" height="27" rx="10" fill="' + metal +
    '" stroke="' + dark + '" stroke-width="2"/>' +
    '<circle cx="' + p.x + '" cy="' + (p.y + 1) + '" r="4.5" fill="none" stroke="' + joint + '" stroke-width="2.4"/>';
}

function avatarArmSvg(shoulder, hand, side) {
  var out = side === "left" ? -34 : 34;
  var elbow = {
    x: (shoulder.x + hand.x) / 2 + out,
    y: Math.max(shoulder.y, hand.y) + 30
  };
  if (hand.y < shoulder.y - 40) elbow.y = (shoulder.y + hand.y) / 2 + 34;
  return /* upper arm: dark shell with cyan stripe */
    '<path d="M' + shoulder.x + " " + shoulder.y + " L" + elbow.x + " " + elbow.y +
    '" stroke="#2b3d5c" stroke-width="32" stroke-linecap="round" fill="none"/>' +
    '<path d="M' + shoulder.x + " " + shoulder.y + " L" + elbow.x + " " + elbow.y +
    '" stroke="#22d3ee" stroke-width="4" stroke-linecap="round" fill="none" opacity=".55"/>' +
    /* forearm: lighter metal */
    '<path d="M' + elbow.x + " " + elbow.y + " L" + hand.x + " " + hand.y +
    '" stroke="#aebfd6" stroke-width="21" stroke-linecap="round" fill="none"/>' +
    '<path d="M' + elbow.x + " " + elbow.y + " L" + hand.x + " " + hand.y +
    '" stroke="#e2e8f0" stroke-width="7" stroke-linecap="round" fill="none" opacity=".8"/>' +
    /* elbow + wrist joints */
    '<circle cx="' + elbow.x + '" cy="' + elbow.y + '" r="11" fill="#0f172a" stroke="#22d3ee" stroke-width="3"/>' +
    '<circle cx="' + elbow.x + '" cy="' + elbow.y + '" r="3.6" fill="#22d3ee"/>' +
    '<circle cx="' + hand.x + '" cy="' + hand.y + '" r="8" fill="#0f172a" stroke="#7dd3fc" stroke-width="2.6"/>';
}

function drawAvatar(frame, now) {
  var svg = $("avatarSvg");
  if (!svg) return;
  var t = typeof now === "number" ? now : performance.now();
  var f = frame || { left: CORE.AVATAR_IDLE.left, right: CORE.AVATAR_IDLE.right, handshape: "relaxed" };
  var shapeL = f.handshape || "open";
  var shapeR = f.rightShape || shapeL;
  /* head follows the hands a little; body breathes */
  var midX = (f.left.x + f.right.x) / 2;
  var tilt = Math.max(-5, Math.min(5, (midX - 150) / 16));
  var bob = Math.sin(t / 900) * 2.2;
  var blink = (t % 3400) > 3260 ? 0.12 : 1;
  var orb = 0.55 + 0.45 * Math.sin(t / 420);
  var signing = !!frame;
  svg.innerHTML =
    '<defs>' +
    '<linearGradient id="robotShell" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#f1f5f9"/><stop offset=".55" stop-color="#cbd5e1"/><stop offset="1" stop-color="#94a9c4"/></linearGradient>' +
    '<linearGradient id="robotBody" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#2b3d5c"/><stop offset="1" stop-color="#131e33"/></linearGradient>' +
    '<radialGradient id="robotGlow" cx=".5" cy=".42" r=".75">' +
    '<stop offset="0" stop-color="#164e63"/><stop offset=".55" stop-color="#0a1626"/><stop offset="1" stop-color="#05070d"/></radialGradient>' +
    '</defs>' +
    '<rect x="0" y="0" width="300" height="340" fill="url(#robotGlow)"/>' +
    '<circle cx="150" cy="168" r="132" fill="none" stroke="#22d3ee" stroke-width="1.6" opacity=".22"/>' +
    '<circle cx="150" cy="168" r="112" fill="none" stroke="#22d3ee" stroke-width="1" opacity=".12"/>' +
    '<g transform="translate(0 ' + bob.toFixed(2) + ')">' +
    /* torso */
    '<path d="M78 340 C80 258 92 196 116 172 L184 172 C208 196 220 258 222 340 Z" fill="url(#robotBody)" stroke="#3d5878" stroke-width="2.5"/>' +
    '<path d="M104 232 h92 M112 268 h76" stroke="#22d3ee" stroke-width="4" opacity=".28" stroke-linecap="round"/>' +
    '<circle cx="150" cy="206" r="17" fill="#082f3d" stroke="#22d3ee" stroke-width="2.6"/>' +
    '<circle cx="150" cy="206" r="8" fill="#22d3ee" opacity="' + (0.65 + orb * 0.35).toFixed(2) + '"/>' +
    '<circle cx="150" cy="206" r="3.4" fill="#ecfeff"/>' +
    /* neck */
    '<rect x="137" y="132" width="26" height="30" rx="7" fill="#475569"/>' +
    '<path d="M137 142 h26 M137 151 h26" stroke="#22d3ee" stroke-width="2" opacity=".6"/>' +
    /* shoulder balls */
    '<circle cx="100" cy="188" r="17" fill="#0f172a" stroke="#22d3ee" stroke-width="3"/>' +
    '<circle cx="200" cy="188" r="17" fill="#0f172a" stroke="#22d3ee" stroke-width="3"/>' +
    '<circle cx="100" cy="188" r="5" fill="#22d3ee"/><circle cx="200" cy="188" r="5" fill="#22d3ee"/>' +
    /* head group, tilts toward the hands */
    '<g transform="rotate(' + tilt.toFixed(2) + ' 150 92)">' +
    '<path d="M150 38 V20" stroke="#94a9c4" stroke-width="5" stroke-linecap="round"/>' +
    '<circle cx="150" cy="15" r="9" fill="#22d3ee" opacity="' + (orb * 0.35).toFixed(2) + '"/>' +
    '<circle cx="150" cy="15" r="5" fill="#a5f3fc"/>' +
    '<rect x="88" y="74" width="16" height="34" rx="8" fill="#1e293b" stroke="#22d3ee" stroke-width="2.4"/>' +
    '<rect x="196" y="74" width="16" height="34" rx="8" fill="#1e293b" stroke="#22d3ee" stroke-width="2.4"/>' +
    '<circle cx="96" cy="91" r="4" fill="#22d3ee"/><circle cx="204" cy="91" r="4" fill="#22d3ee"/>' +
    '<rect x="102" y="36" width="96" height="94" rx="30" fill="url(#robotShell)" stroke="#64748b" stroke-width="2"/>' +
    '<rect x="114" y="56" width="72" height="58" rx="26" fill="#040a14" stroke="#155e75" stroke-width="2"/>' +
    '<g transform="translate(133 84) scale(1 ' + blink + ')">' +
    '<circle r="11" fill="#22d3ee" opacity=".22"/><circle r="5.6" fill="#a5f3fc"/></g>' +
    '<g transform="translate(167 84) scale(1 ' + blink + ')">' +
    '<circle r="11" fill="#22d3ee" opacity=".22"/><circle r="5.6" fill="#a5f3fc"/></g>' +
    (signing
      ? '<path d="M136 102 h6 M147 102 h6 M158 102 h6" stroke="#22d3ee" stroke-width="4" stroke-linecap="round"/>'
      : '<path d="M138 100 q12 9 24 0" stroke="#22d3ee" stroke-width="4" fill="none" stroke-linecap="round"/>') +
    '<circle cx="122" cy="98" r="5" fill="#f472b6" opacity=".4"/><circle cx="178" cy="98" r="5" fill="#f472b6" opacity=".4"/>' +
    '</g>' +
    /* arms + hands on top so signs read clearly */
    avatarArmSvg({ x: 100, y: 188 }, f.left, "left") +
    avatarArmSvg({ x: 200, y: 188 }, f.right, "right") +
    avatarHandSvg(f.left, shapeL, "left") +
    avatarHandSvg(f.right, shapeR, "right") +
    '</g>';
}

/* Idle life: blink, antenna pulse, gentle bob while the avatar tab is
   open and not signing. Stops itself when the tab is hidden. */
var avatarIdleRaf = null;
function avatarIdleTick(now) {
  avatarIdleRaf = null;
  var view = $("view-avatar");
  if (!view || !view.classList.contains("active") || document.hidden) return;
  if (!state.avatar.playing) {
    if (state.avatar.result && state.avatar.result.sequence.length) {
      var info = avatarFrameAt(state.avatar.elapsed);
      if (info) drawAvatar(info.frame, now);
    } else {
      var sway = Math.sin(now / 1100) * 3;
      drawAvatar({
        left: { x: CORE.AVATAR_IDLE.left.x, y: CORE.AVATAR_IDLE.left.y + sway },
        right: { x: CORE.AVATAR_IDLE.right.x, y: CORE.AVATAR_IDLE.right.y - sway },
        handshape: "relaxed", rightShape: "relaxed"
      }, now);
    }
  }
  avatarIdleRaf = requestAnimationFrame(avatarIdleTick);
}
function startAvatarIdle() {
  if (!avatarIdleRaf) avatarIdleRaf = requestAnimationFrame(avatarIdleTick);
}

function avatarSegments() {
  var av = state.avatar;
  if (!av.result) return [];
  return av.result.sequence.map(function (tok) {
    return { token: tok, duration: (tok.status === "sign" ? 1600 : 1100) / av.speed };
  });
}
function avatarTotalMs() {
  return avatarSegments().reduce(function (sum, s) { return sum + s.duration; }, 0);
}

function lerp(a, b, t) { return a + (b - a) * t; }
function smooth(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function lerpFrame(a, b, t) {
  return {
    left: { x: lerp(a.left.x, b.left.x, t), y: lerp(a.left.y, b.left.y, t) },
    right: { x: lerp(a.right.x, b.right.x, t), y: lerp(a.right.y, b.right.y, t) },
    handshape: t < 0.5 ? a.handshape : b.handshape,
    rightShape: t < 0.5 ? (a.rightShape || a.handshape) : (b.rightShape || b.handshape)
  };
}
var avatarLastFrame = null;

function avatarFrameAt(elapsed) {
  var segs = avatarSegments();
  if (!segs.length) return null;
  var at = Math.max(0, Math.min(elapsed, avatarTotalMs() - 1));
  var acc = 0, idx = 0, local = 0;
  for (var i = 0; i < segs.length; i++) {
    if (at < acc + segs[i].duration) { idx = i; local = (at - acc) / segs[i].duration; break; }
    acc += segs[i].duration;
    idx = i; local = 1;
  }
  var tok = segs[idx].token;
  var frame;
  if (tok.status === "sign") {
    var data = CORE.avatarKeyframes(tok.sign);
    var frames = data.frames;
    var pos = local * (frames.length - 1);
    var fi = Math.min(frames.length - 2, Math.floor(pos));
    frame = lerpFrame(frames[fi], frames[fi + 1], smooth(pos - fi));
    if (data.pose.hands === 1) frame.rightShape = "flat";
  } else {
    /* unknown word: gentle shrug, hands up, palms open */
    var lift = Math.sin(Math.min(1, local) * Math.PI) * 26;
    frame = {
      left: { x: 84, y: 216 - lift }, right: { x: 216, y: 216 - lift },
      handshape: "spread", rightShape: "spread"
    };
  }
  return { index: idx, token: tok, frame: frame, local: local };
}

function renderAvatarChips() {
  var av = state.avatar;
  var box = $("avatarChips");
  if (!av.result) { box.innerHTML = ""; $("avatarCoverage").textContent = ""; return; }
  var seqPos = -1;
  box.innerHTML = av.result.tokens.map(function (tok) {
    var cls = "avatar-chip " + tok.status;
    if (tok.status !== "skip") {
      seqPos++;
      if (seqPos === av.index) cls += " current";
    }
    var label = tok.status === "sign"
      ? (state.lang === "he" ? tok.sign.he : tok.sign.en)
      : tok.word;
    return '<span class="' + cls + '">' + esc(label) + "</span>";
  }).join("");
  var cov = t("avatarCoverage") + " " + av.result.matched + " / " + av.result.total;
  if (av.result.matched < av.result.total) cov += " — " + t("avatarUnknownNote");
  $("avatarCoverage").textContent = av.result.total ? cov : "";
}

function renderAvatarCaption(info) {
  var cap = $("avatarCaption"), prog = $("avatarProgress"), link = $("avatarVideo");
  if (!info) {
    cap.textContent = ""; cap.className = "avatar-caption";
    prog.textContent = ""; link.hidden = true;
    return;
  }
  var segs = avatarSegments();
  prog.textContent = (info.index + 1) + " / " + segs.length;
  if (info.token.status === "sign") {
    cap.className = "avatar-caption";
    cap.textContent = state.lang === "he" ? info.token.sign.he : info.token.sign.en;
    link.href = info.token.sign.video;
    link.hidden = false;
  } else {
    cap.className = "avatar-caption unknown";
    cap.textContent = t("avatarNoSign") + ": " + info.token.word;
    link.hidden = true;
  }
}

function renderAvatarButtons() {
  var av = state.avatar;
  var has = !!(av.result && av.result.sequence.length);
  var done = has && av.elapsed >= avatarTotalMs() - 5 && !av.playing;
  $("avatarPlay").textContent = av.playing ? t("avatarPause") : (done ? t("avatarReplay") : t("avatarPlay"));
  $("avatarSpeed").textContent = av.slow ? t("avatarSlow") : t("avatarNormal");
  $("avatarPrev").textContent = t("avatarPrev");
  $("avatarNext").textContent = t("avatarNext");
  $("avatarMic").innerHTML = ICONS.mic + "<span>" + esc(av.listening ? t("avatarStopTalk") : t("avatarTalk")) + "</span>";
}

function renderAvatarStatic() {
  renderAvatarButtons();
  $("avatarQuick").innerHTML = AVATAR_QUICK[state.lang].map(function (q) {
    return '<button type="button" class="cat-btn" data-quick="' + esc(q) + '">' + esc(q) + "</button>";
  }).join("");
  document.querySelectorAll("[data-quick]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      $("avatarText").value = btn.getAttribute("data-quick");
      translateAvatar(btn.getAttribute("data-quick"), true);
    });
  });
  renderAvatarChips();
  if (!state.avatar.result) {
    drawAvatar(null);
    renderAvatarCaption(null);
    if (!$("avatarStatus").textContent) $("avatarStatus").textContent = t("avatarEmpty");
  } else if (!state.avatar.playing) {
    var info = avatarFrameAt(state.avatar.elapsed);
    if (info) { drawAvatar(info.frame); renderAvatarCaption(info); }
  }
}

function avatarTick(now) {
  var av = state.avatar;
  if (!av.playing) return;
  av.elapsed = now - av.startedAt;
  var total = avatarTotalMs();
  if (av.elapsed >= total) {
    av.elapsed = total;
    av.playing = false;
    var endInfo = avatarFrameAt(total - 1);
    if (endInfo) {
      av.index = endInfo.index;
      drawAvatar(endInfo.frame);
      renderAvatarCaption(endInfo);
      renderAvatarChips();
    }
    renderAvatarButtons();
    return;
  }
  var info = avatarFrameAt(av.elapsed);
  if (info) {
    var changed = info.index !== av.index;
    av.index = info.index;
    avatarLastFrame = info.frame;
    drawAvatar(info.frame, now);
    if (changed) { renderAvatarCaption(info); renderAvatarChips(); }
  }
  av.raf = requestAnimationFrame(avatarTick);
}

function playAvatar(fromElapsed) {
  var av = state.avatar;
  if (!av.result || !av.result.sequence.length) return;
  if (typeof fromElapsed === "number") av.elapsed = fromElapsed;
  if (av.elapsed >= avatarTotalMs() - 5) av.elapsed = 0;
  av.playing = true;
  av.startedAt = performance.now() - av.elapsed;
  cancelAnimationFrame(av.raf);
  av.raf = requestAnimationFrame(avatarTick);
  renderAvatarButtons();
}
function pauseAvatar() {
  var av = state.avatar;
  if (av.playing) {
    av.elapsed = Math.min(avatarTotalMs(), performance.now() - av.startedAt);
    av.playing = false;
    cancelAnimationFrame(av.raf);
    renderAvatarButtons();
  }
}
function stepAvatar(delta) {
  var av = state.avatar;
  var segs = avatarSegments();
  if (!segs.length) return;
  pauseAvatar();
  var next = CORE.avatarStep(av.index < 0 ? 0 : av.index, delta, segs.length);
  var acc = 0;
  for (var i = 0; i < next; i++) acc += segs[i].duration;
  av.index = next;
  av.elapsed = acc + segs[next].duration * 0.45;
  var info = avatarFrameAt(av.elapsed);
  if (info) { drawAvatar(info.frame); renderAvatarCaption(info); renderAvatarChips(); }
  renderAvatarButtons();
}

function translateAvatar(text, addChat) {
  var clean = CORE.cleanText(text, 300);
  var av = state.avatar;
  if (!clean) { $("avatarStatus").textContent = t("avatarEmpty"); return; }
  av.result = CORE.parseAvatarSentence(clean, SIGNS.SIGNS);
  av.index = -1;
  av.elapsed = 0;
  $("avatarStatus").textContent = "";
  renderAvatarChips();
  if (!av.result.sequence.length) {
    drawAvatar(null);
    renderAvatarCaption(null);
    $("avatarStatus").textContent = t("avatarEmpty");
    renderAvatarButtons();
    return;
  }
  if (addChat && clean !== av.lastAddedText) {
    av.lastAddedText = clean;
    addToConversation("hearing", clean);
  }
  playAvatar(0);
}

function stopAvatarMic(message) {
  state.avatar.listening = false;
  renderAvatarButtons();
  if (message) $("avatarStatus").textContent = message;
  if (avatarRecognition) { try { avatarRecognition.stop(); } catch (e) {} avatarRecognition = null; }
}
function toggleAvatarMic() {
  var av = state.avatar;
  if (av.listening) { stopAvatarMic(""); return; }
  var Ctor = recognitionCtor();
  if (!Ctor) { $("avatarStatus").textContent = t("avatarMicUnsupported"); return; }
  avatarRecognition = new Ctor();
  avatarRecognition.lang = CORE.speechLangFor(state.lang);
  avatarRecognition.interimResults = true;
  avatarRecognition.continuous = false;
  avatarRecognition.onresult = function (event) {
    var interim = "", finalText = "";
    for (var i = event.resultIndex; i < event.results.length; i++) {
      var r = event.results[i];
      if (r.isFinal) finalText += r[0].transcript;
      else interim += r[0].transcript;
    }
    if (interim) $("avatarText").value = interim;
    if (finalText) {
      $("avatarText").value = finalText;
      stopAvatarMic("");
      translateAvatar(finalText, true);
    }
  };
  avatarRecognition.onerror = function (event) {
    if (event.error === "not-allowed" || event.error === "service-not-allowed") stopAvatarMic(t("avatarMicDenied"));
    else if (event.error === "no-speech" || event.error === "aborted") stopAvatarMic("");
    else stopAvatarMic(t("avatarMicError"));
  };
  avatarRecognition.onend = function () {
    if (state.avatar.listening) stopAvatarMic("");
  };
  try {
    avatarRecognition.start();
    av.listening = true;
    renderAvatarButtons();
    $("avatarStatus").textContent = t("avatarListening");
  } catch (e) {
    stopAvatarMic(t("avatarMicError"));
  }
}


/* ---------- v2: menu, quick replies, sound alerts, onboarding ---------- */
var v2 = { soundStream:null, soundCtx:null, soundTimer:null, lastAlert:0,
  vibrate: store.get("vibrate", true) !== false,
  bigCaptions: store.get("bigCaptions", false) === true };
function L(he,en){ return state.lang==="he"?he:en; }
function renderQuickReplies(){
  var box=$("quickReplies"); if(!box) return;
  box.innerHTML="";
  CORE.QUICK_REPLIES.forEach(function(q){
    var b=document.createElement("button"); b.type="button"; b.className="quick-btn";
    b.textContent = state.lang==="he"?q.he:q.en;
    b.addEventListener("click",function(){ showBig(b.textContent, state.lang); });
    box.appendChild(b);
  });
}
function renderMenu(){
  $("menuTitle").textContent=L("תפריט","Menu");
  $("menuEmergency").textContent=L("כרטיס חירום","Emergency card");
  $("menuSound").textContent=(v2.soundStream?L("כבה התראות צליל","Turn sound alerts off"):L("התראות צליל חזותיות","Visual sound alerts"));
  $("menuBigCaptions").textContent=L("כתוביות ענקיות: ","Extra-large captions: ")+(v2.bigCaptions?L("פעיל","on"):L("כבוי","off"));
  $("menuVibrate").textContent=L("רטט: ","Vibration: ")+(v2.vibrate?L("פעיל","on"):L("כבוי","off"));
  $("menuOnboarding").textContent=L("איך משתמשים?","How to use");
  $("menuClose").textContent=L("סגור","Close");
  var cs=$("chatShare"); if(cs) cs.textContent=L("שתף שיחה","Share conversation");
  document.querySelectorAll(".seg-btn").forEach(function(b){
    var v=b.getAttribute("data-talk");
    b.textContent = v==="speak"?t("navSpeak"):v==="listen"?t("navListen"):t("navChat");
  });
}
function buzz(pattern){ if(v2.vibrate && navigator.vibrate){ try{navigator.vibrate(pattern);}catch(e){} } }
function stopSoundAlerts(){
  if(v2.soundTimer) clearInterval(v2.soundTimer); v2.soundTimer=null;
  if(v2.soundStream) v2.soundStream.getTracks().forEach(function(tr){tr.stop();});
  v2.soundStream=null;
  if(v2.soundCtx) v2.soundCtx.close().catch(function(){});
  v2.soundCtx=null; renderMenu();
}
function startSoundAlerts(){
  if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){
    $("menuStatus").textContent=L("הדפדפן לא תומך במיקרופון כאן.","Microphone is not supported here."); return;
  }
  navigator.mediaDevices.getUserMedia({audio:true}).then(function(stream){
    v2.soundStream=stream;
    var AC=window.AudioContext||window.webkitAudioContext;
    v2.soundCtx=new AC();
    var src=v2.soundCtx.createMediaStreamSource(stream);
    var an=v2.soundCtx.createAnalyser(); an.fftSize=1024; src.connect(an);
    var buf=new Float32Array(an.fftSize);
    $("menuStatus").textContent=L("התראות צליל פעילות. צליל חזק יהבהב וירטוט.","Sound alerts on. A loud sound will flash and vibrate.");
    renderMenu();
    v2.soundTimer=setInterval(function(){
      an.getFloatTimeDomainData(buf);
      var rms=CORE.soundRms(buf);
      var now=Date.now();
      if(CORE.isLoudSound(rms,0.18) && now-v2.lastAlert>4000){
        v2.lastAlert=now;
        var banner=$("soundBanner");
        banner.textContent=L("צליל חזק בסביבה","Loud sound nearby");
        banner.hidden=false; buzz([250,120,250]);
        var ov=$("flashOverlay"); ov.hidden=false;
        setTimeout(function(){ ov.hidden=true; },350);
        setTimeout(function(){ banner.hidden=true; },3500);
      }
    },200);
  }).catch(function(){
    $("menuStatus").textContent=L("לא ניתנה הרשאת מיקרופון.","Microphone permission was not given.");
  });
}

/* ---------- events ---------- */
function showView(view) {
  var talk = (view==="speak"||view==="listen"||view==="chat");
  document.querySelectorAll(".nav-btn").forEach(function (b) {
    b.classList.toggle("active", b.getAttribute("data-view") === (talk ? "chat" : view));
  });
  var seg=$("talkSegments"); if(seg) seg.hidden=!talk;
  document.querySelectorAll(".seg-btn").forEach(function(b){
    b.classList.toggle("active", b.getAttribute("data-talk")===view);
  });
  document.querySelectorAll(".view").forEach(function (v) { v.classList.toggle("active", v.id === "view-" + view); });
  if (view !== "camera" && state.camera.stream) stopCamera("cameraStopped");
  if (view !== "avatar") pauseAvatar();
  if (view === "avatar") startAvatarIdle();
  window.scrollTo(0, 0);
}
document.querySelectorAll(".nav-btn").forEach(function (btn) {
  btn.addEventListener("click", function () { showView(btn.getAttribute("data-view")); });
});


$("langToggle").addEventListener("click", function () {
  state.lang = state.lang === "he" ? "en" : "he";
  store.set("lang", state.lang);
  renderAll();
});


document.querySelectorAll(".seg-btn").forEach(function(b){
  b.addEventListener("click",function(){ showView(b.getAttribute("data-talk")); });
});
$("menuBtn").addEventListener("click",function(){ renderMenu(); $("menuSheet").hidden=false; });
$("menuClose").addEventListener("click",function(){ $("menuSheet").hidden=true; });
$("menuSheet").addEventListener("click",function(e){ if(e.target===$("menuSheet")) $("menuSheet").hidden=true; });
$("menuEmergency").addEventListener("click",function(){ $("menuSheet").hidden=true; showView("emergency"); });
$("menuSound").addEventListener("click",function(){ if(v2.soundStream) stopSoundAlerts(); else startSoundAlerts(); });
$("menuBigCaptions").addEventListener("click",function(){
  v2.bigCaptions=!v2.bigCaptions; store.set("bigCaptions",v2.bigCaptions);
  state.captionSize=v2.bigCaptions?52:34; store.set("captionSize",state.captionSize);
  renderCaptions(); renderMenu();
});
$("menuVibrate").addEventListener("click",function(){
  v2.vibrate=!v2.vibrate; store.set("vibrate",v2.vibrate); renderMenu(); buzz(80);
});
$("menuOnboarding").addEventListener("click",function(){ $("menuSheet").hidden=true; $("onboarding").hidden=false; });
$("onboardClose").addEventListener("click",function(){ $("onboarding").hidden=true; store.set("onboarded",true); });
$("chatShare").addEventListener("click",function(){
  var text=CORE.conversationExportText(state.conversation,state.lang);
  if(navigator.share){ navigator.share({title:"SignBridge",text:text}).catch(function(){}); }
  else if(navigator.clipboard){ navigator.clipboard.writeText(text).then(function(){
    $("chatShare").textContent=L("הועתק","Copied");
    setTimeout(renderMenu,1500);
  }).catch(function(){}); }
});
$("freeShow").addEventListener("click", function () { showBig($("freeText").value, state.lang); });
$("freeSave").addEventListener("click", function () {
  var before = state.custom.length;
  state.custom = CORE.addCustomPhrase(state.custom, $("freeText").value);
  store.set("custom", state.custom);
  renderCustom();
  if (state.custom.length >= before && CORE.cleanText($("freeText").value)) {
    $("freeText").value = "";
  }
});

$("bigClose").addEventListener("click", function () { $("bigOverlay").hidden = true; });
$("bigSpeak").addEventListener("click", function () { speak(state.bigText, state.bigLang); });
$("bigOverlay").addEventListener("click", function (e) {
  if (e.target === $("bigOverlay")) $("bigOverlay").hidden = true;
});

$("attentionBtn").addEventListener("click", function () {
  var overlay = $("flashOverlay");
  var flashes = 0;
  if (navigator.vibrate) { try { navigator.vibrate([200, 120, 200, 120, 400]); } catch (e) {} }
  var timer = setInterval(function () {
    overlay.hidden = flashes % 2 === 1;
    flashes++;
    if (flashes > 6) { clearInterval(timer); overlay.hidden = true; }
  }, 220);
  $("attentionStatus").textContent = t("attentionDone");
});

$("micBtn").addEventListener("click", toggleMic);
$("sizeUp").addEventListener("click", function () {
  state.captionSize = CORE.clampCaptionSize(state.captionSize + 4);
  store.set("captionSize", state.captionSize); renderCaptions();
});
$("sizeDown").addEventListener("click", function () {
  state.captionSize = CORE.clampCaptionSize(state.captionSize - 4);
  store.set("captionSize", state.captionSize); renderCaptions();
});
$("captionAdd").addEventListener("click", function () {
  setCaption($("captionType").value, true);
  $("captionType").value = "";
});
$("captionType").addEventListener("keydown", function (e) {
  if (e.key === "Enter") $("captionAdd").click();
});
$("captionClear").addEventListener("click", function () {
  state.captions = [];
  setCaption("", false);
  renderCaptions();
});
$("chatClear").addEventListener("click", function () {
  state.conversation = CORE.clearConversation();
  store.set("conversation", state.conversation);
  renderChat();
});

$("emSave").addEventListener("click", function () {
  state.emergency = CORE.sanitizeEmergency({
    name: $("emName").value, contactName: $("emContact").value,
    phone: $("emPhone").value, note: $("emNote").value
  });
  store.set("emergency", state.emergency);
  renderEmergency();
  $("emStatus").textContent = t("saved");
});
$("emergencySpeak").addEventListener("click", function () {
  speak(CORE.emergencyLines(state.emergency, state.lang).join(". "), state.lang);
});
$("flashToggle").addEventListener("change", function () {
  $("emergencyCard").classList.toggle("flashing", $("flashToggle").checked);
});
$("learnSearch").addEventListener("input", renderLearn);
$("signSearch").addEventListener("input", function () { state.signLimit = 60; renderSigns(); });

$("camStartStop").addEventListener("click", function () {
  if (state.camera.stream) stopCamera("cameraStopped");
  else startCamera();
});
$("camRetry").addEventListener("click", startCamera);
$("camFlip").addEventListener("click", flipCamera);
$("camSnapshot").addEventListener("click", takePhoto);
$("camRecord").addEventListener("click", function () {
  if (state.camera.recording) stopRecording();
  else startRecording();
});
$("camMotionToggle").addEventListener("change", startMotionWatch);
$("gestureToggle").addEventListener("click", enableGestureRecognition);
$("gestureSensitivity").value = state.camera.gesture.sensitivity;
$("gestureSensitivity").addEventListener("change", function () {
  state.camera.gesture.sensitivity = this.value === "high" ? "high" : "normal";
  store.set("gestureSensitivity", state.camera.gesture.sensitivity);
});
$("gestureTestMode").addEventListener("change", function () {
  state.camera.gesture.testMode = this.checked;
  renderGestureResult();
});
$("teachSearch").addEventListener("input", renderTeach);
$("teachRecord").addEventListener("click", startTeachRecord);
$("teachDuration").addEventListener("change", function () {
  state.camera.teach.captureMs = CORE.teachCaptureMs(this.value);
});
$("teachCancel").addEventListener("click", function () { cancelTeachCapture(false); renderTeach(); });
$("teachClearAll").addEventListener("click", function () {
  state.camera.teach.templates = [];
  teachStoreClear().catch(function () { store.set("teachTemplates", []); });
  renderTeach();
});
$("gestureRetry").addEventListener("click", enableGestureRecognition);
$("photoShare").addEventListener("click", function () {
  shareFile(state.camera.photoBlob, "signbridge-sign.jpg", "shareUnsupported");
});
$("photoDelete").addEventListener("click", function () {
  if (state.camera.photoUrl) URL.revokeObjectURL(state.camera.photoUrl);
  state.camera.photoBlob = null; state.camera.photoUrl = "";
  $("photoPreview").removeAttribute("src");
  $("photoCard").hidden = true;
});
$("clipShare").addEventListener("click", function () {
  var ext = CORE.fileExtensionForMime(state.camera.clipMime);
  shareFile(state.camera.clipBlob, "signbridge-sign." + ext, "shareUnsupported");
});
$("clipDelete").addEventListener("click", function () {
  if (state.camera.clipUrl) URL.revokeObjectURL(state.camera.clipUrl);
  state.camera.clipBlob = null; state.camera.clipUrl = "";
  $("clipPreview").removeAttribute("src");
  $("clipCard").hidden = true;
});
document.addEventListener("visibilitychange", function () {
  if (document.hidden && state.camera.stream) stopCamera("cameraStopped");
});
window.addEventListener("pagehide", function () {
  if (state.camera.stream) stopCamera("");
});



$("avatarTranslate").addEventListener("click", function () {
  translateAvatar($("avatarText").value, true);
});
$("avatarText").addEventListener("keydown", function (e) {
  if (e.key === "Enter") $("avatarTranslate").click();
});
$("avatarMic").addEventListener("click", toggleAvatarMic);
$("avatarPlay").addEventListener("click", function () {
  if (state.avatar.playing) pauseAvatar();
  else playAvatar();
});
$("avatarPrev").addEventListener("click", function () { stepAvatar(-1); });
$("avatarNext").addEventListener("click", function () { stepAvatar(1); });
$("avatarSpeed").addEventListener("click", function () {
  var av = state.avatar;
  var wasPlaying = av.playing;
  var frac = avatarTotalMs() ? av.elapsed / avatarTotalMs() : 0;
  pauseAvatar();
  av.slow = !av.slow;
  av.speed = av.slow ? 0.55 : 1;
  av.elapsed = frac * avatarTotalMs();
  if (wasPlaying) playAvatar(av.elapsed);
  else {
    var info = avatarFrameAt(av.elapsed);
    if (info) { drawAvatar(info.frame); renderAvatarCaption(info); }
    renderAvatarButtons();
  }
});
document.addEventListener("visibilitychange", function () {
  if (document.hidden) pauseAvatar();
});

/* Deep link: #camera / #avatar / #library / #emergency (or another
   view name) opens that tab. #avatar/<sentence> also translates that
   sentence. #learn is the old name of the library and still works. */
(function () {
  var raw = (location.hash || "").replace("#", "");
  var slash = raw.indexOf("/");
  var view = slash >= 0 ? raw.slice(0, slash) : raw;
  if (view === "learn") view = "library";
  if (document.getElementById("view-" + view) && view !== "speak") showView(view);
  if (view === "avatar" && slash >= 0) {
    var sentence = "";
    try { sentence = decodeURIComponent(raw.slice(slash + 1)); } catch (e) {}
    if (sentence) {
      $("avatarText").value = sentence;
      setTimeout(function () { translateAvatar(sentence, false); }, 350);
    }
  }
})();

renderAll();
if(store.get("onboarded",false)!==true && location.search.indexOf("no-onboard")<0){ $("onboarding").hidden=false; }
loadTeachTemplates();
startAvatarIdle();

if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
  navigator.serviceWorker.register("sw.js").catch(function () {});
}
