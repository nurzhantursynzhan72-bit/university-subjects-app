// Пайдаланушы мәліметтерін сақтау үшін
let currentUser = null;

/**
 * 1. Жүйеге кіру (Login)
 */
async function login() {
    const userVal = document.getElementById('username').value;
    const passVal = document.getElementById('password').value;
    const errorEl = document.getElementById('loginError');

    // Валидация
    if (!userVal || !passVal) {
        errorEl.innerText = "Логин мен парольді толтырыңыз!";
        errorEl.classList.remove('hidden');
        return;
    }

    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: userVal, password: passVal })
        });

        const data = await response.json();

        if (data.ok) {
            currentUser = data.user;
            
            // Интерфейсті ауыстыру
            document.getElementById('loginSection').classList.add('hidden');
            document.getElementById('dashboardSection').classList.remove('hidden');
            
            // Пайдаланушы атын шығару
            document.getElementById('userDisplay').innerText = currentUser.username;
            
            // localStorage-қа уақытша сақтап қою (рефреш жасағанда жоғалмауы үшін)
            localStorage.setItem('username', currentUser.username);
            
            // Курстарды жүктеуді бастау
            loadCourses(); 
        } else {
            errorEl.innerText = data.error || "Логин немесе пароль қате!";
            errorEl.classList.remove('hidden');
        }
    } catch (err) {
        console.error("Login қатесі:", err);
        errorEl.innerText = "Сервермен байланыс үзілді.";
        errorEl.classList.remove('hidden');
    }
}

/**
 * 2. Курстарды базадан жүктеу
 */
async function loadCourses() {
    const select = document.getElementById('courseSelect');
    try {
        const response = await fetch('/api/courses');
        const data = await response.json();

        if (data.ok) {
            // Тізімді тазалау (қайталанбауы үшін)
            select.innerHTML = '<option value="">-- Курсты таңдаңыз --</option>';
            
            data.courses.forEach(course => {
                const option = document.createElement('option');
                option.value = course.id;
                option.textContent = course.name;
                select.appendChild(option);
            });
        }
    } catch (err) { 
        console.error("Courses load error:", err); 
    }
}

/**
 * 3. Топтарды динамикалық жүктеу (Курс таңдалғанда шақырылады)
 */
async function loadGroups() {
    const courseId = document.getElementById('courseSelect').value;
    const groupSelect = document.getElementById('groupSelect');

    if (!courseId) {
        groupSelect.innerHTML = '<option value="">-- Алдымен курсты таңдаңыз --</option>';
        groupSelect.disabled = true;
        return;
    }

    try {
        const response = await fetch(`/api/groups?courseId=${courseId}`);
        const data = await response.json();

        groupSelect.innerHTML = '<option value="">-- Топты таңдаңыз --</option>';
        if (data.ok && data.groups.length > 0) {
            data.groups.forEach(group => {
                const option = document.createElement('option');
                option.value = group.id;
                option.textContent = group.name;
                groupSelect.appendChild(option);
            });
            groupSelect.disabled = false;
        } else {
            groupSelect.innerHTML = '<option value="">Бұл курста топтар жоқ</option>';
            groupSelect.disabled = true;
        }
    } catch (err) { 
        console.error("Groups load error:", err); 
    }
}

/**
 * 4. Таңдауды сақтау және Dashboard-қа бағыттау
 */
function saveSelection() {
    const courseSelect = document.getElementById('courseSelect');
    const groupSelect = document.getElementById('groupSelect');
    const msg = document.getElementById('selectionMsg');

    if (!groupSelect.value || groupSelect.value === "") {
        msg.innerText = "Қате: Топты таңдаңыз!";
        msg.className = "msg bad";
        msg.classList.remove('hidden');
        return;
    }

    const courseName = courseSelect.selectedOptions[0].text;
    const groupName = groupSelect.selectedOptions[0].text;

    // Деректерді localStorage-қа біржола сақтау
    localStorage.setItem('selectedCourse', courseName);
    localStorage.setItem('selectedGroup', groupName);
    
    // Егер currentUser болмаса (рефреш жағдайында), localStorage-тан алу
    const storedUser = localStorage.getItem('username');
    if (!storedUser) localStorage.setItem('username', 'admin');

    msg.innerText = `Сәтті! ${groupName} тобына бағытталуда...`;
    msg.className = "msg ok";
    msg.classList.remove('hidden');

    // Психологиялық эффект үшін азғантай кідіріспен бағыттау
    setTimeout(() => {
        window.location.href = '/dashboard.html';
    }, 1200);
}