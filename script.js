document.getElementById('loginForm').addEventListener('submit', function(e) {
    e.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    // Simple demo auth (in real app, use secure backend)
    if (username === 'user' && password === 'pass') {
        localStorage.setItem('loggedIn', 'true');
        window.location.href = 'dashboard.html';
    } else {
        document.getElementById('errorMsg').textContent = 'Invalid credentials!';
    }
});