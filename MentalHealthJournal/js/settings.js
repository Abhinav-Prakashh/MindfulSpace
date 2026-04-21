/* ============================================
   MindfulSpace - Settings JS
   js/settings.js
   ============================================ */

var API = 'http://localhost:3000/api';

function loadData() {
  var token    = localStorage.getItem("token");
  var username = localStorage.getItem("username") || "User";
  var email    = localStorage.getItem("email")    || "";

  document.getElementById("profileName").innerHTML = "👤 " + username;
  document.getElementById("avatarLetter").innerText = username.charAt(0).toUpperCase();
  document.getElementById("fname").value = username;
  document.getElementById("email").value = email;
  if (document.getElementById("lname")) document.getElementById("lname").value = "";
  if (document.getElementById("bio"))   document.getElementById("bio").value   = "";
  if (document.getElementById("theme")) document.getElementById("theme").value = localStorage.getItem("theme") || "Light";

  if (!token) {
    // Fallback stats from localStorage
    var entries = JSON.parse(localStorage.getItem("journalEntries")) || [];
    document.getElementById("entryCount").innerText  = entries.length;
    document.getElementById("streakCount").innerText = entries.length;
    document.getElementById("avgMood").innerText = entries.length === 0 ? "-" : "Okay";
    return;
  }

  fetch(API + '/user/profile', {
    headers: { 'Authorization': 'Bearer ' + token }
  })
  .then(function(res) { return res.json(); })
  .then(function(data) {
    if (data.name)  { document.getElementById("fname").value = data.name;  localStorage.setItem("username", data.name); }
    if (data.email) { document.getElementById("email").value = data.email; localStorage.setItem("email", data.email); }

    document.getElementById("entryCount").innerText  = data.entry_count || 0;
    document.getElementById("streakCount").innerText = data.entry_count || 0;

    var avg = data.avg_mood || 0;
    var mood = avg <= 2 ? "Low" : avg <= 5 ? "Okay" : avg <= 7 ? "Good" : "Great";
    document.getElementById("avgMood").innerText = mood;

    document.getElementById("profileName").innerHTML = "👤 " + data.name;
    document.getElementById("avatarLetter").innerText = (data.name || "U").charAt(0).toUpperCase();
  })
  .catch(function(err) {
    console.error('Load profile error:', err);
    var entries = JSON.parse(localStorage.getItem("journalEntries")) || [];
    document.getElementById("entryCount").innerText  = entries.length;
    document.getElementById("streakCount").innerText = entries.length;
  });
}

loadData();

function saveSettings() {
  var name  = document.getElementById("fname").value;
  var email = document.getElementById("email").value;
  var token = localStorage.getItem("token");

  if (document.getElementById("theme")) {
    localStorage.setItem("theme", document.getElementById("theme").value);
  }

  if (!token) {
    localStorage.setItem("username", name);
    localStorage.setItem("email", email);
    alert("Settings Saved Successfully!");
    loadData();
    return;
  }

  fetch(API + '/user/profile', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + token
    },
    body: JSON.stringify({ name: name, email: email })
  })
  .then(function(res) { return res.json(); })
  .then(function(data) {
    if (data.error) { alert(data.error); return; }
    localStorage.setItem("username", name);
    localStorage.setItem("email", email);
    alert("Settings Saved Successfully!");
    loadData();
  })
  .catch(function(err) {
    localStorage.setItem("username", name);
    localStorage.setItem("email", email);
    alert("Settings saved locally.");
    loadData();
  });
}

function changePassword() {
  var currentPassword = prompt("Enter your current password:");
  if (!currentPassword) return;

  var newPassword = prompt("Enter new password:");
  if (!newPassword || newPassword.trim() === "") return;

  var token = localStorage.getItem("token");
  if (!token) { alert("Please log in first."); return; }

  fetch(API + '/user/password', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + token
    },
    body: JSON.stringify({ currentPassword: currentPassword, newPassword: newPassword })
  })
  .then(function(res) { return res.json(); })
  .then(function(data) {
    if (data.error) { alert(data.error); return; }
    alert("Password Updated!");
  })
  .catch(function(err) {
    alert("Could not connect to server.");
    console.error(err);
  });
}
