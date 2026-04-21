/* ============================================
   MindfulSpace - Insights & Goals JS
   js/insights.js
   ============================================ */

var API = 'http://localhost:3000/api';

var profileUser = localStorage.getItem("username") || "User";
document.getElementById("profileName").innerHTML = "👤 " + profileUser;

function toggle(el) { el.classList.toggle("active"); }

function addGoal() {
  var goal = prompt("Enter your new goal:");
  if (goal && goal.trim() !== "") alert("Goal noted: " + goal);
}

function confidenceBar(score) {
  var pct = Math.round((score || 0) * 100);
  var color = pct >= 80 ? "#27ae60" : pct >= 60 ? "#f39c12" : "#e74c3c";
  return '<div style="margin-top:8px;background:#eee;border-radius:6px;height:8px;">' +
         '<div style="width:' + pct + '%;background:' + color + ';height:8px;border-radius:6px;transition:width 0.5s"></div></div>' +
         '<div style="font-size:11px;color:#666;margin-top:4px;">Confidence: ' + pct + '%</div>';
}

function loadPatterns() {
  var token = localStorage.getItem("token");
  var container = document.getElementById("patternSection");
  if (!container) return;

  if (!token) {
    container.innerHTML = '<h3 style="margin-bottom:10px;">Pattern Recognition</h3>' +
      '<div class="card"><p style="color:#999">Log in to see your detected mood patterns.</p></div>';
    return;
  }

  fetch(API + '/patterns', {
    headers: { 'Authorization': 'Bearer ' + token }
  })
  .then(function(res) { return res.json(); })
  .then(function(patterns) {
    var html = '<h3 style="margin-bottom:10px;">Pattern Recognition</h3>';

    if (!patterns || patterns.length === 0) {
      html += '<div class="card"><p style="color:#999">No patterns detected yet. Keep logging your mood daily with triggers selected.</p></div>';
    } else {
      patterns.forEach(function(p) {
        html += '<div class="card">' +
                '<h3>🔍 ' + p.description + '</h3>' +
                confidenceBar(p.confidence_score) +
                '</div>';
      });
    }

    html += '<p class="note">*Patterns are based on your personal logs and are not medical advice.*</p>';
    container.innerHTML = html;
  })
  .catch(function(err) {
    console.error('Patterns load error:', err);
    container.innerHTML = '<h3 style="margin-bottom:10px;">Pattern Recognition</h3>' +
      '<div class="card"><p style="color:#999">Could not load patterns. Make sure the backend is running.</p></div>';
  });
}

loadPatterns();
