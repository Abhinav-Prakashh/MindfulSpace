/* ============================================
   MindfulSpace - Dashboard JS
   js/dashboard.js
   ============================================ */

var API = 'http://localhost:3000/api';

var name = localStorage.getItem("username") || "User";
document.getElementById("profileName").innerHTML = "👤 " + name;
document.getElementById("greet").innerText = "Dear " + name + ",";

function clock() {
  var now = new Date();
  document.getElementById("timeText").innerText =
    now.toLocaleDateString() + " • " + now.toLocaleTimeString();
}
clock();
setInterval(clock, 1000);

function syncCheckInMood() {
  var savedMood  = localStorage.getItem("selectedMood")  || "Okay";
  var savedEmoji = localStorage.getItem("selectedEmoji") || "😐";
  var label = document.getElementById("selectedCheckIn");
  if (label) label.innerText = "Selected: " + savedMood + " " + savedEmoji;
  document.querySelectorAll(".mood").forEach(function(btn) {
    btn.classList.remove("active");
    if (btn.innerText.indexOf(savedMood) !== -1) btn.classList.add("active");
  });
}

function setMood(el, mood, emoji) {
  document.querySelectorAll(".mood").forEach(function(x) { x.classList.remove("active"); });
  el.classList.add("active");
  var label = document.getElementById("selectedCheckIn");
  if (label) label.innerText = "Selected: " + mood + " " + emoji;
  localStorage.setItem("selectedMood",  mood);
  localStorage.setItem("selectedEmoji", emoji);
}

function buildCalendar() {
  var table = document.getElementById("cal");
  if (!table) return;
  var now = new Date(), y = now.getFullYear(), m = now.getMonth(), today = now.getDate();
  var months = ["January","February","March","April","May","June",
                "July","August","September","October","November","December"];
  document.getElementById("monthText").innerText = months[m] + " " + y;
  var first = new Date(y, m, 1).getDay();
  var total = new Date(y, m + 1, 0).getDate();
  first = first === 0 ? 7 : first;
  var html = "<tr><td>M</td><td>T</td><td>W</td><td>T</td><td>F</td><td>S</td><td>S</td></tr><tr>";
  for (var i = 1; i < first; i++) html += "<td></td>";
  for (var d = 1; d <= total; d++) {
    var pos = first + d - 1;
    html += d === today ? "<td class='today'>" + d + "</td>" : "<td>" + d + "</td>";
    if (pos % 7 === 0 && d !== total) html += "</tr><tr>";
  }
  html += "</tr>";
  table.innerHTML = html;
}

function levelToEmoji(level) {
  if (level >= 8) return "🤩";
  if (level >= 6) return "🙂";
  if (level >= 4) return "😐";
  if (level >= 2) return "😟";
  return "😫";
}

function levelToMood(level) {
  if (level >= 8) return "Great";
  if (level >= 6) return "Good";
  if (level >= 4) return "Okay";
  if (level >= 2) return "Bad";
  return "Terrible";
}

function calcStreak(entries) {
  if (!entries || entries.length === 0) return 0;
  // Get unique dates sorted descending
  var dates = entries.map(function(e) {
    return new Date(e.date).toDateString();
  });
  var unique = [];
  dates.forEach(function(d) { if (unique.indexOf(d) === -1) unique.push(d); });
  unique.sort(function(a, b) { return new Date(b) - new Date(a); });

  var streak = 0;
  var check  = new Date();
  check.setHours(0, 0, 0, 0);

  for (var i = 0; i < unique.length; i++) {
    var entryDate = new Date(unique[i]);
    entryDate.setHours(0, 0, 0, 0);
    var diff = Math.round((check - entryDate) / 86400000);
    if (diff === 0 || diff === streak) {
      streak++;
      check = new Date(entryDate);
      check.setDate(check.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

function renderWeeklyTrend(entries) {
  var svg = document.querySelector(".graph svg");
  if (!svg) return;

  // Get entries from last 7 days, up to 7 most recent
  var week = (entries || []).slice(0, 7).reverse();

  var W = 300, H = 90, pad = 10;

  if (week.length === 0) {
    svg.innerHTML = '<text x="150" y="50" text-anchor="middle" font-size="11" fill="#aaa">No data yet</text>';
    return;
  }

  if (week.length === 1) {
    // Single point — just draw a dot
    var y = H - pad - ((week[0].mood_level - 1) / 9) * (H - pad * 2);
    svg.innerHTML = '<circle cx="150" cy="' + Math.round(y) + '" r="4" fill="#4a86f7"/>';
    return;
  }

  var step = (W - pad * 2) / (week.length - 1);
  var points = week.map(function(e, i) {
    var x = pad + step * i;
    var y = H - pad - ((( e.mood_level || 5) - 1) / 9) * (H - pad * 2);
    return Math.round(x) + "," + Math.round(y);
  }).join(" ");

  svg.innerHTML = '<polyline fill="none" stroke="#4a86f7" stroke-width="3" ' +
    'stroke-linejoin="round" stroke-linecap="round" points="' + points + '"/>';
}

function loadRecentEntries(entries) {
  var container = document.querySelector(".card.recent");
  if (!container) return;
  var html = "<h3>Recent Entries</h3>";
  if (!entries || entries.length === 0) {
    html += "<p style='color:#999;padding:10px 0'>No entries yet. Start your first journal entry!</p>";
  } else {
    entries.slice(0, 3).forEach(function(e) {
      var emoji = e.emoji || levelToEmoji(e.mood_level || 5);
      var mood  = e.mood  || levelToMood(e.mood_level  || 5);
      var note = (e.note && e.note !== "null") ? e.note.substring(0, 90) : "";
      var dateStr = new Date(e.date).toDateString();
      html += '<div class="entry">' +
              '<div class="entryEmoji">' + emoji + '</div>' +
              '<div><h4>' + dateStr + '</h4>' +
              '<p>' + (note ? note + (note.length >= 90 ? "…" : "") : "<em style='color:#aaa'>No note recorded.</em>") + '</p></div>' +
              '</div>';
    });
  }
  container.innerHTML = html;
}

function updateStreak(entries) {
  var streak = calcStreak(entries);
  var el = document.getElementById("streak");
  if (el) el.innerText = streak;
  var fill = document.querySelector(".bar .fill");
  if (fill) fill.style.width = Math.min(streak * 3, 100) + "%";
}

function loadDashboard() {
  var token = localStorage.getItem("token");
  if (!token) {
    var local = JSON.parse(localStorage.getItem("journalEntries")) || [];
    loadRecentEntries(local);
    updateStreak(local);
    renderWeeklyTrend(local);
    syncCheckInMood();
    buildCalendar();
    return;
  }

  fetch(API + '/moodlog', {
    headers: { 'Authorization': 'Bearer ' + token }
  })
  .then(function(res) { return res.json(); })
  .then(function(data) {
    localStorage.setItem("journalEntries", JSON.stringify(data));
    loadRecentEntries(data);
    updateStreak(data);
    renderWeeklyTrend(data);
  })
  .catch(function(err) {
    console.error('Dashboard load error:', err);
    var local = JSON.parse(localStorage.getItem("journalEntries")) || [];
    loadRecentEntries(local);
    updateStreak(local);
    renderWeeklyTrend(local);
  });
}

syncCheckInMood();
buildCalendar();
loadDashboard();
