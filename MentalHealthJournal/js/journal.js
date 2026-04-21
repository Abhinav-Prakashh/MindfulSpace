/* ============================================
   MindfulSpace - Journal JS
   js/journal.js
   ============================================ */

var API = 'http://localhost:3000/api';

/* User */
var profileUser = localStorage.getItem("username") || "User";
document.getElementById("profileName").innerHTML = "👤 " + profileUser;
document.getElementById("todayDate").innerText = new Date().toDateString();

/* Mood */
var currentMood = "Okay";
var currentEmoji = "😐";
var currentIntensity = 6;

function updateIntensity(value) {
  currentIntensity = parseInt(value, 10) || 6;
  var intensityText = document.getElementById("intensityText");
  if (!intensityText) return;
  if (currentIntensity <= 3) {
    intensityText.innerText = "Low";
  } else if (currentIntensity <= 7) {
    intensityText.innerText = "Moderate";
  } else {
    intensityText.innerText = "High";
  }
}

function setToolbarState() {
  var editor = document.getElementById("journalText");
  if (!editor) return;
  var commands = ["bold", "italic", "underline"];
  commands.forEach(function(command) {
    var button = document.querySelector('.format-btn[data-command="' + command + '"]');
    if (!button) return;
    if (document.queryCommandState(command)) {
      button.classList.add("active");
    } else {
      button.classList.remove("active");
    }
  });
}

function formatNote(command) {
  var editor = document.getElementById("journalText");
  if (!editor) return;
  editor.focus();
  document.execCommand(command, false, null);
  setToolbarState();
}

function pickMood(el, mood, emoji) {
  document.querySelectorAll(".mood").forEach(function(btn) {
    btn.classList.remove("active");
  });
  el.classList.add("active");
  currentMood  = mood;
  currentEmoji = emoji;
  document.getElementById("selectedMood").innerText = "Selected: " + mood;
}

function toggleChip(el) {
  el.classList.toggle("active");
}

/* Map mood label to numeric level */
var moodMap = { "Terrible": 1, "Bad": 3, "Okay": 5, "Good": 7, "Great": 9 };

function saveJournal() {
  var editor = document.getElementById("journalText");
  var text   = editor ? editor.innerText.trim()  : "";
  var html   = editor ? editor.innerHTML.trim() : "";

  if (text === "") {
    alert("Please write something in your journal.");
    return;
  }

  var triggers   = [];
  var activities = [];

  document.querySelectorAll("#triggerBox .chip.active").forEach(function(item) {
    triggers.push(item.innerText);
  });
  document.querySelectorAll("#activityBox .chip.active").forEach(function(item) {
    activities.push(item.innerText);
  });

  var token = localStorage.getItem("token");
  var today = new Date().toISOString().split('T')[0];
  var mood_level = moodMap[currentMood] || currentIntensity;

  function saveLocally(log_id) {
    var all = JSON.parse(localStorage.getItem("journalEntries")) || [];
    all.push({
      log_id:     log_id || null,
      date:       new Date().toString(),
      mood:       currentMood,
      emoji:      currentEmoji,
      intensity:  currentIntensity,
      note:       text,
      noteHtml:   html,
      activities: activities,
      triggers:   triggers
    });
    localStorage.setItem("journalEntries",    JSON.stringify(all));
    localStorage.setItem("selectedMood",      currentMood);
    localStorage.setItem("selectedEmoji",     currentEmoji);
    localStorage.setItem("selectedIntensity", String(currentIntensity));
  }

  if (!token) {
    // No token — save only to localStorage
    saveLocally(null);
    alert("Journal saved successfully!");
    window.location.href = "../pages/calendar.html";
    return;
  }

  fetch(API + '/moodlog', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + token
    },
    body: JSON.stringify({
      date:       today,
      mood_level: mood_level,
      note:       text,
      triggers:   triggers
    })
  })
  .then(function(res) { return res.json().then(function(data) { return { ok: res.ok, data: data }; }); })
  .then(function(result) {
    if (!result.ok) {
      alert(result.data.error || "Failed to save entry.");
      return;
    }
    saveLocally(result.data.log_id);
    alert("Journal saved successfully!");
    window.location.href = "../pages/calendar.html";
  })
  .catch(function(err) {
    console.error('Save journal error:', err);
    // Fallback: save locally anyway
    saveLocally(null);
    alert("Journal saved locally (server offline).");
    window.location.href = "../pages/calendar.html";
  });
}

updateIntensity(
  document.getElementById("intensityRange")
    ? document.getElementById("intensityRange").value
    : 6
);

var journalEditor = document.getElementById("journalText");
if (journalEditor) {
  journalEditor.addEventListener("keyup",    setToolbarState);
  journalEditor.addEventListener("mouseup",  setToolbarState);
  journalEditor.addEventListener("focus",    setToolbarState);
  journalEditor.addEventListener("blur",     setToolbarState);
}

document.addEventListener("selectionchange", function() {
  if (!journalEditor || document.activeElement !== journalEditor) return;
  setToolbarState();
});
