'use strict';
let courses = [];
const $ = (s) => document.querySelector(s);
const list = $('#courseList');
const statusEl = $('#status');
const searchInput = $('#searchInput');
const categoryFilter = $('#categoryFilter');
const priceFilter = $('#priceFilter');
const sortFilter = $('#sortFilter');
const modal = $('#courseModal');
const resultCount = $('#resultCount');
const filterHint = $('#filterHint');

const pagination = $('#coursePagination');
const pageSize = 6;
let currentPage = 1;
let filteredCourses = [];
let showingFavorites = false;


const FAVORITES_KEY = 'educourse_favorite_courses';

function getFavoriteIds() {
    try {
        return JSON.parse(
            localStorage.getItem(FAVORITES_KEY) || '[]'
        );
    } catch (error) {
        return [];
    }
}

function saveFavoriteIds(ids) {
    localStorage.setItem(
        FAVORITES_KEY,
        JSON.stringify(ids)
    );
}


async function loadCourses() {

    try {

      
        const response = await fetch(
            'data/courses.json',
            { cache: 'no-store' }
        );

        if (!response.ok) {
            throw new Error("Không thể tải dữ liệu JSON");
        }

        const jsonCourses = await response.json();

        if (!Array.isArray(jsonCourses)) {
            throw new Error("Dữ liệu khóa học không hợp lệ");
        }

     
const savedCourses = localStorage.getItem(
    "educourse_admin_courses"
);

if (savedCourses) {
    try {
        const parsedCourses = JSON.parse(savedCourses);

        if (Array.isArray(parsedCourses)) {

           
            courses = jsonCourses.map(jsonCourse => {

                const savedCourse = parsedCourses.find(
                    item => Number(item.id) === Number(jsonCourse.id)
                );

               
                if (!savedCourse) {
                    return jsonCourse;
                }

                return {
                    ...jsonCourse,
                    ...savedCourse,

                   lessonDetails:
    Array.isArray(savedCourse.lessonDetails) &&
    savedCourse.lessonDetails.length > 0
        ? savedCourse.lessonDetails
        : (jsonCourse.lessonDetails || []),

quizQuestions:
    String(savedCourse.quizQuestions || "").trim() !== ""
        ? savedCourse.quizQuestions
        : (jsonCourse.quizQuestions || "")
                };
            });

            
            parsedCourses.forEach(savedCourse => {

                const exists = courses.some(
                    item => Number(item.id) === Number(savedCourse.id)
                );

                if (!exists) {
                    courses.push(savedCourse);
                }

            });

        } else {
            courses = jsonCourses;
        }

    } catch (error) {

        console.error("Lỗi đọc dữ liệu khóa học:", error);

        courses = jsonCourses;
    }

} else {

    courses = jsonCourses;
}


localStorage.setItem(
    "educourse_admin_courses",
    JSON.stringify(courses)
);

        createCategories();

        filteredCourses = [...courses];

        currentPage = 1;

        renderCourses(filteredCourses);

        console.log("Đã tải khóa học thành công:", courses);

    } catch (error) {

        statusEl.innerHTML =
            '<b>Không thể tải dữ liệu khóa học.</b><br>' +
            'Vui lòng kiểm tra tệp data/courses.json.';

        statusEl.className = 'status error';

        console.error(error);

    }

}

function createCategories() {

    categoryFilter.innerHTML =
        '<option value="all">Tất cả lĩnh vực</option>';

    const categories = [
        ...new Set(courses.map(course => course.category))
    ];

    categories.sort((a, b) =>
        a.localeCompare(b, 'vi')
    );

    categories.forEach(category => {

        const option = document.createElement('option');

        option.value = category;

        option.textContent = category;

        categoryFilter.appendChild(option);

    });

}

function renderCourses(data) {
    list.innerHTML = '';
   
    const totalCourses = data.length;
   
    const totalPages = Math.ceil(totalCourses / pageSize);

    if (currentPage > totalPages) {
        currentPage = Math.max(1, totalPages);
    }

 
    resultCount.textContent =
        `Hiển thị ${totalCourses}/${courses.length} khóa học`;

    if (totalCourses === 0) {
        statusEl.innerHTML =
            '<b>Không tìm thấy khóa học phù hợp.</b><br>' +
            'Hãy thử từ khóa hoặc danh mục khác.';

        statusEl.className = 'status empty';
        statusEl.style.display = 'block';

        pagination.innerHTML = '';
        return;
    }

    statusEl.style.display = 'none';

    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;

    const pageCourses = data.slice(startIndex, endIndex);

    pageCourses.forEach((c, index) => {
        const card = document.createElement('article');

        card.className = 'course-card';

        card.style.setProperty(
            '--delay',
            `${index * 45}ms`
        );

        card.innerHTML = `
            <div class="course-cover cover-${(c.id % 4) + 1}">
                <img
                    src="${c.image}"
                    alt="${c.name}"
                    class="course-photo"
                >

                <span class="level">${c.level}</span>
<button
    type="button"
    class="favorite-btn ${getFavoriteIds().includes(Number(c.id)) ? 'is-favorite' : ''}"
    data-favorite-id="${c.id}"
    aria-label="Thêm hoặc bỏ yêu thích">
    ${getFavoriteIds().includes(Number(c.id)) ? '♥' : '♡'}
</button>
                
            </div>

            <div class="course-body">
                <div class="card-top">
                    <span class="badge">${c.category}</span>
                    <span class="rating">★ ${c.rating}</span>
                </div>

                <h3>${c.name}</h3>

                <p class="instructor">
                    Giảng viên: <b>${c.instructor}</b>
                </p>

                <div class="course-meta">
                    <span>▤ ${c.lessons} bài học</span>
                    <span>◷ Học linh hoạt</span>
                </div>

                <div class="course-bottom">
                    <div>
                        <small>Học phí</small>
                        <span class="price">
                            ${formatPrice(c.price)}
                        </span>
                    </div>

                    <button
                        class="detail-btn"
                        data-id="${c.id}"
                        aria-label="Xem chi tiết ${c.name}"
                    >
                        Xem chi tiết →
                    </button>
                </div>
            </div>
        `;

        list.appendChild(card);
    });

    renderPagination(totalPages);
}

function renderPagination(totalPages) {
    pagination.innerHTML = '';

    if (totalPages <= 1) {
        return;
    }

    const prevButton = document.createElement('button');

    prevButton.textContent = '‹';
    prevButton.type = 'button';
    prevButton.disabled = currentPage === 1;

    prevButton.addEventListener('click', () => {
        if (currentPage > 1) {
            currentPage--;
         renderCourses(filteredCourses);
        }
    });

    pagination.appendChild(prevButton);

    for (let page = 1; page <= totalPages; page++) {
        const button = document.createElement('button');

        button.textContent = page;
        button.type = 'button';

        if (page === currentPage) {
            button.classList.add('active');
        }

        button.addEventListener('click', () => {
            currentPage = page;
      renderCourses(filteredCourses);
        });

        pagination.appendChild(button);
    }

    const nextButton = document.createElement('button');

    nextButton.textContent = '›';
    nextButton.type = 'button';
    nextButton.disabled = currentPage === totalPages;

    nextButton.addEventListener('click', () => {
        if (currentPage < totalPages) {
            currentPage++;
          renderCourses(filteredCourses);
        }
    });

    pagination.appendChild(nextButton);

    const pageInfo = document.createElement('span');

    pageInfo.className = 'page-info';
    pageInfo.textContent =
        `Trang ${currentPage}/${totalPages}`;

    pagination.appendChild(pageInfo);
}

function formatPrice(n){return new Intl.NumberFormat('vi-VN').format(n)+' ₫';}
function normalizeText(t){return t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase();}
 
function filterCourses()
 {
    const keyword = normalizeText(searchInput.value.trim());
    const category = categoryFilter.value;
    const price = priceFilter.value;

    const filtered = courses.filter(c => {
        const matchKeyword = [
            c.name,
            c.instructor,
            c.category,
            c.level
        ].some(value =>
            normalizeText(String(value || '')).includes(keyword)
        );

        const matchCategory =
            category === 'all' ||
            c.category === category;

        const coursePrice = Number(c.price) || 0;

        const matchPrice =
            price === '' ||
            price === 'all' ||
            (price === 'free' && coursePrice === 0) ||
            (price === 'under500' && coursePrice < 500000) ||
            (
                price === '500to700' &&
                coursePrice >= 500000 &&
                coursePrice <= 700000
            ) ||
            (price === 'over700' && coursePrice > 700000);

        return matchKeyword && matchCategory && matchPrice;
    });

    filterHint.textContent =
        keyword ||
        category !== 'all' ||
        (price !== '' && price !== 'all')
            ? 'Kết quả theo bộ lọc hiện tại'
            : 'Các khóa học mới nhất dành cho bạn';

const sortType = sortFilter.value;

let sortedCourses = [...filtered];

if (showingFavorites) {
    const favoriteIds = getFavoriteIds();

    sortedCourses = sortedCourses.filter(course =>
        favoriteIds.includes(Number(course.id))
    );
}

if (sortType === "priceAsc") {
    sortedCourses.sort((a, b) =>
        Number(a.price) - Number(b.price)
    );
}

else if (sortType === "priceDesc") {
    sortedCourses.sort((a, b) =>
        Number(b.price) - Number(a.price)
    );
}

else if (sortType === "ratingDesc") {
    sortedCourses.sort((a, b) =>
        Number(b.rating) - Number(a.rating)
    );
}

else if (sortType === "ratingAsc") {
    sortedCourses.sort((a, b) =>
        Number(a.rating) - Number(b.rating)
    );
}

currentPage = 1;
filteredCourses = sortedCourses;
renderCourses(filteredCourses);
   
  }
function resetFilters() {
    searchInput.value = '';
    categoryFilter.value = 'all';
    priceFilter.value = '';
    sortFilter.value = '';
    currentPage = 1;

    filterHint.textContent =
        'Các khóa học mới nhất dành cho bạn';
filteredCourses = courses;
renderCourses(filteredCourses);

    searchInput.focus();
}

searchInput.addEventListener('input',filterCourses);
categoryFilter.addEventListener('change',filterCourses);
priceFilter.addEventListener('change', filterCourses);
sortFilter.addEventListener('change', filterCourses);
$('#clearFilter').addEventListener('click',resetFilters);

list.addEventListener('click', function(e) {
    const favoriteBtn = e.target.closest('.favorite-btn');

    if (!favoriteBtn) return;

    const courseId = Number(favoriteBtn.dataset.favoriteId);
    let favoriteIds = getFavoriteIds();

    if (favoriteIds.includes(courseId)) {
        favoriteIds = favoriteIds.filter(id => id !== courseId);
        showToast('Đã bỏ khóa học khỏi danh sách yêu thích.');
    } else {
        favoriteIds.push(courseId);
        showToast('Đã thêm khóa học vào danh sách yêu thích!');
    }

   saveFavoriteIds(favoriteIds);
filterCourses();
});

list.addEventListener('click', function(e) {
    const btn = e.target.closest('.detail-btn');

    if (btn) {
        showDetail(Number(btn.dataset.id));
    }
});
const favoritesToggle = document.getElementById('favoritesToggle');

favoritesToggle.addEventListener('click', function() {
    showingFavorites = !showingFavorites;

    this.textContent = showingFavorites
        ? '← Quay lại tất cả khóa học'
        : '❤️ Xem khóa học yêu thích';

    filterCourses();

    showToast(
        showingFavorites
            ? 'Đang hiển thị khóa học yêu thích.'
            : 'Đang hiển thị tất cả khóa học.'
    );
});

function showDetail(id){
  const c=courses.find(x=>x.id===id); 
  if(!c)
    return;

  $('#modalContent').innerHTML=`<div class="modal-cover cover-
  ${(c.id%4)+1}"><img src="${c.image}" alt="${c.name}" class="course-photo">
</div><div class="modal-copy"><span class="badge">
${c.category}</span><h2 id="modalTitle">
${c.name}</h2><p class="modal-desc">
${c.description}</p><div class="modal-info"><div><small>GIẢNG VIÊN</small><b>
${c.instructor}</b></div><div><small>BÀI HỌC</small><b>
${c.lessons} bài</b></div><div><small>TRÌNH ĐỘ</small><b>
${c.level}</b></div><div><small>ĐÁNH GIÁ</small><b>★
${c.rating}/5</b></div></div><div class="modal-action"><div><small>HỌC PHÍ</small><strong>
${formatPrice(c.price)}</strong></div><button class="btn primary" id="enrollBtn">Đăng ký học →</button></div><p class="demo-note">* Chức năng đăng ký được mô phỏng cho mục đích trình bày đồ án.</p></div>`;
 

modal.classList.add('show'); modal.setAttribute('aria-hidden','false'); 
  document.body.classList.add('modal-open'); $('#closeModal').focus();
  const enrolled = isRegistered(c.id);
  const enrollBtn = $('#enrollBtn');
  if(enrolled){
    enrollBtn.textContent='✓ Đã đăng ký';
    enrollBtn.classList.add('registered');
  }
  enrollBtn.addEventListener('click',()=>{
    if(isRegistered(c.id)){
      closeModal();
      document.getElementById('my-courses')?.scrollIntoView({behavior:'smooth'});
      showToast('Khóa học này đã có trong “Khóa học của tôi”.');
      return;
    }
    registerCourse(c.id);
  });
}
function closeModal(){modal.classList.remove('show');modal.setAttribute('aria-hidden','true');document.body.classList.remove('modal-open');}
$('#closeModal').addEventListener('click',closeModal); modal.addEventListener('click',e=>{if(e.target===modal)closeModal();}); document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal();});
const menuBtn=$('#menuBtn'), navMenu=$('#navMenu');
menuBtn.addEventListener('click',()=>{const open=navMenu.classList.toggle('open');menuBtn.setAttribute('aria-expanded',String(open));menuBtn.textContent=open?'×':'☰';});
document.querySelectorAll('#navMenu a').forEach(a=>a.addEventListener('click',()=>{navMenu.classList.remove('open');menuBtn.setAttribute('aria-expanded','false');menuBtn.textContent='☰';}));
const sections=[...document.querySelectorAll('main section[id]')];
window.addEventListener('scroll',()=>{let current='home';sections.forEach(s=>{if(window.scrollY>=s.offsetTop-160)current=s.id;});document.querySelectorAll('#navMenu a').forEach(a=>a.classList.toggle('active',a.getAttribute('href')===`#${current}`));},{passive:true});
$('#contactForm').addEventListener('submit',e=>{
  e.preventDefault(); const name=$('#name').value.trim(), email=$('#email').value.trim(), phone=$('#phone').value.trim(), message=$('#message').value.trim(), msg=$('#formMessage');
  if(!name||!email||!phone||!message)return setFormMsg('Vui lòng nhập đầy đủ các thông tin bắt buộc.',false);
  if(name.length<2)return setFormMsg('Họ và tên chưa hợp lệ.',false);
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return setFormMsg('Địa chỉ email chưa hợp lệ.',false);
  if(!/^0\d{9}$/.test(phone))return setFormMsg('Số điện thoại Việt Nam cần gồm 10 chữ số và bắt đầu bằng 0.',false);
  if(message.length<10)return setFormMsg('Nội dung cần ít nhất 10 ký tự.',false);
  setFormMsg('✓ Cảm Ơn Bạn Đã Liên Hệ',true); e.target.reset();
});
function setFormMsg(text,ok){const el=$('#formMessage');el.textContent=text;el.className=`form-message ${ok?'success':'error'}`;}
function showToast(text){const t=$('#toast');t.textContent=text;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),3000);}


const REGISTERED_KEY = 'educourse_registered_courses';

const ENROLLMENTS_KEY = 'educourse_enrollments';

function getCurrentStudent() {
    try {
        const session = JSON.parse(
            localStorage.getItem('educourse_session')
        );

        if (!session || !session.email) {
            return null;
        }

        if (session.role !== 'student') {
            return null;
        }

        return session;

    } catch (error) {
        console.error('Loi doc tai khoan:', error);
        return null;
    }
}


function getStudentRegisteredKey() {

    const student = getCurrentStudent();

    if (!student) {
        return null;
    }

    const email = student.email.toLowerCase().trim();

    return REGISTERED_KEY + '_' + encodeURIComponent(email);
}


function getEnrollmentRecords() {

    try {
        const data = JSON.parse(
            localStorage.getItem(ENROLLMENTS_KEY) || '[]'
        );

        return Array.isArray(data) ? data : [];

    } catch (error) {
        console.error('Loi doc du lieu dang ky:', error);
        return [];
    }
}


 function getRegisteredCourses() {

    const key = getStudentRegisteredKey();

    if (!key) {
        return [];
    }

    try {

        const saved = localStorage.getItem(key);

        if (saved !== null) {
            const data = JSON.parse(saved);
            return Array.isArray(data) ? data : [];
        }

        const student = getCurrentStudent();

        const oldCourses = JSON.parse(
            localStorage.getItem(REGISTERED_KEY) || '[]'
        );

        const enrollments = getEnrollmentRecords();

        const studentCourseIds = enrollments
            .filter(item =>
                String(item.studentEmail || '').toLowerCase().trim() ===
                String(student.email).toLowerCase().trim()
            )
            .map(item => Number(item.courseId));

        const myCourses = oldCourses.filter(course =>
            studentCourseIds.includes(Number(course.id))
        );

        saveRegisteredCourses(myCourses);

        return myCourses;

    } catch (error) {

        console.error('Loi chuyen du lieu khoa hoc:', error);

        return [];
    }
}
function saveRegisteredCourses(coursesList) {

    const key = getStudentRegisteredKey();

    if (!key) {
        console.error('Khong tim thay tai khoan hoc sinh!');
        return false;
    }

    localStorage.setItem(
        key,
        JSON.stringify(coursesList)
    );

    return true;
}
function isRegistered(courseId) {

    return getRegisteredCourses().some(
        course => Number(course.id) === Number(courseId)
    );

}


function registerCourse(courseId) {

    const sessionData = localStorage.getItem('educourse_session');

    if (!sessionData) {
        showToast('Vui lòng đăng nhập để đăng ký khóa học!');
        document.getElementById('authOverlay').classList.add('show');
        return;
    }

    let currentUser;

    try {
        currentUser = JSON.parse(sessionData);
    } catch (error) {
        showToast('Thông tin đăng nhập không hợp lệ!');
        return;
    }

    if (!currentUser || !currentUser.email) {
        showToast('Không tìm thấy thông tin học sinh!');
        return;
    }
if (currentUser.role !== 'student') {
    showToast('Chỉ học sinh mới được đăng ký khóa học!');
    return;
}
    const course = courses.find(
        c => Number(c.id) === Number(courseId)
    );

    if (!course) {
        showToast('Không tìm thấy khóa học!');
        return;
    }

    const enrollments = getEnrollmentRecords();

    const existed = enrollments.some(item =>
        Number(item.courseId) === Number(course.id) &&
        item.studentEmail === currentUser.email
    );

    if (existed) {
        showToast('Bạn đã đăng ký khóa học này rồi!');
        closeModal();
        return;
    }

    const newEnrollment = {
        id: Date.now(),

        studentName: currentUser.name,

        studentEmail: currentUser.email,

        courseId: Number(course.id),

        courseName: course.name,

        instructor: course.instructor,

        registeredAt: new Date().toISOString()
    };

    enrollments.push(newEnrollment);

    localStorage.setItem(
        ENROLLMENTS_KEY,
        JSON.stringify(enrollments)
    );

    const registered = getRegisteredCourses();

    if (!registered.some(c =>
        Number(c.id) === Number(course.id)
    )) {
        registered.push(course);

        saveRegisteredCourses(registered);
    }

    closeModal();

    displayMyCourses();

    showToast(`✓ Đăng ký thành công: ${course.name}`);

    setTimeout(() => {
        document.getElementById('my-courses')
            ?.scrollIntoView({ behavior: 'smooth' });
    }, 250);
  }


function displayMyCourses(){

    const container = $('#myCourseList');
    const empty = $('#emptyMyCourses');
    const count = $('#registeredCount');
    const navCount = $('#navRegisteredCount');

    if (!container) return;

    const currentUser = JSON.parse(
        localStorage.getItem('educourse_session') || 'null'
    );

    if (currentUser && currentUser.role === 'teacher') {

        container.innerHTML = '';
if (count) count.textContent = '0';

if (navCount) {
    navCount.textContent = '0';
    navCount.style.display = 'none';
}
        if (empty) {
            empty.style.display = 'block';
            empty.textContent =
                'Giáo viên không có khóa học cá nhân. Vui lòng vào Quản lý khóa học để quản lý học sinh và khóa học.';
        }

        return;
    }

    const registered = getRegisteredCourses();

if (count) count.textContent = registered.length;

if (navCount) {
    navCount.textContent = registered.length;
    navCount.style.display = registered.length > 0
        ? 'inline-flex'
        : 'none';
}

    if (!registered.length) {

        container.innerHTML = '';

        if (empty) {
            empty.style.display = 'block';
            empty.textContent = 'Bạn chưa đăng ký khóa học nào.';
        }

        return;
    }

    if (empty) empty.style.display = 'none';

    container.innerHTML = registered.map((c, index) => {

        const course = courses.find(
            item => Number(item.id) === Number(c.id)
        ) || c;

        return `
            <article class="course-card my-course-card"
                style="--delay:${index * 45}ms">

                <div class="course-cover cover-${(course.id % 4) + 1}">

                    <img
                        src="${course.image || ''}"
                        alt="${course.name}"
                        class="course-photo"
                        onerror="this.style.display='none'"
                    >

                    <span class="registered-badge">
                        ✓ Đã đăng ký
                    </span>

                </div>

                <div class="course-body">

                    <div class="card-top">
                        <span class="badge">${course.category}</span>
                        <span class="rating">★ ${course.rating}</span>
                    </div>

                    <h3>${course.name}</h3>

                    <div class="course-progress-info">

    <div class="course-progress-text">
        <span>Tiến độ học tập</span>
        <b>${calculateProgress(course).percent}%</b>
    </div>

    <div class="course-progress-track">
        <div class="course-progress-fill"
            style="width:${calculateProgress(course).percent}%">
        </div>
    </div>

    <small>
        ${calculateProgress(course).completed}/${calculateProgress(course).total}
        bài học đã hoàn thành
    </small>

</div>

                    <p class="instructor">
                        Giảng viên: <b>${course.instructor}</b>
                    </p>

                    <div class="course-meta">
                        <span>▤ ${course.lessons} bài học</span>
                        <span>◷ Học linh hoạt</span>
                    </div>

                    <div class="my-course-actions">
<button
    class="detail-btn study-btn"
    type="button"
    data-progress-id="${course.id}">
    📖 Học và cập nhật tiến độ
</button>
                        <button
                            class="cancel-course-btn"
                            type="button"
                            data-cancel-id="${course.id}">
                            Hủy đăng ký
                        </button>

                    </div>

                </div>
            </article>
        `;

    }).join('');
}
let pendingCancelCourseId=null;

const PROGRESS_KEY = 'educourse_learning_progress';

const QUIZ_RESULTS_KEY = 'educourse_quiz_results';

function getQuizResultsStorageKey() {
    const session = JSON.parse(
        localStorage.getItem('educourse_session') || 'null'
    );

    const email = session?.email || 'guest';

    return QUIZ_RESULTS_KEY + '_' +
        encodeURIComponent(email.toLowerCase().trim());
}

function saveQuizResult(courseId, result) {
    const key = getQuizResultsStorageKey();

    const allResults = JSON.parse(
        localStorage.getItem(key) || '{}'
    );

    allResults[courseId] = result;

    localStorage.setItem(key, JSON.stringify(allResults));
}

function getSavedQuizResult(courseId) {
    const key = getQuizResultsStorageKey();

    const allResults = JSON.parse(
        localStorage.getItem(key) || '{}'
    );

    return allResults[courseId] || null;
}

function getProgressStorageKey() {
    const session = JSON.parse(
        localStorage.getItem('educourse_session') || 'null'
    );

    const email = session?.email || 'guest';

    return PROGRESS_KEY + '_' + encodeURIComponent(email.toLowerCase());
}

function getCourseProgress(courseId) {
    const key = getProgressStorageKey();

    try {
        const allProgress = JSON.parse(
            localStorage.getItem(key) || '{}'
        );

        return allProgress[courseId] || [];
    } catch (error) {
        return [];
    }
}

function saveCourseProgress(courseId, completedLessons) {
    const key = getProgressStorageKey();

    const allProgress = JSON.parse(
        localStorage.getItem(key) || '{}'
    );

    allProgress[courseId] = completedLessons;

    localStorage.setItem(key, JSON.stringify(allProgress));
}

function calculateProgress(course) {
    const total = Number(course.lessons) || 0;
    const completed = getCourseProgress(course.id).length;

    return {
        total,
        completed,
        percent: total > 0
            ? Math.round(completed / total * 100)
            : 0
    };
}

function openLearningProgress(courseId) {
    const course = courses.find(
        item => Number(item.id) === Number(courseId)
    );

    if (!course) return;

    const total = Number(course.lessons) || 0;
    const completedLessons = getCourseProgress(courseId);

    let modal = document.getElementById('learningProgressModal');

    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'learningProgressModal';
        modal.className = 'learning-progress-modal';

        document.body.appendChild(modal);
    }

    const completed = completedLessons.length;
    const percent = total > 0
        ? Math.round(completed / total * 100)
        : 0;

    modal.innerHTML = `
        <div class="learning-progress-box">

            <button class="learning-close-btn"
                type="button"
                id="closeLearningProgress">×</button>

            <span class="eyebrow">TIẾN ĐỘ HỌC TẬP</span>

            <h2>${course.name}</h2>

            <p class="learning-summary">
                Đã hoàn thành ${completed}/${total} bài học
            </p>

            <div class="learning-progress-track">
                <div class="learning-progress-fill"
                    style="width:${percent}%"></div>
            </div>

            <div class="learning-percent">
                ${percent}% hoàn thành
            </div>

           <div class="learning-lesson-list">

    ${Array.from({ length: total }, (_, index) => {

        const lessonNumber = index + 1;
        const isDone = completedLessons.includes(lessonNumber);

        const lesson = course.lessonDetails?.[index] || {};

        return `
            <div class="learning-lesson">

                <h3>
                    ${isDone ? '✅' : '📘'}
                    ${lesson.title || `Bài học ${lessonNumber}`}
                </h3>

                <div class="lesson-content">
                    ${lesson.content
                        ? lesson.content.replace(/\n/g, '<br>')
                        : 'Giáo viên chưa cập nhật nội dung bài học.'}
                </div>

                ${lesson.material ? `
                    <a href="${lesson.material}"
                       target="_blank"
                       rel="noopener noreferrer"
                       class="lesson-material">
                        📎 Mở tài liệu bài học
                    </a>
                ` : ''}

                <button
                    type="button"
                    class="${isDone ? 'lesson-done' : 'lesson-todo'}"
                    data-lesson-number="${lessonNumber}"
                    data-course-progress-id="${courseId}">
                    ${isDone ? 'Đã hoàn thành' : 'Đánh dấu hoàn thành'}
                </button>

            </div>
        `;

    }).join('')}

</div>
<!-- BÀI TẬP TRẮC NGHIỆM -->
<div class="student-quiz">

    <h2>📝 Bài tập trắc nghiệm</h2>

    ${
        course.quizQuestions
        ? course.quizQuestions.split(/\r?\n\s*---\s*\r?\n/).map((question, index) => {

            const lines = question.trim().split(/\r?\n/);

            const title = lines[0] || `Câu ${index + 1}`;

            const answers = lines.filter(line =>
                /^[A-D]\s*\./i.test(line.trim())
            );

            return `
                <div class="quiz-question">

                    <h3>${title}</h3>

                    ${answers.map(answer => {
                        const value = answer.trim().charAt(0).toUpperCase();

                        return `
                            <label class="quiz-option">
                                <input
                                    type="radio"
                                    name="quiz_${courseId}_${index}"
                                    value="${value}">
                                ${answer}
                            </label>
                        `;
                    }).join('')}

                </div>
            `;

        }).join('')
        : '<p>Giáo viên chưa thêm bài tập.</p>'
    }

    <button
        type="button"
        id="submitQuiz"
        data-course-id="${courseId}">
        Nộp bài
    </button>

    <div id="quizResult"></div>

</div>
            <p class="learning-congratulation">
                ${percent === 100
                    ? '🎉 Chúc mừng! Bạn đã hoàn thành khóa học.'
                    : 'Hãy tiếp tục học tập để hoàn thành khóa học nhé!'}
            </p>

        </div>
    `;
const savedQuizResult = getSavedQuizResult(courseId);
const quizResultBox = modal.querySelector('#quizResult');

if (savedQuizResult && quizResultBox) {
    quizResultBox.innerHTML = `
        <h3>📌 Kết quả lần làm bài gần nhất</h3>
        <p>Số câu đúng: ${savedQuizResult.correct}/${savedQuizResult.total}</p>
        <p>Điểm: ${savedQuizResult.score}/10</p>
    `;
}
    modal.classList.add('show');
    document.body.classList.add('modal-open');
}

function closeLearningProgress() {
    const modal = document.getElementById('learningProgressModal');

    if (modal) {
        modal.classList.remove('show');
    }

    document.body.classList.remove('modal-open');
}

document.addEventListener('click', function(e) {

    if (e.target.id === 'closeLearningProgress') {
        closeLearningProgress();
        return;
    }

if (e.target.id === 'submitQuiz') {

    const courseId = Number(
        e.target.dataset.courseId
    );

    const course = courses.find(
        item => Number(item.id) === courseId
    );

    if (!course || !course.quizQuestions) {
        alert("Khóa học chưa có bài tập!");
        return;
    }

    const questions = course.quizQuestions
        .split(/\r?\n\s*---\s*\r?\n/)
        .filter(question => question.trim());

    let correct = 0;
    let unanswered = 0;

    questions.forEach((question, index) => {

        const lines = question.trim().split(/\r?\n/);

        const answerLine = lines.find(line =>
            /^Đáp án\s*:/i.test(line.trim())
        );

        const correctAnswer = answerLine
            ? answerLine.split(":").pop().trim().toUpperCase()
            : "";

        const selected = document.querySelector(
            `input[name="quiz_${courseId}_${index}"]:checked`
        );

        if (!selected) {
            unanswered++;
            return;
        }

        if (selected.value.toUpperCase() === correctAnswer) {
            correct++;
        }

    });
if (unanswered > 0) {
    alert(`Bạn còn ${unanswered} câu chưa trả lời. Vui lòng hoàn thành tất cả câu hỏi!`);
    return;
}
   const score = questions.length > 0
    ? Math.round(correct / questions.length * 100) / 10
    : 0;

const resultData = {
    courseId: courseId,
    correct: correct,
    total: questions.length,
    score: score,
    submittedAt: new Date().toISOString()
};

saveQuizResult(courseId, resultData);

const result = document.getElementById("quizResult");

result.innerHTML = `
    <h3>🎉 Kết quả bài làm</h3>
    <p>Số câu đúng: ${correct}/${questions.length}</p>
    <p>Điểm: ${score}/10</p>
    <p>✓ Kết quả đã được lưu.</p>
`;

    return;
}

    const lessonButton = e.target.closest(
        '[data-course-progress-id]'
    );

    if (lessonButton) {

        const courseId = Number(
            lessonButton.dataset.courseProgressId
        );

        const lessonNumber = Number(
            lessonButton.dataset.lessonNumber
        );

        let completedLessons = getCourseProgress(courseId);

        if (completedLessons.includes(lessonNumber)) {

            completedLessons = completedLessons.filter(
                number => number !== lessonNumber
            );

        } else {

            completedLessons.push(lessonNumber);

        }

        saveCourseProgress(courseId, completedLessons);

        openLearningProgress(courseId);

        displayMyCourses();

        showToast('Đã cập nhật tiến độ học tập!');
    }

});
function cancelCourse(courseId){
  const registered=getRegisteredCourses();
  const course=registered.find(c=>Number(c.id)===Number(courseId));
  if(!course)return;
  pendingCancelCourseId=Number(courseId);
  $('#cancelCourseName').textContent=`“${course.name}”`;
  $('#cancelConfirmModal').classList.add('show');
  $('#cancelConfirmModal').setAttribute('aria-hidden','false');
  document.body.classList.add('modal-open');
  $('#keepCourseBtn').focus();
}

function closeCancelConfirm(){
  $('#cancelConfirmModal').classList.remove('show');
  $('#cancelConfirmModal').setAttribute('aria-hidden','true');
  document.body.classList.remove('modal-open');
  pendingCancelCourseId=null;
}

$('#keepCourseBtn')?.addEventListener('click',closeCancelConfirm);
$('#confirmCancelBtn')?.addEventListener('click',()=>{
  if(pendingCancelCourseId===null)return;
  const registered=getRegisteredCourses();
  const course=registered.find(c=>Number(c.id)===Number(pendingCancelCourseId));
  const updated=registered.filter(c=>Number(c.id)!==Number(pendingCancelCourseId));
  saveRegisteredCourses(updated);
const student = getCurrentStudent();

if (student) {
    const updatedEnrollments = getEnrollmentRecords().filter(item =>
        !(
            Number(item.courseId) === Number(pendingCancelCourseId) &&
            String(item.studentEmail).toLowerCase().trim() ===
            String(student.email).toLowerCase().trim()
        )
    );

    localStorage.setItem(
        ENROLLMENTS_KEY,
        JSON.stringify(updatedEnrollments)
    );
}
  $('#cancelConfirmModal').classList.remove('show');
  $('#cancelConfirmModal').setAttribute('aria-hidden','true');
  document.body.classList.remove('modal-open');
  pendingCancelCourseId=null;
  displayMyCourses();
  renderEnrollmentStats();
  showToast(course?`✓ Đã hủy đăng ký: ${course.name}`:'✓ Đã hủy đăng ký khóa học.');
});
$('#cancelConfirmModal')?.addEventListener('click',e=>{if(e.target===e.currentTarget)closeCancelConfirm();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#cancelConfirmModal')?.classList.contains('show'))closeCancelConfirm();});

$('#myCourseList')?.addEventListener('click', e => {

    const progress = e.target.closest('[data-progress-id]');
    const study = e.target.closest('[data-study-id]');
    const cancel = e.target.closest('[data-cancel-id]');

    if (progress) {
        openLearningProgress(
            Number(progress.dataset.progressId)
        );
        return;
    }

    if (study) {
        showDetail(Number(study.dataset.studyId));
        return;
    }

    if (cancel) {
        cancelCourse(Number(cancel.dataset.cancelId));
    }

});


loadCourses();
displayMyCourses();

const USERS_KEY = "educourse_users";
const SESSION_KEY = "educourse_session";

function initializeTeacherAccount() {

    let users = JSON.parse(
        localStorage.getItem(USERS_KEY) || "[]"
    );

    const teacherEmail = "giaovien@educourse.vn";

    let teacher = users.find(
        user => user.email === teacherEmail
    );

    if (!teacher) {

        users.push({
            id: 1,
            name: "Giáo viên EduCourse",
            email: teacherEmail,
            password: "GV123456",
            role: "teacher"
        });

    } else {

        teacher.role = "teacher";

    }

    localStorage.setItem(
        USERS_KEY,
        JSON.stringify(users)
    );
}

initializeTeacherAccount();



const authOverlay = document.getElementById("authOverlay");

const openAuthBtn = document.getElementById("openAuthBtn");

const closeAuthBtn = document.getElementById("closeAuthBtn");

const logoutBtn = document.getElementById("logoutBtn");

const loginForm = document.getElementById("loginForm");

const registerForm = document.getElementById("registerForm");

openAuthBtn.addEventListener("click", function () {

    authOverlay.classList.add("show");

});

closeAuthBtn.addEventListener("click", function () {

    authOverlay.classList.remove("show");

});

authOverlay.addEventListener("click", function (e) {

    if (e.target === authOverlay) {

        authOverlay.classList.remove("show");

    }

});


document.querySelectorAll("[data-auth-tab]").forEach(button => {

    button.addEventListener("click", function () {

        const tab = this.dataset.authTab;

        loginForm.hidden = tab !== "login";

        registerForm.hidden = tab !== "register";

        document.getElementById("authTitle").textContent =
            tab === "login"
                ? "Đăng nhập EduCourse"
                : "Đăng ký học viên";

    });

});


registerForm.addEventListener("submit", function (e) {

    e.preventDefault();

    const name = document.getElementById(
        "registerName"
    ).value.trim();

    const email = document.getElementById(
        "registerEmail"
    ).value.trim().toLowerCase();

    const password = document.getElementById(
        "registerPassword"
    ).value;

    const confirmPassword = document.getElementById(
        "registerConfirm"
    ).value;

    const message = document.getElementById(
        "registerMessage"
    );

    message.textContent = "";

    if (name.length < 2) {

        message.textContent = "Vui lòng nhập họ tên hợp lệ.";

        return;

    }

    if (password.length < 6) {

        message.textContent =
            "Mật khẩu phải có ít nhất 6 ký tự.";

        return;

    }

    if (password !== confirmPassword) {

        message.textContent =
            "Mật khẩu nhập lại không khớp.";

        return;

    }

    let users = JSON.parse(
        localStorage.getItem(USERS_KEY) || "[]"
    );

    const existed = users.some(
        user => user.email === email
    );

    if (existed) {

        message.textContent =
            "Email này đã được đăng ký.";

        return;

    }

    const newUser = {

        id: Date.now(),

        name: name,

        email: email,

        password: password,

        role: "student"

    };

    users.push(newUser);

    localStorage.setItem(
        USERS_KEY,
        JSON.stringify(users)
    );

    alert("Đăng ký tài khoản học viên thành công!");

    registerForm.reset();

    registerForm.hidden = true;

    loginForm.hidden = false;

    document.getElementById("authTitle").textContent =
        "Đăng nhập EduCourse";

    document.getElementById("loginEmail").value = email;

});


loginForm.addEventListener("submit", function (e) {

    e.preventDefault();

    const email = document.getElementById(
        "loginEmail"
    ).value.trim().toLowerCase();

    const password = document.getElementById(
        "loginPassword"
    ).value;

    const message = document.getElementById(
        "loginMessage"
    );

    message.textContent = "";

    const users = JSON.parse(
        localStorage.getItem(USERS_KEY) || "[]"
    );

    const user = users.find(item =>

        item.email === email &&
        item.password === password

    );

    if (!user) {

        message.textContent =
            "Email hoặc mật khẩu không chính xác.";

        return;

    }

    const role = user.role || "student";

    const session = {

        id: user.id,

        name: user.name,

        email: user.email,

        role: role

    };

    localStorage.setItem(
        SESSION_KEY,
        JSON.stringify(session)
    );

    authOverlay.classList.remove("show");

    loginForm.reset();

    updateLoginUI();

if (role === "student") {
    displayMyCourses();
}

if (role === "teacher") {
    renderEnrollmentStats();
    renderTeacherQuizResults();
}
    if (role === "teacher") {

        alert("Đăng nhập thành công với quyền GIÁO VIÊN!");

    } else {

        alert("Đăng nhập thành công với quyền HỌC SINH!");

    }

});


function getCurrentUser() {

    try {

        return JSON.parse(
            localStorage.getItem(SESSION_KEY)
        );

    } catch (error) {

        return null;

    }

}


function isTeacher() {

    const user = getCurrentUser();

    return user && user.role === "teacher";

}


function isStudent() {

    const user = getCurrentUser();

    return user && user.role === "student";

}


function updateLoginUI() {

    const user = getCurrentUser();

    const userLabel = document.getElementById(
        "currentUserLabel"
    );

    if (user) {

        const roleName =
            user.role === "teacher"
                ? "Giáo viên"
                : "Học sinh";

        userLabel.textContent =
            "Xin chào, " + user.name + " (" + roleName + ")";

        openAuthBtn.hidden = true;

        logoutBtn.hidden = false;

        const profileBtn = document.getElementById("profileBtn");
profileBtn.hidden = user.role !== "student";

        const teacherBtn = document.getElementById(
    "teacherDashboardBtn"
);

if (teacherBtn) {
    teacherBtn.hidden = user.role !== "teacher";
}

    } else {

        userLabel.textContent = "";

        openAuthBtn.hidden = false;

        logoutBtn.hidden = true;

const profileBtn = document.getElementById("profileBtn");

if (profileBtn) {
    profileBtn.hidden = true;
}

        const teacherBtn = document.getElementById(
    "teacherDashboardBtn"
);

if (teacherBtn) {
    teacherBtn.hidden = true;
}

    }

}


const profileBtn = document.getElementById("profileBtn");
const profileOverlay = document.getElementById("profileOverlay");
const closeProfileBtn = document.getElementById("closeProfileBtn");
const profileForm = document.getElementById("profileForm");
const editProfileBtn = document.getElementById("editProfileBtn");
const saveProfileBtn = document.getElementById("saveProfileBtn");

function openProfile() {

    const user = getCurrentUser();

    if (!user || user.role !== "student") {
        showToast("Vui lòng đăng nhập bằng tài khoản học viên!");
        return;
    }

    document.getElementById("profileName").value = user.name || "";
    document.getElementById("profileEmail").value = user.email || "";
    document.getElementById("profilePhone").value = user.phone || "";

    document.getElementById("profileMessage").textContent = "";

document.getElementById("profileName").readOnly = true;
document.getElementById("profilePhone").readOnly = true;

editProfileBtn.hidden = false;
saveProfileBtn.hidden = true;

    profileOverlay.classList.add("show");
}

profileBtn.addEventListener("click", openProfile);

editProfileBtn.addEventListener("click", function () {
    document.getElementById("profileName").readOnly = false;
    document.getElementById("profilePhone").readOnly = false;

    editProfileBtn.hidden = true;
    saveProfileBtn.hidden = false;

    document.getElementById("profileMessage").textContent = "";
});

closeProfileBtn.addEventListener("click", function () {
    profileOverlay.classList.remove("show");
});

profileOverlay.addEventListener("click", function (e) {
    if (e.target === profileOverlay) {
        profileOverlay.classList.remove("show");
    }
});

profileForm.addEventListener("submit", function (e) {

    e.preventDefault();

    const user = getCurrentUser();

    if (!user || user.role !== "student") {
        return;
    }

    const name = document.getElementById("profileName").value.trim();
    const phone = document.getElementById("profilePhone").value.trim();
    const message = document.getElementById("profileMessage");

    if (name.length < 2) {
        message.textContent = "Họ tên phải có ít nhất 2 ký tự.";
        return;
    }

    if (phone && !/^0\d{9}$/.test(phone)) {
        message.textContent = "Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 0.";
        return;
    }

    const users = JSON.parse(
        localStorage.getItem(USERS_KEY) || "[]"
    );

    const index = users.findIndex(
        item => item.email === user.email
    );

    if (index === -1) {
        message.textContent = "Không tìm thấy tài khoản.";
        return;
    }

    users[index].name = name;
    users[index].phone = phone;

    localStorage.setItem(
        USERS_KEY,
        JSON.stringify(users)
    );

    user.name = name;
    user.phone = phone;

    localStorage.setItem(
        SESSION_KEY,
        JSON.stringify(user)
    );

    updateLoginUI();

    message.style.color = "green";
    message.textContent = "Cập nhật thông tin thành công!";

    document.getElementById("profileName").readOnly = true;
document.getElementById("profilePhone").readOnly = true;

editProfileBtn.hidden = false;
saveProfileBtn.hidden = true;

    showToast("Đã cập nhật thông tin cá nhân.");
});


logoutBtn.addEventListener("click", function () {

    localStorage.removeItem(SESSION_KEY);

    const teacherDashboard = document.getElementById("teacherDashboard");

    if (teacherDashboard) {
        teacherDashboard.hidden = true;
    }

    document.querySelectorAll("main > section").forEach(section => {
        if (section.id !== "teacherDashboard") {
            section.hidden = false;
        }
    });

    updateLoginUI();

    displayMyCourses();

    window.location.hash = "#home";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

    alert("Bạn đã đăng xuất thành công!");

});

updateLoginUI();


const ADMIN_COURSES_KEY = "educourse_admin_courses";

const teacherDashboard = document.getElementById(
    "teacherDashboard"
);

const teacherDashboardBtn = document.getElementById(
    "teacherDashboardBtn"
);

const teacherCourseForm = document.getElementById(
    "teacherCourseForm"
);

const teacherCourseList = document.getElementById(
    "teacherCourseList"
);



function saveAdminCourses() {

    localStorage.setItem(
        ADMIN_COURSES_KEY,
        JSON.stringify(courses)
    );

}


function updateTeacherStatistics() {

    document.getElementById(
        "teacherCourseCount"
    ).textContent = courses.length;

    const users = JSON.parse(
        localStorage.getItem("educourse_users") || "[]"
    );

    const students = users.filter(
        user => user.role === "student"
    );

    document.getElementById(
        "teacherStudentCount"
    ).textContent = students.length;

    const totalLessons = courses.reduce(
        (total, course) => total + Number(course.lessons || 0),
        0
    );

    document.getElementById(
        "teacherLessonCount"
    ).textContent = totalLessons;

}

function renderTeacherCourses() {

    teacherCourseList.innerHTML = "";

    if (courses.length === 0) {

        teacherCourseList.innerHTML =
            "<p>Chưa có khóa học nào.</p>";

        return;

    }

    courses.forEach(course => {

        const item = document.createElement("div");

        item.className = "teacher-course-item";

        const info = document.createElement("div");

        info.className = "teacher-course-info";

        const title = document.createElement("h4");

        title.textContent = course.name;

        const description = document.createElement("p");

        description.textContent =
            course.category + " | " +
            formatPrice(course.price) + " | " +
            course.lessons + " bài học";

        info.appendChild(title);

        info.appendChild(description);

        const actions = document.createElement("div");

        actions.className = "teacher-course-actions";

        const editButton = document.createElement("button");

        editButton.type = "button";

        editButton.className = "teacher-edit-btn";

        editButton.textContent = "Sửa";

        editButton.addEventListener("click", function () {

            editTeacherCourse(course.id);

        });

        const deleteButton = document.createElement("button");

        deleteButton.type = "button";

        deleteButton.className = "teacher-delete-btn";

        deleteButton.textContent = "Xóa";

        deleteButton.addEventListener("click", function () {

            deleteTeacherCourse(course.id);

        });

        actions.appendChild(editButton);

        actions.appendChild(deleteButton);

        item.appendChild(info);

        item.appendChild(actions);

        teacherCourseList.appendChild(item);

    });

    updateTeacherStatistics();

}

teacherCourseForm.addEventListener("submit", function (e) {

    e.preventDefault();

    if (!isTeacher()) {

        alert("Bạn không có quyền quản lý khóa học!");

        return;

    }

    const editId = document.getElementById(
        "editCourseId"
    ).value;

    const lessonCount = Number(
    document.getElementById("teacherLessons").value
);

const titles = document.getElementById(
    "teacherLessonTitles"
).value.split(/\r?\n/).map(item => item.trim());

const contents = document.getElementById(
    "teacherLessonContents"
).value.split(/\r?\n\s*---\s*\r?\n/).map(item => item.trim());

const materials = document.getElementById(
    "teacherLessonMaterials"
).value.split(/\r?\n/).map(item => item.trim());

const lessonDetails = Array.from(
    { length: lessonCount },
    (_, index) => ({
        number: index + 1,
        title: titles[index] || `Bài học ${index + 1}`,
        content: contents[index] || "",
        material: materials[index] || ""
    })
);

    const courseData = {

        name: document.getElementById(
            "teacherCourseName"
        ).value.trim(),

        instructor: document.getElementById(
            "teacherInstructor"
        ).value.trim(),

        category: document.getElementById(
            "teacherCategory"
        ).value.trim(),

        level: document.getElementById(
            "teacherLevel"
        ).value,

        price: Number(document.getElementById(
            "teacherPrice"
        ).value),

        lessons: Number(document.getElementById(
            "teacherLessons"
        ).value),

        image: document.getElementById(
            "teacherImage"
        ).value.trim(),

        rating: Number(document.getElementById(
            "teacherRating"
        ).value),

        description: document.getElementById(
    "teacherDescription"
).value.trim(),

lessonDetails: lessonDetails,

quizQuestions: document.getElementById(
    "teacherQuizQuestions"
).value.trim()

    };

    if (
        !courseData.name ||
        !courseData.instructor ||
        !courseData.category ||
        !courseData.description ||
        !courseData.image ||
        !Number.isFinite(courseData.price) ||
        courseData.price < 0 ||
        !Number.isInteger(courseData.lessons) ||
        courseData.lessons < 1 ||
        !Number.isFinite(courseData.rating) ||
        courseData.rating < 0 ||
        courseData.rating > 5
    ) {

        alert("Vui lòng kiểm tra lại thông tin khóa học!");

        return;

    }

    if (editId) {

        const index = courses.findIndex(
            course => Number(course.id) === Number(editId)
        );

        if (index !== -1) {

            courses[index] = {
                ...courses[index],
                ...courseData
            };

        }

        document.getElementById(
            "teacherFormMessage"
        ).textContent = "Cập nhật khóa học thành công!";

    } else {

        const newCourse = {

            id: Date.now(),

            ...courseData

        };

        courses.unshift(newCourse);

        document.getElementById(
            "teacherFormMessage"
        ).textContent = "Thêm khóa học thành công!";

    }

    saveAdminCourses();

    refreshCourseData();

    teacherCourseForm.reset();

    document.getElementById(
        "editCourseId"
    ).value = "";

    document.getElementById(
        "courseFormTitle"
    ).textContent = "Thêm khóa học mới";

});

function editTeacherCourse(id) {

    if (!isTeacher()) return;

    const course = courses.find(
        item => Number(item.id) === Number(id)
    );

    if (!course) return;

    document.getElementById(
        "editCourseId"
    ).value = course.id;

    document.getElementById(
        "teacherCourseName"
    ).value = course.name;

    document.getElementById(
        "teacherInstructor"
    ).value = course.instructor;

    document.getElementById(
        "teacherCategory"
    ).value = course.category;

    document.getElementById(
        "teacherLevel"
    ).value = course.level;

    document.getElementById(
        "teacherPrice"
    ).value = course.price;

    document.getElementById(
        "teacherLessons"
    ).value = course.lessons;

    document.getElementById(
        "teacherImage"
    ).value = course.image;

    document.getElementById(
        "teacherRating"
    ).value = course.rating;

    document.getElementById(
        "teacherDescription"
    ).value = course.description;

    document.getElementById(
    "teacherQuizQuestions"
).value = course.quizQuestions || "";

    const details = course.lessonDetails || [];

document.getElementById(
    "teacherLessonTitles"
).value = details.map(
    item => item.title
).join("\n");

document.getElementById(
    "teacherLessonContents"
).value = details.map(
    item => item.content
).join("\n\n---\n\n");

document.getElementById(
    "teacherLessonMaterials"
).value = details.map(
    item => item.material || ""
).join("\n");

    document.getElementById(
        "courseFormTitle"
    ).textContent = "Chỉnh sửa khóa học";

    teacherDashboard.scrollIntoView({
        behavior: "smooth"
    });

}


function deleteTeacherCourse(id) {

    if (!isTeacher()) return;

    const course = courses.find(
        item => Number(item.id) === Number(id)
    );

    if (!course) return;

    const confirmDelete = confirm(
        "Bạn có chắc muốn xóa khóa học: " +
        course.name + "?"
    );

    if (!confirmDelete) return;

    courses = courses.filter(
        item => Number(item.id) !== Number(id)
    );

    saveAdminCourses();

    refreshCourseData();

    alert("Đã xóa khóa học thành công!");

}


function refreshCourseData() {

    filteredCourses = [...courses];

    currentPage = 1;

    createCategories();

    categoryFilter.value = "all";

    searchInput.value = "";

    priceFilter.value = "";

    renderCourses(courses);

    renderTeacherCourses();
   
    renderEnrollmentStats();

    displayMyCourses();

}

const mainSections = Array.from(
    document.querySelectorAll("main > section")
).filter(section => section.id !== "teacherDashboard");

const originalSectionStates = new Map(
    mainSections.map(section => [
        section,
        section.hidden
    ])
);

teacherDashboardBtn.addEventListener("click", function () {

    if (!isTeacher()) {
        alert("Bạn không có quyền truy cập!");
        return;
    }

    mainSections.forEach(section => {
        section.hidden = true;
    });

    teacherDashboard.hidden = false;

    renderTeacherCourses();

renderEnrollmentStats();
    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

});

document.getElementById("backToHomeBtn")
    .addEventListener("click", function () {

        teacherDashboard.hidden = true;

        mainSections.forEach(section => {
            section.hidden = originalSectionStates.get(section);
        });

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    });


document.getElementById(
    "cancelEditCourse"
).addEventListener("click", function () {

    teacherCourseForm.reset();

    document.getElementById(
        "editCourseId"
    ).value = "";

    document.getElementById(
        "courseFormTitle"
    ).textContent = "Thêm khóa học mới";

    document.getElementById(
        "teacherFormMessage"
    ).textContent = "";

});



const savedAdminCourses = localStorage.getItem(
    ADMIN_COURSES_KEY
);

if (savedAdminCourses) {

    try {

        const savedCourses = JSON.parse(savedAdminCourses);

        if (Array.isArray(savedCourses)) {

            courses = savedCourses;

            refreshCourseData();

        }

    } catch (error) {

        console.error(
            "Lỗi đọc dữ liệu khóa học:",
            error
        );

    }

}


function renderEnrollmentStats() {

    const tableBody = document.getElementById(
        'teacherEnrollmentTableBody'
    );

    const studentCount = document.getElementById(
        'teacherStudentCount'
    );

    if (!tableBody) return;

    const enrollments = getEnrollmentRecords();

    const uniqueStudents = new Set(
        enrollments
            .map(item => item.studentEmail)
            .filter(Boolean)
    );

    if (studentCount) {
        studentCount.textContent = uniqueStudents.size;
    }

    if (!courses || courses.length === 0) {

        tableBody.innerHTML = `
            <tr>
                <td colspan="4">Chưa có khóa học.</td>
            </tr>
        `;

        return;
    }

    tableBody.innerHTML = courses.map((course, index) => {

      const studentsInCourse = enrollments.filter(item => {

    const sameId =
        Number(item.courseId) === Number(course.id);

    const sameName =
        String(item.courseName || '').trim().toLowerCase() ===
        String(course.name || '').trim().toLowerCase();

    return sameId || sameName;

});

        const uniqueCourseStudents = new Set(
            studentsInCourse.map(item => item.studentEmail)
        );

        return `
            <tr>
                <td>${index + 1}</td>

                <td>${course.name || 'Chưa có tên'}</td>

                <td>${course.instructor || 'Chưa cập nhật'}</td>

                <td>
                    <strong>${uniqueCourseStudents.size}</strong>
                    học viên
                </td>
            </tr>
        `;

    }).join('');
  }

function renderTeacherQuizResults() {
    const tbody = document.getElementById('teacherQuizResultsBody');

    if (!tbody) return;

    const users = JSON.parse(
        localStorage.getItem(USERS_KEY) || '[]'
    );

    const rows = [];

    function escapeHTML(value) {
        return String(value ?? '').replace(/[&<>"']/g, char => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        })[char]);
    }

    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);

        if (!key || !key.startsWith(QUIZ_RESULTS_KEY + '_')) {
            continue;
        }

        let results;

        try {
            results = JSON.parse(localStorage.getItem(key) || '{}');
        } catch (error) {
            continue;
        }

        const encodedEmail = key.substring(
            (QUIZ_RESULTS_KEY + '_').length
        );

        let email;

        try {
            email = decodeURIComponent(encodedEmail);
        } catch (error) {
            email = encodedEmail;
        }

        const user = users.find(u =>
            String(u.email || '').toLowerCase().trim() ===
            email.toLowerCase().trim()
        );

        const studentName = user?.name || email;

        Object.entries(results).forEach(([courseId, result]) => {
            if (!result) return;

            const course = courses.find(c =>
                String(c.id) === String(courseId)
            );

            rows.push({
                studentName: studentName,
                email: email,
                courseName: course?.name || course?.title || courseId,
                correct: Number(result.correct) || 0,
                total: Number(result.total) || 0,
                score: Number(result.score) || 0
            });
        });
    }

    if (rows.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7">Chưa có kết quả bài tập.</td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = rows.map((r, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>${escapeHTML(r.studentName)}</td>
            <td>${escapeHTML(r.email)}</td>
            <td>${escapeHTML(r.courseName)}</td>
            <td>${r.correct}</td>
            <td>${r.total}</td>
            <td><strong>${r.score}/10</strong></td>
        </tr>
    `).join('');
}