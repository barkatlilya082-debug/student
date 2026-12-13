const KEYS = {
    students: "sms_students",
    courses: "sms_courses",
    grades: "sms_grades"
};

function readStorage(key) {
    try {
        const value = JSON.parse(localStorage.getItem(key));
        return Array.isArray(value) ? value : [];
    } catch {
        return [];
    }
}

let students = readStorage(KEYS.students);
let courses = readStorage(KEYS.courses);
let grades = readStorage(KEYS.grades);

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function saveData() {
    localStorage.setItem(KEYS.students, JSON.stringify(students));
    localStorage.setItem(KEYS.courses, JSON.stringify(courses));
    localStorage.setItem(KEYS.grades, JSON.stringify(grades));
}

function showToast(message, error = false) {
    const toast = document.getElementById("toast");
    document.getElementById("toast-message").textContent = message;
    document.getElementById("toast-icon").textContent = error ? "❌" : "✅";
    toast.classList.toggle("error", error);
    toast.classList.add("show");
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function openModal(id) {
    const modal = document.getElementById(id);
    modal.classList.add("active");
    document.body.classList.add("modal-open");
}

function closeModal(id) {
    const modal = document.getElementById(id);
    modal.classList.remove("active");
    if (!document.querySelector(".modal.active")) document.body.classList.remove("modal-open");
}

document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", () => {
        document.querySelectorAll(".nav-link").forEach(item => item.classList.remove("active"));
        document.querySelectorAll(".section").forEach(section => section.classList.remove("active"));
        link.classList.add("active");
        document.getElementById(link.dataset.section)?.classList.add("active");
        updateAll();
    });
});

function openStudentModal(id = "") {
    document.getElementById("student-id").value = id;
    document.getElementById("student-modal-title").textContent = id ? "تعديل بيانات الطالب" : "إضافة طالب جديد";
    if (id) {
        const student = students.find(item => item.id === id);
        if (!student) return;
        document.getElementById("student-number").value = student.number;
        document.getElementById("student-name").value = student.name;
        document.getElementById("student-email").value = student.email || "";
        document.getElementById("student-department").value = student.department;
        document.getElementById("student-year").value = student.year;
        document.getElementById("student-phone").value = student.phone || "";
    } else {
        ["student-number", "student-name", "student-email", "student-phone"].forEach(field =>
            document.getElementById(field).value = ""
        );
    }
    openModal("student-modal");
}

function saveStudent() {
    const id = document.getElementById("student-id").value;
    const number = document.getElementById("student-number").value.trim();
    const name = document.getElementById("student-name").value.trim();
    const email = document.getElementById("student-email").value.trim();
    const department = document.getElementById("student-department").value;
    const year = document.getElementById("student-year").value;
    const phone = document.getElementById("student-phone").value.trim();
    if (!number || !name) return showToast("الرجاء ملء الحقول الإلزامية", true);
    if (students.some(student => student.number === number && student.id !== id))
        return showToast("الرقم الجامعي موجود مسبقاً", true);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
        return showToast("صيغة البريد الإلكتروني غير صحيحة", true);

    if (id) {
        const index = students.findIndex(student => student.id === id);
        if (index < 0) return showToast("تعذر العثور على الطالب", true);
        students[index] = { ...students[index], number, name, email, department, year, phone };
        showToast("تم تعديل بيانات الطالب بنجاح");
    } else {
        students.push({
            id: String(Date.now()), number, name, email, department, year, phone,
            createdAt: new Date().toISOString()
        });
        showToast("تمت إضافة الطالب بنجاح");
    }
    saveData();
    closeModal("student-modal");
    updateAll();
}

function deleteStudent(id) {
    if (!confirm("هل تريد حذف الطالب وجميع درجاته؟")) return;
    students = students.filter(student => student.id !== id);
    grades = grades.filter(grade => grade.studentId !== id);
    saveData();
    showToast("تم حذف الطالب");
    updateAll();
}

function renderStudents(filter = "") {
    const query = filter.trim().toLowerCase();
    const data = query ? students.filter(student =>
        student.name.toLowerCase().includes(query) || student.number.toLowerCase().includes(query)
    ) : students;
    const tbody = document.getElementById("students-table");
    tbody.innerHTML = data.length ? data.map(student => `
        <tr>
            <td><strong>${escapeHtml(student.number)}</strong></td>
            <td>${escapeHtml(student.name)}</td>
            <td>${escapeHtml(student.email || "-")}</td>
            <td><span class="badge badge-info">${escapeHtml(student.department)}</span></td>
            <td>${escapeHtml(student.year)}</td>
            <td>
                <button class="btn btn-warning btn-sm" onclick="openStudentModal('${escapeHtml(student.id)}')">تعديل</button>
                <button class="btn btn-danger btn-sm" onclick="deleteStudent('${escapeHtml(student.id)}')">حذف</button>
            </td>
        </tr>
    `).join("") : '<tr><td colspan="6"><div class="empty-state"><div class="icon">👥</div><p>لا يوجد طلاب حالياً</p></div></td></tr>';
}

function filterStudents() {
    renderStudents(document.getElementById("student-filter").value);
}

function openCourseModal(id = "") {
    document.getElementById("course-id").value = id;
    document.getElementById("course-modal-title").textContent = id ? "تعديل المادة" : "إضافة مادة جديدة";
    if (id) {
        const course = courses.find(item => item.id === id);
        if (!course) return;
        document.getElementById("course-code").value = course.code;
        document.getElementById("course-name").value = course.name;
        document.getElementById("course-credits").value = course.credits;
        document.getElementById("course-department").value = course.department;
    } else {
        document.getElementById("course-code").value = "";
        document.getElementById("course-name").value = "";
        document.getElementById("course-credits").value = 3;
    }
    openModal("course-modal");
}

function saveCourse() {
    const id = document.getElementById("course-id").value;
    const code = document.getElementById("course-code").value.trim();
    const name = document.getElementById("course-name").value.trim();
    const credits = Number(document.getElementById("course-credits").value);
    const department = document.getElementById("course-department").value;
    if (!code || !name || !credits) return showToast("الرجاء ملء الحقول الإلزامية", true);
    if (courses.some(course => course.code.toLowerCase() === code.toLowerCase() && course.id !== id))
        return showToast("رمز المادة موجود مسبقاً", true);
    if (id) {
        const index = courses.findIndex(course => course.id === id);
        courses[index] = { ...courses[index], code, name, credits, department };
        showToast("تم تعديل المادة بنجاح");
    } else {
        courses.push({ id: String(Date.now()), code, name, credits, department });
        showToast("تمت إضافة المادة بنجاح");
    }
    saveData();
    closeModal("course-modal");
    updateAll();
}

function deleteCourse(id) {
    if (!confirm("هل تريد حذف المادة وجميع درجاتها؟")) return;
    courses = courses.filter(course => course.id !== id);
    grades = grades.filter(grade => grade.courseId !== id);
    saveData();
    showToast("تم حذف المادة");
    updateAll();
}

function renderCourses() {
    document.getElementById("courses-table").innerHTML = courses.length ? courses.map(course => `
        <tr>
            <td><strong>${escapeHtml(course.code)}</strong></td>
            <td>${escapeHtml(course.name)}</td>
            <td>${escapeHtml(course.credits)}</td>
            <td><span class="badge badge-info">${escapeHtml(course.department)}</span></td>
            <td>
                <button class="btn btn-warning btn-sm" onclick="openCourseModal('${escapeHtml(course.id)}')">تعديل</button>
                <button class="btn btn-danger btn-sm" onclick="deleteCourse('${escapeHtml(course.id)}')">حذف</button>
            </td>
        </tr>
    `).join("") : '<tr><td colspan="5"><div class="empty-state"><div class="icon">📚</div><p>لا توجد مواد حالياً</p></div></td></tr>';
}

function openGradeModal() {
    const studentSelect = document.getElementById("grade-student");
    const courseSelect = document.getElementById("grade-course");
    studentSelect.innerHTML = students.length ? students.map(student =>
        `<option value="${escapeHtml(student.id)}">${escapeHtml(student.name)} (${escapeHtml(student.number)})</option>`
    ).join("") : '<option value="">لا يوجد طلاب</option>';
    courseSelect.innerHTML = courses.length ? courses.map(course =>
        `<option value="${escapeHtml(course.id)}">${escapeHtml(course.name)} (${escapeHtml(course.code)})</option>`
    ).join("") : '<option value="">لا توجد مواد</option>';
    document.getElementById("grade-value").value = "";
    openModal("grade-modal");
}

function saveGrade() {
    const studentId = document.getElementById("grade-student").value;
    const courseId = document.getElementById("grade-course").value;
    const value = Number(document.getElementById("grade-value").value);
    if (!studentId || !courseId || document.getElementById("grade-value").value === "")
        return showToast("الرجاء ملء جميع الحقول", true);
    if (value < 0 || value > 20) return showToast("الدرجة يجب أن تكون بين 0 و 20", true);
    grades.push({
        id: String(Date.now()), studentId, courseId, value,
        date: new Date().toLocaleDateString("ar-DZ")
    });
    saveData();
    closeModal("grade-modal");
    showToast("تمت إضافة الدرجة بنجاح");
    updateAll();
}

function deleteGrade(id) {
    if (!confirm("هل تريد حذف هذه الدرجة؟")) return;
    grades = grades.filter(grade => grade.id !== id);
    saveData();
    showToast("تم حذف الدرجة");
    updateAll();
}

function gradeLabel(value) {
    if (value >= 16) return ["ممتاز", "badge-success"];
    if (value >= 14) return ["جيد جداً", "badge-success"];
    if (value >= 12) return ["جيد", "badge-info"];
    if (value >= 10) return ["مقبول", "badge-warning"];
    return ["راسب", "badge-danger"];
}

function renderGrades() {
    document.getElementById("grades-table").innerHTML = grades.length ? grades.map(grade => {
        const student = students.find(item => item.id === grade.studentId);
        const course = courses.find(item => item.id === grade.courseId);
        const [label, badge] = gradeLabel(Number(grade.value));
        return `
            <tr>
                <td>${escapeHtml(student?.name || "محذوف")}</td>
                <td>${escapeHtml(course?.name || "محذوفة")}</td>
                <td><strong>${escapeHtml(grade.value)} / 20</strong></td>
                <td><span class="badge ${badge}">${label}</span></td>
                <td>${escapeHtml(grade.date)}</td>
                <td><button class="btn btn-danger btn-sm" onclick="deleteGrade('${escapeHtml(grade.id)}')">حذف</button></td>
            </tr>`;
    }).join("") : '<tr><td colspan="6"><div class="empty-state"><div class="icon">📝</div><p>لا توجد درجات مسجلة</p></div></td></tr>';
}

function searchStudent() {
    const query = document.getElementById("search-input").value.trim().toLowerCase();
    const result = document.getElementById("search-result");
    if (!query) {
        result.innerHTML = '<p style="color:var(--muted)">أدخل الاسم أو الرقم الجامعي للبحث</p>';
        return;
    }
    const found = students.filter(student =>
        student.name.toLowerCase().includes(query) || student.number.toLowerCase().includes(query)
    );
    if (!found.length) {
        result.innerHTML = '<div class="empty-state"><div class="icon">🔍</div><p>لم يتم العثور على طالب</p></div>';
        return;
    }
    result.innerHTML = found.map(student => {
        const studentGrades = grades.filter(grade => grade.studentId === student.id);
        const avg = studentGrades.length ?
            (studentGrades.reduce((sum, grade) => sum + Number(grade.value), 0) / studentGrades.length).toFixed(2) : "-";
        return `
            <div class="card">
                <div class="card-header"><h3>${escapeHtml(student.name)}</h3><span class="badge badge-info">${escapeHtml(student.number)}</span></div>
                <div class="card-body">
                    <div class="form-grid">
                        <div><strong>القسم:</strong> ${escapeHtml(student.department)}</div>
                        <div><strong>السنة:</strong> ${escapeHtml(student.year)}</div>
                        <div><strong>البريد:</strong> ${escapeHtml(student.email || "-")}</div>
                        <div><strong>الهاتف:</strong> ${escapeHtml(student.phone || "-")}</div>
                        <div><strong>متوسط الدرجات:</strong> ${escapeHtml(avg)}</div>
                    </div>
                </div>
            </div>`;
    }).join("");
}

function updateDashboard() {
    document.getElementById("stat-students").textContent = students.length;
    document.getElementById("stat-courses").textContent = courses.length;
    document.getElementById("stat-grades").textContent = grades.length;
    document.getElementById("stat-avg").textContent = grades.length ?
        (grades.reduce((sum, grade) => sum + Number(grade.value), 0) / grades.length).toFixed(1) : "0";
    const recent = [...students].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)).slice(0, 5);
    document.getElementById("recent-students").innerHTML = recent.length ? recent.map(student => `
        <tr>
            <td>${escapeHtml(student.number)}</td>
            <td>${escapeHtml(student.name)}</td>
            <td>${escapeHtml(student.department)}</td>
            <td>${escapeHtml(student.year)}</td>
        </tr>`).join("") : '<tr><td colspan="4" style="text-align:center;color:var(--muted)">لا يوجد طلاب بعد</td></tr>';
}

function updateAll() {
    updateDashboard();
    renderStudents(document.getElementById("student-filter")?.value || "");
    renderCourses();
    renderGrades();
}

function initialize() {
    if (!students.length && !courses.length) {
        students = [
            { id: "1", number: "2024001", name: "أحمد بن علي", email: "ahmed@univ.dz", department: "هندسة البرمجيات", year: "الرابعة", phone: "0555123456", createdAt: new Date().toISOString() },
            { id: "2", number: "2024002", name: "سارة محمد", email: "sara@univ.dz", department: "علوم الحاسوب", year: "الثالثة", phone: "0666789012", createdAt: new Date().toISOString() }
        ];
        courses = [
            { id: "1", code: "SE401", name: "إدارة المشاريع الرشيقة", credits: 3, department: "هندسة البرمجيات" },
            { id: "2", code: "SE402", name: "هندسة البرمجيات المتقدمة", credits: 4, department: "هندسة البرمجيات" }
        ];
        grades = [
            { id: "1", studentId: "1", courseId: "1", value: 16.5, date: new Date().toLocaleDateString("ar-DZ") },
            { id: "2", studentId: "2", courseId: "2", value: 15.5, date: new Date().toLocaleDateString("ar-DZ") }
        ];
        saveData();
    }
    updateAll();
}

document.querySelectorAll(".modal").forEach(modal => {
    modal.addEventListener("click", event => {
        if (event.target === modal) closeModal(modal.id);
    });
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        document.querySelectorAll(".modal.active").forEach(modal => closeModal(modal.id));
    }
});

document.getElementById("search-input")?.addEventListener("keydown", event => {
    if (event.key === "Enter") searchStudent();
});

initialize();
