/* ============================================
   MindfulSpace - Logout JS
   js/logout.js
   ============================================ */

var user = localStorage.getItem("username") || "User";
document.getElementById("profileName").innerHTML = "👤 " + user;

function logoutNow() {
  var clear = document.getElementById("clearCache").checked;

  // Always clear auth data
  localStorage.removeItem("token");
  localStorage.removeItem("username");
  localStorage.removeItem("email");
  localStorage.removeItem("user_id");

  if (clear) {
    localStorage.removeItem("selectedMood");
    localStorage.removeItem("selectedEmoji");
    localStorage.removeItem("selectedEntry");
    localStorage.removeItem("journalEntries");
  }

  alert("Logged out successfully!");
  window.location.href = "../index.html";
}
