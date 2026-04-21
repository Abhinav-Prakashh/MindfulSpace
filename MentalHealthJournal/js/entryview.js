/* ============================================
   MindfulSpace - Entry View JS
   js/entryview.js
   ============================================ */

var API = 'http://localhost:3000/api';

var user = localStorage.getItem("username") || "User";
document.getElementById("userName").innerHTML = "👤 " + user;

function levelToMood(level) {
  if (level >= 8) return "Great";
  if (level >= 6) return "Good";
  if (level >= 4) return "Okay";
  if (level >= 2) return "Bad";
  return "Terrible";
}
function levelToEmoji(level) {
  if (level >= 8) return "🤩";
  if (level >= 6) return "🙂";
  if (level >= 4) return "😐";
  if (level >= 2) return "😟";
  return "😫";
}

function renderEntry(entry) {
  var mood  = entry.mood  || levelToMood(entry.mood_level  || 5);
  var emoji = entry.emoji || levelToEmoji(entry.mood_level || 5);

  // Date
  var d = new Date(entry.date.replace(' ', 'T'));
  document.getElementById("entryDate").innerText = d.toDateString();
  document.getElementById("logTime").innerText = "Logged at " + d.toLocaleTimeString();

  // Mood badge
  document.getElementById("entryMood").innerText = mood;
  document.getElementById("mainEmoji").innerText = emoji;

  // Summary title
  if (mood === "Good" || mood === "Great") {
    document.getElementById("titleText").innerText   = "Feeling positive today";
    document.getElementById("summaryText").innerText = "You handled the day with calm energy.";
  } else if (mood === "Bad" || mood === "Terrible") {
    document.getElementById("titleText").innerText   = "Tough day emotionally";
    document.getElementById("summaryText").innerText = "You acknowledged your feelings and reflected.";
  } else {
    document.getElementById("titleText").innerText   = "Balanced emotional state";
    document.getElementById("summaryText").innerText = "A stable day with manageable emotions.";
  }

  // Note
  var noteEl = document.getElementById("journalNote");
  if (noteEl) noteEl.innerHTML = entry.noteHtml || entry.note || "<em>No note recorded.</em>";

  // Triggers — from real DB data
  var triggerBox = document.getElementById("triggerChips");
  if (triggerBox) {
    var triggers = entry.triggers || [];
    if (typeof triggers === "string") triggers = triggers.split(",");
    if (triggers.length > 0 && triggers[0] !== "") {
      triggerBox.innerHTML = triggers.map(function(t) {
        return '<span class="chip active">⚡ ' + t.trim() + '</span>';
      }).join("");
    } else {
      triggerBox.innerHTML = "<em style='color:#aaa'>No triggers recorded.</em>";
    }
  }

  renderMoodSummary(entry);
}

var selected = JSON.parse(localStorage.getItem("selectedEntry"));
var token = localStorage.getItem("token");

if (selected && selected.log_id) {
  // Always re-fetch this specific entry from DB to get latest data
  if (token) {
    fetch(API + '/moodlog/' + selected.log_id, {
      headers: { 'Authorization': 'Bearer ' + token }
    })
    .then(function(res) { return res.json(); })
    .then(function(data) {
      if (data && data.log_id) renderEntry(data);
      else renderEntry(selected); // fallback to cached
    })
    .catch(function() { renderEntry(selected); });
  } else {
    renderEntry(selected);
  }
} else {
  // No selected entry — fetch most recent from DB
  if (token) {
    fetch(API + '/moodlog', {
      headers: { 'Authorization': 'Bearer ' + token }
    })
    .then(function(res) { return res.json(); })
    .then(function(data) {
      if (data && data.length > 0) renderEntry(data[0]);
    })
    .catch(function(err) { console.error('entryview load error:', err); });
  }
}

function shareEntry()  { alert("Share feature coming soon."); }
function editEntry()   { window.location.href = "../pages/journal.html"; }

function deleteEntry() {
  if (!confirm("Delete this entry?")) return;
  var token = localStorage.getItem("token");
  if (token && selected && selected.log_id) {
    fetch(API + '/moodlog/' + selected.log_id, {
      method: 'DELETE',
      headers: { 'Authorization': 'Bearer ' + token }
    })
    .then(function() {
      localStorage.removeItem("selectedEntry");
      alert("Entry deleted.");
      window.location.href = "../pages/calendar.html";
    })
    .catch(function(err) { console.error('delete error:', err); });
  } else {
    var entries = JSON.parse(localStorage.getItem("journalEntries")) || [];
    if (selected) {
      entries = entries.filter(function(e) { return e.date !== selected.date; });
      localStorage.setItem("journalEntries", JSON.stringify(entries));
      localStorage.removeItem("selectedEntry");
    }
    alert("Entry deleted.");
    window.location.href = "../pages/calendar.html";
  }
}

function renderMoodSummary(entry) {
  var el = document.getElementById("moodSummaryContent");
  if (!el) return;
  var mood  = entry.mood  || levelToMood(entry.mood_level  || 5);
  var level = entry.mood_level || 5;
  var pct   = Math.round((level / 10) * 100);
  var color = level >= 7 ? "#27ae60" : level >= 4 ? "#f39c12" : "#e74c3c";
  var d = new Date(entry.date.replace(' ', 'T'));

  el.innerHTML =
    '<div style="margin-bottom:12px">' +
      '<div style="display:flex;justify-content:space-between;margin-bottom:4px">' +
        '<span>Mood Level</span><span style="font-weight:bold">' + level + '/10</span>' +
      '</div>' +
      '<div style="background:#eee;border-radius:6px;height:8px">' +
        '<div style="width:' + pct + '%;background:' + color + ';height:8px;border-radius:6px"></div>' +
      '</div>' +
    '</div>' +
    '<div style="margin-bottom:8px"><span style="color:#999">Mood: </span><strong>' + mood + '</strong></div>' +
    '<div style="margin-bottom:8px"><span style="color:#999">Date: </span>' + d.toLocaleDateString() + '</div>' +
    '<div><span style="color:#999">Time: </span>' + d.toLocaleTimeString() + '</div>';
}
