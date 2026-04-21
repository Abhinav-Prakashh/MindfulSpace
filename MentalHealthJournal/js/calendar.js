/* ============================================
   MindfulSpace - Calendar JS
   js/calendar.js
   ============================================ */

var API = 'http://localhost:3000/api';
var allEntries = [];

var profileUser = localStorage.getItem("username") || "User";
document.getElementById("profileName").innerHTML = "👤 " + profileUser;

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

function buildCalendar(entries) {
  allEntries = entries;
  var grid = document.getElementById("calendarGrid");
  var now = new Date(), year = now.getFullYear(), month = now.getMonth(), today = now.getDate();

  var months = ["January","February","March","April","May","June",
                "July","August","September","October","November","December"];
  document.getElementById("monthText").innerText = months[month] + " " + year;

  var heads = ["SUN","MON","TUE","WED","THU","FRI","SAT"];
  var html = "";
  heads.forEach(function(h) { html += "<div class='head'>" + h + "</div>"; });

  var first = new Date(year, month, 1).getDay();
  var total = new Date(year, month + 1, 0).getDate();
  for (var i = 0; i < first; i++) html += "<div></div>";

  var count = 0;
  for (var d = 1; d <= total; d++) {
    var emoji = "";
    // API returns DESC order so first match = newest entry for that day
    for (var j = 0; j < entries.length; j++) {
      var ed = new Date(entries[j].date);
      if (ed.getDate() === d && ed.getMonth() === month && ed.getFullYear() === year) {
        count++;
        if (emoji === "") { // only take the first (newest) match
          emoji = entries[j].emoji || levelToEmoji(entries[j].mood_level || 5);
        }
      }
    }
    html += '<div class="day ' + (d === today ? "today" : "") + '" onclick="openDay(' + d + ')">' +
            '<span>' + d + '</span><div class="emoji">' + emoji + '</div></div>';
  }

  grid.innerHTML = html;
  document.getElementById("entryCount").innerText = "Entries this month: " + count;
}

function openDay(day) {
  var now = new Date();
  var found = null;
  for (var i = 0; i < allEntries.length; i++) {
    var ed = new Date(allEntries[i].date);
    if (ed.getDate() === day && ed.getMonth() === now.getMonth() && ed.getFullYear() === now.getFullYear()) {
      found = allEntries[i];
      break;
    }
  }

  if (!found) {
    alert("No journal entry on this date.");
    return;
  }

  // Ensure entry has mood + emoji fields for entryview
  found.mood  = found.mood  || levelToMood(found.mood_level  || 5);
  found.emoji = found.emoji || levelToEmoji(found.mood_level || 5);

  localStorage.setItem("selectedEntry", JSON.stringify(found));
  window.location.href = "../pages/entryview.html";
}

function loadCalendar() {
  localStorage.removeItem("selectedEntry"); // always clear stale entry
  var token = localStorage.getItem("token");
  if (!token) {
    var local = JSON.parse(localStorage.getItem("journalEntries")) || [];
    buildCalendar(local);
    return;
  }

  fetch(API + '/moodlog', {
    headers: { 'Authorization': 'Bearer ' + token }
  })
  .then(function(res) { return res.json(); })
  .then(function(data) {
    localStorage.setItem("journalEntries", JSON.stringify(data));
    buildCalendar(data);
  })
  .catch(function(err) {
    console.error('Calendar load error:', err);
    var local = JSON.parse(localStorage.getItem("journalEntries")) || [];
    buildCalendar(local);
  });
}

loadCalendar();
