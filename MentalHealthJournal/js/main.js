/* ============================================
   MindfulSpace - Shared JS
   js/main.js
   ============================================ */

/**
 * Load and display the username from localStorage
 * @param {string} elementId - ID of the element to update
 */
function loadProfileName(elementId) {
  var el = document.getElementById(elementId);
  if (!el) return;
  var user = localStorage.getItem("username") || "User";
  el.innerHTML = "👤 " + user;
}

/**
 * Calculate mood average from journal entries
 * @returns {string} - mood text
 */
function getMoodAverage() {
  var entries = JSON.parse(localStorage.getItem("journalEntries")) || [];
  if (entries.length === 0) return "-";

  var score = 0;
  entries.forEach(function(item) {
    if (item.mood === "Terrible") score += 1;
    if (item.mood === "Bad")      score += 2;
    if (item.mood === "Okay")     score += 3;
    if (item.mood === "Good")     score += 4;
    if (item.mood === "Great")    score += 5;
  });

  var avg = score / entries.length;
  if (avg <= 2) return "Low";
  if (avg <= 3) return "Okay";
  if (avg <= 4) return "Good";
  return "Great";
}
