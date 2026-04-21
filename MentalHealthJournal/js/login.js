/* ============================================
   MindfulSpace - Login JS
   js/login.js
   ============================================ */

var API = 'http://localhost:3000/api';

function loginUser() {
  var email    = document.getElementById("email").value.trim();
  var password = document.getElementById("password").value.trim();

  if (email === "" || password === "") {
    alert("Please enter email and password");
    return;
  }

  fetch(API + '/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email, password: password })
  })
  .then(function(res) { return res.json().then(function(data) { return { ok: res.ok, data: data }; }); })
  .then(function(result) {
    if (!result.ok) {
      alert(result.data.error || "Invalid Email or Password");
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
