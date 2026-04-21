/* ============================================
   MindfulSpace - Signup JS
   js/signup.js
   ============================================ */

var API = 'http://localhost:3000/api';

function signupUser() {
  var username = document.getElementById("username").value.trim();
  var email    = document.getElementById("email").value.trim();
  var age      = parseInt(document.getElementById("age").value.trim()) || 0;
  var password = document.getElementById("password").value.trim();
  var confirm  = document.getElementById("confirmPassword").value.trim();

  if (username === "" || email === "" || password === "" || age === 0) {
    alert("Please fill in all fields including age.");
    return;
  }

  if (password !== confirm) {
    alert("Passwords do not match.");
    return;
  }

  fetch(API + '/auth/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: username, email: email, password: password, age: age })
  })
  .then(function(res) { return res.json().then(function(data) { return { ok: res.ok, data: data }; }); })
  .then(function(result) {
    if (!result.ok) {
      alert(result.data.error || "Signup failed.");
      return;
    }
    localStorage.setItem("token",    result.data.token);
    localStorage.setItem("username", result.data.user.name);
    localStorage.setItem("email",    result.data.user.email);
    localStorage.setItem("user_id",  result.data.user.user_id);
    window.location.href = "../pages/dashboard.html";
  })
  .catch(function(err) {
    alert("Could not connect to server. Make sure the backend is running.");
    console.error(err);
  });
}
