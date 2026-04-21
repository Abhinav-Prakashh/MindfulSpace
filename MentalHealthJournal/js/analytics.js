/* ============================================
   MindfulSpace - Analytics JS
   js/analytics.js
   ============================================ */

var API = 'http://localhost:3000/api';

var profileUser = localStorage.getItem("username") || "User";
document.getElementById("profileName").innerHTML = "👤 " + profileUser;

function levelToText(level) {
  if (level <= 2) return "Terrible";
  if (level <= 4) return "Bad";
  if (level <= 6) return "Okay";
  if (level <= 8) return "Good";
  return "Great";
}

function renderMoodChart(trendData) {
  var svg = document.querySelector(".chart svg");
  if (!svg) return;

  // Clear existing content and redraw
  svg.innerHTML = "";

  var W = 680, H = 300, padL = 30, padR = 20, padT = 20, padB = 40;
  var innerW = W - padL - padR;
  var innerH = H - padT - padB;

  if (!trendData || trendData.length === 0) {
    var text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.setAttribute("x", W / 2);
    text.setAttribute("y", H / 2);
    text.setAttribute("text-anchor", "middle");
    text.setAttribute("fill", "#aaa");
    text.setAttribute("font-size", "16");
    text.textContent = "No data yet — start logging your mood!";
    svg.appendChild(text);
    return;
  }

  var levels = trendData.map(function(d) { return d.mood_level || 5; });
  var minL = 1, maxL = 10;

  function toX(i) {
    return padL + (levels.length === 1 ? innerW / 2 : (innerW / (levels.length - 1)) * i);
  }
  function toY(v) {
    return padT + innerH - ((v - minL) / (maxL - minL)) * innerH;
  }

  // Grid lines
  [2, 4, 6, 8, 10].forEach(function(v) {
    var y = toY(v);
    var line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", padL); line.setAttribute("x2", W - padR);
    line.setAttribute("y1", y);    line.setAttribute("y2", y);
    line.setAttribute("stroke", "#e8eaf0"); line.setAttribute("stroke-width", "1");
    svg.appendChild(line);

    var label = document.createElementNS("http://www.w3.org/2000/svg", "text");
    label.setAttribute("x", padL - 5); label.setAttribute("y", y + 4);
    label.setAttribute("text-anchor", "end"); label.setAttribute("font-size", "11");
    label.setAttribute("fill", "#aaa"); label.textContent = v;
    svg.appendChild(label);
  });

  // Area fill
  var areaPoints = levels.map(function(v, i) { return toX(i) + "," + toY(v); }).join(" ");
  var firstX = toX(0), lastX = toX(levels.length - 1), baseY = padT + innerH;
  var area = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
  area.setAttribute("points", firstX + "," + baseY + " " + areaPoints + " " + lastX + "," + baseY);
  area.setAttribute("fill", "rgba(99,102,241,0.1)");
  svg.appendChild(area);

  // Main line
  var line = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
  line.setAttribute("points", areaPoints);
  line.setAttribute("fill", "none");
  line.setAttribute("stroke", "#6366f1");
  line.setAttribute("stroke-width", "3");
  line.setAttribute("stroke-linejoin", "round");
  line.setAttribute("stroke-linecap", "round");
  svg.appendChild(line);

  // Data points + date labels
  levels.forEach(function(v, i) {
    var cx = toX(i), cy = toY(v);

    var circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    circle.setAttribute("cx", cx); circle.setAttribute("cy", cy);
    circle.setAttribute("r", "5");
    circle.setAttribute("fill", "#6366f1"); circle.setAttribute("stroke", "#fff");
    circle.setAttribute("stroke-width", "2");
    svg.appendChild(circle);

    if (trendData[i].date) {
      var d = new Date(trendData[i].date);
      var label = document.createElementNS("http://www.w3.org/2000/svg", "text");
      label.setAttribute("x", cx); label.setAttribute("y", padT + innerH + 20);
      label.setAttribute("text-anchor", "middle"); label.setAttribute("font-size", "11");
      label.setAttribute("fill", "#888");
      label.textContent = (d.getMonth() + 1) + "/" + d.getDate();
      svg.appendChild(label);
    }
  });
}

function updateSummary(summary) {
  var avgEl = document.getElementById("avgMood");
  if (avgEl && summary && summary.avg_mood) {
    avgEl.innerText = levelToText(summary.avg_mood);
  }

  var totalEl = document.getElementById("totalEntries");
  if (totalEl && summary) totalEl.innerText = summary.total_entries || 0;
}

function loadAnalyticsFallback() {
  var entries = JSON.parse(localStorage.getItem("journalEntries")) || [];
  var trend = entries.map(function(e) {
    return { date: e.date, mood_level: e.mood_level || 5 };
  });
  renderMoodChart(trend);
}

function loadAnalytics() {
  var token = localStorage.getItem("token");
  if (!token) { loadAnalyticsFallback(); return; }

  fetch(API + '/analytics', {
    headers: { 'Authorization': 'Bearer ' + token }
  })
  .then(function(res) { return res.json(); })
  .then(function(data) {
    updateSummary(data.summary);
    renderMoodChart(data.trend || []);
  })
  .catch(function(err) {
    console.error('Analytics API error:', err);
    loadAnalyticsFallback();
  });
}

loadAnalytics();

function downloadReport() {
  var token = localStorage.getItem("token");
  var username = localStorage.getItem("username") || "User";

  if (!token) { alert("Please log in to download your report."); return; }

  fetch(API + '/moodlog', {
    headers: { 'Authorization': 'Bearer ' + token }
  })
  .then(function(res) { return res.json(); })
  .then(function(entries) {
    if (!entries || entries.length === 0) {
      alert("No entries to export yet."); return;
    }

    var lines = [];
    lines.push("MindfulSpace — Mood Journal Report");
    lines.push("User: " + username);
    lines.push("Generated: " + new Date().toLocaleString());
    lines.push("Total Entries: " + entries.length);
    lines.push("=".repeat(50));
    lines.push("");

    // Summary
    var total = entries.length;
    var avg = (entries.reduce(function(s, e) { return s + (e.mood_level || 0); }, 0) / total).toFixed(1);
    lines.push("SUMMARY");
    lines.push("Average Mood Level: " + avg + " / 10");

    var moodCounts = {};
    entries.forEach(function(e) {
      var label = levelToText(e.mood_level);
      moodCounts[label] = (moodCounts[label] || 0) + 1;
    });
    Object.keys(moodCounts).forEach(function(k) {
      lines.push("  " + k + ": " + moodCounts[k] + " entries");
    });
    lines.push("");
    lines.push("=".repeat(50));
    lines.push("");

    // Individual entries
    lines.push("JOURNAL ENTRIES");
    lines.push("");
    entries.forEach(function(e) {
      var d = new Date(e.date);
      var mood = levelToText(e.mood_level);
      lines.push("Date:    " + d.toLocaleString());
      lines.push("Mood:    " + mood + " (" + e.mood_level + "/10)");
      if (e.triggers && e.triggers.length > 0 && e.triggers[0] !== "") {
        lines.push("Triggers: " + (Array.isArray(e.triggers) ? e.triggers.join(", ") : e.triggers));
      }
      if (e.note && e.note !== "null") {
        lines.push("Note:    " + e.note);
      }
      lines.push("-".repeat(40));
    });

    // Download as .txt file
    var blob = new Blob([lines.join("\n")], { type: "text/plain" });
    var url  = URL.createObjectURL(blob);
    var a    = document.createElement("a");
    a.href     = url;
    a.download = "MindfulSpace_Report_" + new Date().toISOString().slice(0,10) + ".txt";
    a.click();
    URL.revokeObjectURL(url);
  })
  .catch(function(err) {
    console.error("Report error:", err);
    alert("Could not generate report. Make sure the server is running.");
  });
}
