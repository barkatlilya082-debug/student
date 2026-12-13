// ====================== Data Storage ======================
const STORAGE_KEYS = {
    students: 'sms_students',
    courses: 'sms_courses',
    grades: 'sms_grades'
};

function readStorage(key) {
    try {
        const value = JSON.parse(localStorage.getItem(key));
        return Array.isArray(value) ? value : [];
    } catch (error) {
        return [];
    }
}

let students = readStorage(STORAGE_KEYS.students);
let courses = readStorage(STORAGE_KEYS.courses);
let grades = readStorage(STORAGE_KEYS.grades);

// ====================== Utilities ======================
function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function saveStorage() {
    localStorage.setItem(STORAGE_KEYS.students, JSON.stringify(students));
    localStorage.setItem(STORAGE_KEYS.courses, JSON.stringify(courses));
    localStorage.setItem(STORAGE_KEYS.grades, JSON.stringify(grades));
}

function showToast(message, isError = false) {
    const toast = document.getElementById('toast');
    document.getElementById('toast-message').textContent = message;
    document.getElementById('toast-icon').textContent = isError ? '❌' : '✅';
    toast.classList.toggle('error', isError);
    toast.classList.add('show');

    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => toast.classList.remove('show'), 3000);
}

function openModal(id) {
    const modal = document.getElementById(id);
    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');

    const firstField = modal.querySelector('input:not([type="hidden"]), select');
    if (firstField) window.setTimeout(() => firstField.focus(), 50);
}

function closeModal(id) {
    const modal = document.getElementById(id);
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
    if (!document.querySelector('.modal.active')) document.body.classList.remove('modal-open');
}

function getGradeLabel(value) {
    if (value >= 16) return { text: 'ممتاز', class: 'badge-success' };
    if (value >= 14) return { text: 'جيد جداً', class: 'badge-success' };
    if (value >= 12) return { text: 'جيد', class: 'badge-info' };
    if (value >= 10) return { text: 'مقبول', class: 'badge-warning' };
    return { text: 'راسب', class: 'badge-danger' };
}

// ====================== Navigation ======================
document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
        document.querySelectorAll('.nav-link').forEach(item => item.classList.remove('active'));
        document.querySelectorAll('.section').forEach(section => section.classList.remove('active'));

        link.classList.add('active');
        const section = document.getElementById(link.dataset.section);
        if (section) section.classList.add('active');

        if (link.dataset.section === 'dashboard') updateDashboard();
        if (link.dataset.section === 'students') renderStudents();
        if (link.dataset.section === 'courses') renderCourses();
        if (link.dataset.section === 'grades') renderGrades();
    });
});

// ====================== Students ======================
function openStudentModal(id = null) {
    document.getElementById('student-id').value = id || '';
    document.getElementById('student-modal-title').textContent =
        id ? 'تعديل بيانات الطالب' : 'إضافة طالب جديد';

    if (id) {
        const student = students.find(item => item.id === id);
        if (!student) {
            showToast('تعذر العثور على الطالب', true);
            return;
        }
        document.getElementById('student-number').value = student.number;
        document.getElementById('student-name').value = student.name;
        document.getElementById('student-email').value = student.email || '';
        document.getElementById('student-department').value = student.department;
        document.getElementById('student-year').value = student.year;
        document.getElementById('student-phone').value = student.phone || '';
    } else {
        ['student-number', 'student-name', 'student-email', 'student-phone'].forEach(fieldId => {
            document.getElementById(fieldId).value = '';
        });
    }
    openModal('student-modal');
}

function saveStudent() {
    const id = document.getElementById('student-id').value;
    const number = document.getElementById('student-number').value.trim();
    const name = document.getElementById('student-name').value.trim();
    const email = document.getElementById('student-email').value.trim();
    const department = document.getElementById('student-department').value;
    const year = document.getElementById('student-year').value;
    const phone = document.getElementById('student-phone').value.trim();

    if (!number || !name) {
        showToast('الرجاء ملء الحقول الإلزامية', true);
        return;
    }

    if (students.some(student => student.number === number && student.id !== id)) {
        showToast('الرقم الجامعي موجود مسبقاً', true);
        return;
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showToast('صيغة البريد الإلكتروني غير صحيحة', true);
        return;
    }

    if (id) {
        const index = students.findIndex(student => student.id === id);
        if (index === -1) {
            showToast('تعذر تعديل الطالب', true);
            return;
        }
        students[index] = { ...students[index], number, name, email, department, year, phone };
        showToast('تم تعديل بيانات الطالب بنجاح');
    } else {
        students.push({
            id: String(Date.now()),
            number,
            name,
            email,
            department,
            year,
            phone,
            createdAt: new Date().toISOString()
        });
        showToast('تم إضافة الطالب بنجاح');
    }

    saveStorage();
    closeModal('student-modal');
    renderStudents(document.getElementById('student-filter').value);
    updateDashboard();
}

function deleteStudent(id) {
    if (!window.confirm('هل أنت متأكد من حذف هذا الطالب وجميع درجاته؟')) return;
    students = students.filter(student => student.id !== id);
    grades = grades.filter(grade => grade.studentId !== id);
    saveStorage();
    showToast('تم حذف الطالب');
    renderStudents(document.getElementById('student-filter').value);
    updateDashboard();
}

function renderStudents(filter = '') {
    const tbody = document.getElementById('students-table');
    const query = filter.trim().toLowerCase();
    const data = query
        ? students.filter(student =>
            student.name.toLowerCase().includes(query) ||
            student.number.toLowerCase().includes(query))
        : students;

    if (data.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state"><div class="icon">👥</div><p>لا يوجد طلاب حالياً</p></div></td></tr>`;
        return;
    }

    tbody.innerHTML = data.map(student => `
        <tr>
            <td><strong>${escapeHtml(student.number)}</strong></td>
            <td>${escapeHtml(student.name)}</td>
            <td>${escapeHtml(student.email || '-')}</td>
            <td><span class="badge badge-info">${escapeHtml(student.department)}</span></td>
            <td>${escapeHtml(student.year)}</td>
            <td class="actions">
                <button class="btn btn-warning btn-sm" onclick="openStudentModal('${escapeHtml(student.id)}')">تعديل</button>
                <button class="btn btn-danger btn-sm" onclick="deleteStudent('${escapeHtml(student.id)}')">حذف</button>
            </td>
        </tr>
    `).join('');
}

function filterStudents() {
    renderStudents(document.getElementById('student-filter').value);
}

// ====================== Courses ======================
function openCourseModal(id = null) {
    document.getElementById('course-id').value = id || '';
    document.getElementById('course-modal-title').textContent =
        id ? 'تعديل المادة' : 'إضافة مادة جديدة';

    if (id) {
        const course = courses.find(item => item.id === id);
        if (!course) {
            showToast('تعذر العثور على المادة', true);
            return;
        }
        document.getElementById('course-code').value = course.code;
        document.getElementById('course-name').value = course.name;
        document.getElementById('course-credits').value = course.credits;
        document.getElementById('course-department').value = course.department;
    } else {
        document.getElementById('course-code').value = '';
        document.getElementById('course-name').value = '';
        document.getElementById('course-credits').value = 3;
    }
    openModal('course-modal');
}

function saveCourse() {
    const id = document.getElementById('course-id').value;
    const code = document.getElementById('course-code').value.trim();
    const name = document.getElementById('course-name').value.trim();
    const credits = Number.parseInt(document.getElementById('course-credits').value, 10);
    const department = document.getElementById('course-department').value;

    if (!code || !name || Number.isNaN(credits)) {
        showToast('الرجاء ملء الحقول الإلزامية', true);
        return;
    }

    if (credits < 1 || credits > 6) {
        showToast('عدد الوحدات يجب أن يكون بين 1 و 6', true);
        return;
    }

    if (courses.some(course => course.code.toLowerCase() === code.toLowerCase() && course.id !== id)) {
        showToast('رمز المادة موجود مسبقاً', true);
        return;
    }

    if (id) {
        const index = courses.findIndex(course => course.id === id);
        if (index === -1) {
            showToast('تعذر تعديل المادة', true);
            return;
        }
        courses[index] = { ...courses[index], code, name, credits, department };
        showToast('تم تعديل المادة بنجاح');
    } else {
        courses.push({ id: String(Date.now()), code, name, credits, department });
        showToast('تم إضافة المادة بنجاح');
    }

    saveStorage();
    closeModal('course-modal');
    renderCourses();
    updateDashboard();
}

function deleteCourse(id) {
    if (!window.confirm('هل أنت متأكد من حذف هذه المادة وجميع درجاتها؟')) return;
    courses = courses.filter(course => course.id !== id);
    grades = grades.filter(grade => grade.courseId !== id);
    saveStorage();
    showToast('تم حذف المادة');
    renderCourses();
    updateDashboard();
}

function renderCourses() {
    const tbody = document.getElementById('courses-table');

    if (courses.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state"><div class="icon">📚</div><p>لا توجد مواد حالياً</p></div></td></tr>`;
        return;
    }

    tbody.innerHTML = courses.map(course => `
        <tr>
            <td><strong>${escapeHtml(course.code)}</strong></td>
            <td>${escapeHtml(course.name)}</td>
            <td>${escapeHtml(course.credits)}</td>
            <td><span class="badge badge-info">${escapeHtml(course.department)}</span></td>
            <td class="actions">
                <button class="btn btn-warning btn-sm" onclick="openCourseModal('${escapeHtml(course.id)}')">تعديل</button>
                <button class="btn btn-danger btn-sm" onclick="deleteCourse('${escapeHtml(course.id)}')">حذف</button>
            </td>
        </tr>
    `).join('');
}

// ====================== Grades ======================
function openGradeModal() {
    const studentSelect = document.getElementById('grade-student');
    const courseSelect = document.getElementById('grade-course');

    studentSelect.innerHTML = students.length
        ? students.map(student =>
            `<option value="${escapeHtml(student.id)}">${escapeHtml(student.name)} (${escapeHtml(student.number)})</option>`
        ).join('')
        : '<option value="">لا يوجد طلاب</option>';

    courseSelect.innerHTML = courses.length
        ? courses.map(course =>
            `<option value="${escapeHtml(course.id)}">${escapeHtml(course.name)} (${escapeHtml(course.code)})</option>`
        ).join('')
        : '<option value="">لا توجد مواد</option>';

    document.getElementById('grade-value').value = '';
    openModal('grade-modal');
}

function saveGrade() {
    const studentId = document.getElementById('grade-student').value;
    const courseId = document.getElementById('grade-course').value;
    const value = Number.parseFloat(document.getElementById('grade-value').value);

    if (!studentId || !courseId || Number.isNaN(value)) {
        showToast('الرجاء ملء جميع الحقول', true);
        return;
    }

    if (value < 0 || value > 20) {
        showToast('الدرجة يجب أن تكون بين 0 و 20', true);
        return;
    }

    grades.push({
        id: String(Date.now()),
        studentId,
        courseId,
        value,
        date: new Date().toLocaleDateString('ar-DZ')
    });

    saveStorage();
    closeModal('grade-modal');
    showToast('تم إضافة الدرجة بنجاح');
    renderGrades();
    updateDashboard();
}

function deleteGrade(id) {
    if (!window.confirm('هل أنت متأكد من حذف هذه الدرجة؟')) return;
    grades = grades.filter(grade => grade.id !== id);
    saveStorage();
    showToast('تم حذف الدرجة');
    renderGrades();
    updateDashboard();
}

function renderGrades() {
    const tbody = document.getElementById('grades-table');

    if (grades.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state"><div class="icon">📝</div><p>لا توجد درجات مسجلة</p></div></td></tr>`;
        return;
    }

    tbody.innerHTML = grades.map(grade => {
        const student = students.find(item => item.id === grade.studentId);
        const course = courses.find(item => item.id === grade.courseId);
        const label = getGradeLabel(grade.value);

        return `
            <tr>
                <td>${escapeHtml(student ? student.name : 'محذوف')}</td>
                <td>${escapeHtml(course ? course.name : 'محذوفة')}</td>
                <td><strong>${escapeHtml(grade.value)}/20</strong></td>
                <td><span class="badge ${label.class}">${label.text}</span></td>
                <td>${escapeHtml(grade.date)}</td>
                <td>
                    <button class="btn btn-danger btn-sm" onclick="deleteGrade('${escapeHtml(grade.id)}')">حذف</button>
                </td>
            </tr>
        `;
    }).join('');
}

// ====================== Search ======================
function searchStudent() {
    const query = document.getElementById('search-input').value.trim().toLowerCase();
    const resultDiv = document.getElementById('search-result');

    if (!query) {
        resultDiv.innerHTML = '<p style="color:var(--text-muted)">أدخل كلمة للبحث...</p>';
        return;
    }

    const found = students.filter(student =>
        student.name.toLowerCase().includes(query) ||
        student.number.toLowerCase().includes(query));

    if (found.length === 0) {
        resultDiv.innerHTML = `
            <div class="empty-state">
                <div class="icon">🔍</div>
                <p>لم يتم العثور على أي طالب</p>
            </div>`;
        return;
    }

    resultDiv.innerHTML = found.map(student => {
        const studentGrades = grades.filter(grade => grade.studentId === student.id);
        const average = studentGrades.length
            ? (studentGrades.reduce((sum, grade) => sum + Number(grade.value), 0) / studentGrades.length).toFixed(2)
            : '-';

        const gradesTable = studentGrades.length ? `
            <h4 style="margin:20px 0 10px;">الدرجات</h4>
            <div class="table-responsive">
                <table>
                    <thead><tr><th>المادة</th><th>الدرجة</th><th>التقدير</th></tr></thead>
                    <tbody>
                        ${studentGrades.map(grade => {
                            const course = courses.find(item => item.id === grade.courseId);
                            const label = getGradeLabel(grade.value);
                            return `
                                <tr>
                                    <td>${escapeHtml(course ? course.name : '-')}</td>
                                    <td>${escapeHtml(grade.value)} / 20</td>
                                    <td><span class="badge ${label.class}">${label.text}</span></td>
                                </tr>`;
                        }).join('')}
                    </tbody>
                </table>
            </div>
        ` : '<p style="margin-top:15px;color:var(--text-muted)">لا توجد درجات لهذا الطالب</p>';

        return `
            <div class="card" style="margin-bottom:20px;">
                <div class="card-header">
                    <h3>${escapeHtml(student.name)}</h3>
                    <span class="badge badge-info">${escapeHtml(student.number)}</span>
                </div>
                <div class="card-body">
                    <div class="form-grid">
                        <div><strong>القسم:</strong> ${escapeHtml(student.department)}</div>
                        <div><strong>السنة:</strong> ${escapeHtml(student.year)}</div>
                        <div><strong>البريد:</strong> ${escapeHtml(student.email || '-')}</div>
                        <div><strong>الهاتف:</strong> ${escapeHtml(student.phone || '-')}</div>
                        <div><strong>متوسط الدرجات:</strong> ${escapeHtml(average)}</div>
                    </div>
                    ${gradesTable}
                </div>
            </div>`;
    }).join('');
}

// ====================== Dashboard ======================
function updateDashboard() {
    document.getElementById('stat-students').textContent = students.length;
    document.getElementById('stat-courses').textContent = courses.length;
    document.getElementById('stat-grades').textContent = grades.length;

    const average = grades.length
        ? (grades.reduce((sum, grade) => sum + Number(grade.value), 0) / grades.length).toFixed(1)
        : 0;
    document.getElementById('stat-avg').textContent = average;

    const recent = [...students]
        .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
        .slice(0, 5);
    const tbody = document.getElementById('recent-students');

    if (recent.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;color:var(--text-muted)">لا يوجد طلاب بعد</td></tr>';
    } else {
        tbody.innerHTML = recent.map(student => `
            <tr>
                <td>${escapeHtml(student.number)}</td>
                <td>${escapeHtml(student.name)}</td>
                <td>${escapeHtml(student.department)}</td>
                <td>${escapeHtml(student.year)}</td>
            </tr>
        `).join('');
    }
}

// ====================== Initialization ======================
function addSampleDataIfEmpty() {
    if (students.length > 0 || courses.length > 0) return;

    students = [
        { id: '1', number: '2024001', name: 'أحمد بن علي', email: 'ahmed@univ.dz', department: 'هندسة البرمجيات', year: 'الرابعة', phone: '0555123456', createdAt: new Date().toISOString() },
        { id: '2', number: '2024002', name: 'سارة محمد', email: 'sara@univ.dz', department: 'علوم الحاسوب', year: 'الثالثة', phone: '0666789012', createdAt: new Date().toISOString() }
    ];
    courses = [
        { id: '1', code: 'SE401', name: 'إدارة المشاريع الرشيقة', credits: 3, department: 'هندسة البرمجيات' },
        { id: '2', code: 'SE402', name: 'هندسة البرمجيات المتقدمة', credits: 4, department: 'هندسة البرمجيات' },
        { id: '3', code: 'CS301', name: 'قواعد البيانات', credits: 3, department: 'علوم الحاسوب' }
    ];
    grades = [
        { id: '1', studentId: '1', courseId: '1', value: 16.5, date: new Date().toLocaleDateString('ar-DZ') },
        { id: '2', studentId: '1', courseId: '2', value: 14, date: new Date().toLocaleDateString('ar-DZ') },
        { id: '3', studentId: '2', courseId: '3', value: 15.5, date: new Date().toLocaleDateString('ar-DZ') }
    ];
    saveStorage();
}

document.querySelectorAll('.modal').forEach(modal => {
    modal.setAttribute('aria-hidden', 'true');
    modal.addEventListener('click', event => {
        if (event.target === modal) closeModal(modal.id);
    });
});

document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
        document.querySelectorAll('.modal.active').forEach(modal => closeModal(modal.id));
    }
});

document.getElementById('search-input').addEventListener('keydown', event => {
    if (event.key === 'Enter') searchStudent();
});

addSampleDataIfEmpty();
updateDashboard();
renderStudents();
renderCourses();
renderGrades();

