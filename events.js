const EventEmitter = require("events");

class AppEvents extends EventEmitter {}
const appEvents = new AppEvents();

appEvents.on("userLoggedIn", (user) => {
  console.log(`[AUTH] Қолданушы кірді: ${user.username} (ID: ${user.id})`);
});


appEvents.on("subjectAdded", (subject) => {
  console.log("===========================================");
  console.log(`[EVENT]  Жаңа пән қосылды!`);
  console.log(`  Атауы   : ${subject.name}`);
  console.log(`  Мұғалім : ${subject.teacher}`);
  console.log(`  Кредит  : ${subject.credits}`);
  console.log(`  Семестр : ${subject.semester}`);
  console.log(`  Уақыт   : ${new Date().toLocaleString("kk-KZ")}`);
  console.log("===========================================");
});

// Пән өшірілгенде
appEvents.on("subjectDeleted", (data) => {
  console.log(`[EVENT]   Пән өшірілді. ID: ${data.id}`);
});

appEvents.on("requestLogged", (info) => {
  console.log(`[REQ] ${info.method} ${info.path} :: ${info.time}`);
});

appEvents.on("errorOccurred", (err) => {
  console.error(`[ERROR EVENT] ${err.message}`);
});

module.exports = { appEvents };