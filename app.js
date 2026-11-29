// ==========================================
// 1. ตั้งค่าการเชื่อมต่อ Supabase (ใส่ค่าจริงของคุณตรงนี้)
// ==========================================
const SUPABASE_URL = 'https://ilqysmlcdwlmopnpjune.supabase.co'; // <-- วาง Project URL ของคุณ
const SUPABASE_ANON_KEY = 'sb_publishable_qLioplt0zVqgcmDoO_s02g_Y4KK9zMm';         // <-- วาง anon public key ของคุณ

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ==========================================
// 2. ตัวแปรสถานะระบบ Admin, สินค้า, หมวดหมู่ และข้อเสนอแนะ
// ==========================================
let adminCreds = JSON.parse(localStorage.getItem('smilebloxz_admin_creds')) || {
    username: 'XyrC',
    password: 'admin1234'
};
let isAdminLoggedIn = sessionStorage.getItem('smilebloxz_is_admin') === 'true';

let categories = JSON.parse(localStorage.getItem('smilebloxz_categories')) || [
    'ชุดมหาวิทยาลัย & ช็อปวิศวะ',
    'ชุดพละ/นักเรียน',
    'ชุดไรเดอร์ (Delivery)'
];

let products = [];
let currentCategory = 'ALL';
let selectedModalItem = null;
const ITEMS_PER_PAGE = 25;
let currentPage = 1;

// ==========================================
// 3. ระบบ Admin Login / Logout และเปิด-ปิด Modal
// ==========================================
function handleAdminNavClick() {
    if (isAdminLoggedIn) {
        openAdminModal('add');
    } else {
        openLoginModal();
    }
}

function openLoginModal() {
    document.getElementById('login-error-box').classList.add('hidden');
    document.getElementById('login-username').value = '';
    document.getElementById('login-password').value = '';
    const modal = document.getElementById('login-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function closeLoginModal() {
    const modal = document.getElementById('login-modal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

function handleAdminLogin(e) {
    e.preventDefault();
    const user = document.getElementById('login-username').value.trim();
    const pass = document.getElementById('login-password').value;
    const errorBox = document.getElementById('login-error-box');
    const card = document.getElementById('login-modal-card');

    if (user === adminCreds.username && pass === adminCreds.password) {
        isAdminLoggedIn = true;
        sessionStorage.setItem('smilebloxz_is_admin', 'true');
        closeLoginModal();
        updateAdminUIState();
        openAdminModal('add');
        showToast(`ยินดีต้อนรับ Admin ${user}!`);
    } else {
        errorBox.classList.remove('hidden');
        card.classList.remove('animate-shake');
        void card.offsetWidth; // trigger reflow
        card.classList.add('animate-shake');
    }
}

function handleAdminLogout() {
    isAdminLoggedIn = false;
    sessionStorage.removeItem('smilebloxz_is_admin');
    closeAdminModal();
    updateAdminUIState();
    showToast('ออกจากระบบ Admin เรียบร้อยแล้ว');
}

function togglePasswordVisibility(inputId, iconId) {
    const input = document.getElementById(inputId);
    const icon = document.getElementById(iconId);
    if (input.type === 'password') {
        input.type = 'text';
        icon.classList.replace('fa-eye', 'fa-eye-slash');
    } else {
        input.type = 'password';
        icon.classList.replace('fa-eye-slash', 'fa-eye');
    }
}

function handleUpdateCredentials(e) {
    e.preventDefault();
    const newUser = document.getElementById('setting-username').value.trim();
    const newPass = document.getElementById('setting-password').value;
    if (!newUser || newPass.length < 4) return;

    adminCreds = { username: newUser, password: newPass };
    localStorage.setItem('smilebloxz_admin_creds', JSON.stringify(adminCreds));
    showToast('อัปเดตชื่อผู้ใช้และรหัสผ่าน Admin เรียบร้อยแล้ว!');
}

function updateAdminUIState() {
    const desktopBtn = document.getElementById('desktop-admin-btn');
    const mobileBtn = document.getElementById('mobile-admin-btn');
    const heroAdminBtn = document.getElementById('hero-admin-btn');
    const barAddBtn = document.getElementById('bar-add-item-btn');
    const roleBadge = document.getElementById('role-badge');
    const aboutAdminBtn = document.getElementById('about-admin-btn');

    if (isAdminLoggedIn) {
        if (desktopBtn) desktopBtn.innerHTML = `<i class="fa-solid fa-sliders text-emerald-400 text-xs"></i><span>จัดการร้าน (Admin)</span>`;
        if (mobileBtn) mobileBtn.innerHTML = `<i class="fa-solid fa-sliders text-emerald-400"></i><span>จัดการร้าน</span>`;
        if (heroAdminBtn) heroAdminBtn.classList.remove('hidden');
        if (barAddBtn) barAddBtn.classList.remove('hidden');
        if (roleBadge) {
            roleBadge.className = 'px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-red-100 text-[#b91c1c] border border-red-200';
            roleBadge.innerHTML = `<i class="fa-solid fa-shield-halved mr-1"></i>โหมดผู้ดูแลระบบ`;
        }
        if (aboutAdminBtn) aboutAdminBtn.innerHTML = `<i class="fa-solid fa-sliders"></i> เปิดแผงควบคุม Admin`;
    } else {
        if (desktopBtn) desktopBtn.innerHTML = `<i class="fa-solid fa-lock text-xs text-red-400"></i><span>Admin Login</span>`;
        if (mobileBtn) mobileBtn.innerHTML = `<i class="fa-solid fa-lock text-red-400"></i><span>Admin Login</span>`;
        if (heroAdminBtn) heroAdminBtn.classList.add('hidden');
        if (barAddBtn) barAddBtn.classList.add('hidden');
        if (roleBadge) {
            roleBadge.className = 'px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200';
            roleBadge.innerHTML = `<i class="fa-regular fa-eye mr-1"></i>โหมดผู้ชม`;
        }
        if (aboutAdminBtn) aboutAdminBtn.innerHTML = `<i class="fa-solid fa-lock"></i> เข้าสู่ระบบผู้ดูแล (Admin)`;
    }
    renderSuggestions();
}

function openAdminModal(defaultTab = 'add') {
    if (!isAdminLoggedIn) {
        openLoginModal();
        return;
    }
    renderCategoryOptions();
    renderAdminCategoryList();
    renderAdminList();
    document.getElementById('setting-username').value = adminCreds.username;
    switchAdminTab(defaultTab);

    const modal = document.getElementById('admin-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function closeAdminModal() {
    const modal = document.getElementById('admin-modal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

function switchAdminTab(tabName) {
    ['add', 'categories', 'manage', 'security'].forEach(t => {
        const panel = document.getElementById(`admin-tab-${t}`);
        const btn = document.getElementById(`tab-btn-${t}`);
        if (panel) panel.classList.toggle('hidden', t !== tabName);
        if (btn) {
            btn.className = t === tabName
                ? 'admin-tab whitespace-nowrap px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 border-[#b91c1c] text-[#b91c1c] transition cursor-pointer'
                : 'admin-tab whitespace-nowrap px-4 py-2.5 text-xs sm:text-sm font-medium border-b-2 border-transparent text-slate-500 hover:text-slate-800 transition cursor-pointer';
        }
    });
}

// ==========================================
// 4. ระบบจัดการหมวดหมู่ (Categories)
// ==========================================
function renderCategoryTabs() {
    const container = document.getElementById('category-tabs');
    if (!container) return;

    const allBtnClass = currentCategory === 'ALL'
        ? 'cat-btn active px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-[#b91c1c] text-white shadow-sm transition cursor-pointer'
        : 'cat-btn px-4 py-2 rounded-xl text-xs sm:text-sm font-medium bg-slate-100 text-slate-600 hover:bg-slate-200/80 transition cursor-pointer';

    let html = `<button onclick="setCategory('ALL')" class="${allBtnClass}">ทั้งหมด (All)</button>`;

    categories.forEach(cat => {
        const isActive = currentCategory === cat;
        const btnClass = isActive
            ? 'cat-btn active px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-[#b91c1c] text-white shadow-sm transition cursor-pointer'
            : 'cat-btn px-4 py-2 rounded-xl text-xs sm:text-sm font-medium bg-slate-100 text-slate-600 hover:bg-slate-200/80 transition cursor-pointer';
        html += `<button onclick="setCategory('${escapeHTML(cat)}')" class="${btnClass}">${escapeHTML(cat)}</button>`;
    });

    container.innerHTML = html;
    const statCats = document.getElementById('stat-total-cats');
    if (statCats) statCats.textContent = categories.length;
}

function renderCategoryOptions() {
    const select = document.getElementById('new-category');
    if (!select) return;
    select.innerHTML = categories.map(cat => `<option value="${escapeHTML(cat)}">${escapeHTML(cat)}</option>`).join('');
}

function handleAddCategory(e) {
    e.preventDefault();
    const input = document.getElementById('new-category-name');
    const name = input.value.trim();
    if (!name) return;

    if (categories.includes(name)) {
        showToast('มีหมวดหมู่นี้อยู่แล้ว!');
        return;
    }

    categories.push(name);
    localStorage.setItem('smilebloxz_categories', JSON.stringify(categories));
    input.value = '';
    renderCategoryTabs();
    renderCategoryOptions();
    renderAdminCategoryList();
    showToast(`เพิ่มหมวดหมู่ "${name}" เรียบร้อยแล้ว`);
}

function deleteCategory(catName) {
    categories = categories.filter(c => c !== catName);
    localStorage.setItem('smilebloxz_categories', JSON.stringify(categories));
    if (currentCategory === catName) currentCategory = 'ALL';
    renderCategoryTabs();
    renderCategoryOptions();
    renderAdminCategoryList();
    renderProducts();
    showToast(`ลบหมวดหมู่ "${catName}" แล้ว`);
}

function renderAdminCategoryList() {
    const list = document.getElementById('admin-category-list');
    const label = document.getElementById('cat-count-label');
    if (!list) return;
    if (label) label.textContent = categories.length;

    list.innerHTML = categories.map(cat => `
        <div class="flex items-center justify-between px-4 py-2.5 bg-white border border-slate-200 rounded-xl">
            <span class="text-sm font-medium text-slate-800">${escapeHTML(cat)}</span>
            <button onclick="deleteCategory('${escapeHTML(cat)}')" class="text-slate-400 hover:text-red-600 text-xs p-1 cursor-pointer">
                <i class="fa-solid fa-trash-can"></i>
            </button>
        </div>
    `).join('');
}

// ==========================================
// 5. เชื่อมต่อ Supabase (SELECT / INSERT / DELETE)
// ==========================================
async function fetchProductsFromSupabase() {
    const grid = document.getElementById('product-grid');
    if (SUPABASE_URL.includes('YOUR-PROJECT-ID')) {
        renderProducts();
        return;
    }

    grid.innerHTML = `
        <div class="col-span-full text-center py-12 text-slate-400">
            <i class="fa-solid fa-spinner fa-spin text-2xl text-[#b91c1c] mb-2"></i>
            <p class="text-sm">กำลังโหลดข้อมูลเสื้อผ้าจากฐานข้อมูล...</p>
        </div>
    `;

    const { data, error } = await supabaseClient
        .from('clothing_items')
        .select('*')
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Supabase Fetch Error:', error);
        showToast('เชื่อมต่อ Supabase ไม่สำเร็จ: ' + error.message);
        renderProducts();
        return;
    }

    products = (data || []).map(row => ({
        id: row.id,
        catalog_id: row.catalog_id,
        name: row.name,
        category: row.category || 'University & Shop',
        item_type: row.item_type || 'เสื้อ (Shirt)',
        price: row.price ?? 5,
        link: row.link || 'https://www.roblox.com/communities',
        image: row.image_url || '',
        desc: row.description || `สินค้า Official จากกลุ่ม SmileBloxZ`
    }));

    renderProducts();
    renderAdminList();
}

async function handleAddProduct(e) {
    e.preventDefault();
    if (SUPABASE_URL.includes('YOUR-PROJECT-ID')) {
        showToast('กรุณาใส่ SUPABASE_URL และ SUPABASE_ANON_KEY ในไฟล์ app.js ก่อนครับ');
        return;
    }

    const saveBtn = document.getElementById('save-btn');
    saveBtn.disabled = true;
    saveBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> กำลังบันทึก...`;

    const name = document.getElementById('new-name').value.trim();
    const catalog_id = document.getElementById('new-catalog-id').value.trim();
    const category = document.getElementById('new-category').value;
    const item_type = document.getElementById('new-item-type').value;
    const price = parseInt(document.getElementById('new-price').value) || 5;
    const link = document.getElementById('new-link').value.trim();
    const image_url = document.getElementById('new-image-url').value.trim() || null;
    const description = document.getElementById('new-desc').value.trim() || null;

    const { error } = await supabaseClient
        .from('clothing_items')
        .insert([{ name, catalog_id, category, item_type, price, link, image_url, description }]);

    saveBtn.disabled = false;
    saveBtn.innerHTML = `<i class="fa-solid fa-cloud-arrow-up"></i> บันทึกลง Supabase`;

    if (error) {
        showToast(error.code === '23505' ? 'เลข Catalog นี้มีอยู่ในระบบแล้ว!' : 'บันทึกไม่สำเร็จ: ' + error.message);
        return;
    }

    document.getElementById('add-product-form').reset();
    document.getElementById('new-price').value = 5;
    currentPage = 1;
    showToast(`เพิ่มชุด "${name}" ลงฐานข้อมูลเรียบร้อย!`);
    await fetchProductsFromSupabase();
}

async function deleteProduct(id) {
    const { error } = await supabaseClient
        .from('clothing_items')
        .delete()
        .eq('id', id);

    if (error) {
        showToast('ลบข้อมูลไม่สำเร็จ: ' + error.message);
        return;
    }

    showToast('ลบรายการออกจากฐานข้อมูลแล้ว');
    await fetchProductsFromSupabase();
}
// ==========================================
// ดึงชื่อชุดและเดาหมวดหมู่อัตโนมัติจากลิงก์ Roblox
// ==========================================
function autoFillFromRobloxLink(url) {
    if (!url) return;

    try {
        // ดึงทั้งเลข ID และชื่อชุดต่อท้าย (รองรับทั้ง /catalog/ และ /th/catalog/)
        const match = url.match(/roblox\.com\/(?:[a-z]{2}\/)?catalog\/(\d+)(?:\/([^/?#]+))?/i);

        if (match) {
            // 1. ใส่เลข Catalog อัตโนมัติ
            const catalogInput = document.getElementById('new-catalog-id');
            if (catalogInput && match[1]) {
                catalogInput.value = match[1];
            }

            // 2. ใส่ชื่อชุดและเลือกหมวดหมู่อัตโนมัติ
            if (match[2]) {
                const extractedName = decodeURIComponent(match[2])
                    .replace(/-/g, ' ')
                    .replace(/\s+/g, ' ')
                    .trim();

                const nameInput = document.getElementById('new-name');
                if (nameInput && extractedName) {
                    nameInput.value = extractedName;
                }
            }
        }
    } catch (err) {
        console.warn('ดึงข้อมูลจากลิงก์ไม่สำเร็จ:', err);
    }
}

// ==========================================
// 6. แสดงผลการ์ดสินค้า & Modal รายละเอียด
// ==========================================
function generateFallbackShirtSVG() {
    return `
    <svg viewBox="0 0 200 220" class="w-full h-full drop-shadow-xl select-none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="100" cy="208" rx="48" ry="7" fill="rgba(0,0,0,0.35)"/>
        <rect x="65" y="142" width="33" height="62" rx="3" fill="#cbd5e1"/>
        <rect x="102" y="142" width="33" height="62" rx="3" fill="#cbd5e1"/>
        <rect x="34" y="68" width="26" height="60" rx="3" fill="#991b1b"/>
        <rect x="34" y="128" width="26" height="14" rx="3" fill="#e2e8f0"/>
        <rect x="140" y="68" width="26" height="60" rx="3" fill="#991b1b"/>
        <rect x="140" y="128" width="26" height="14" rx="3" fill="#e2e8f0"/>
        <rect x="64" y="68" width="72" height="74" rx="4" fill="#b91c1c"/>
        <polygon points="84,68 116,68 108,78 92,78" fill="#ffffff"/>
        <rect x="76" y="18" width="48" height="46" rx="11" fill="#e2e8f0"/>
        <circle cx="91" cy="37" r="3.2" fill="#1e293b"/>
        <circle cx="109" cy="37" r="3.2" fill="#1e293b"/>
        <path d="M 91 47 Q 100 54 109 47" stroke="#1e293b" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    </svg>`;
}

function renderProducts() {
    const grid = document.getElementById('product-grid');
    const initialEmpty = document.getElementById('initial-empty-state');
    const searchEmpty = document.getElementById('search-empty-state');
    const searchQuery = document.getElementById('search-input').value.trim().toLowerCase();
    const typeFilter = document.getElementById('type-filter').value;
    const clearBtn = document.getElementById('clear-search');

    clearBtn.classList.toggle('hidden', searchQuery.length === 0);

    const statTotal = document.getElementById('stat-total-items');
    if (statTotal) statTotal.textContent = products.length;

    if (products.length === 0) {
        grid.innerHTML = '';
        document.getElementById('item-count').textContent = '0';
        searchEmpty.classList.add('hidden');
        initialEmpty.classList.remove('hidden');
        document.getElementById('empty-state-admin-actions').classList.toggle('hidden', !isAdminLoggedIn);
        document.getElementById('empty-state-admin-actions').classList.toggle('flex', isAdminLoggedIn);
        return;
    }

    initialEmpty.classList.add('hidden');

    const filtered = products.filter(item => {
        const matchCat = currentCategory === 'ALL' || item.category === currentCategory;
        const matchType = typeFilter === 'ALL' || item.item_type.includes(typeFilter.split(' ')[0]);
        const matchSearch = item.name.toLowerCase().includes(searchQuery) ||
                            item.desc.toLowerCase().includes(searchQuery) ||
                            String(item.catalog_id).toLowerCase().includes(searchQuery);
        return matchCat && matchType && matchSearch;
    });

    document.getElementById('item-count').textContent = filtered.length;

    if (filtered.length === 0) {
        grid.innerHTML = '';
        searchEmpty.classList.remove('hidden');
        return;
    }

    searchEmpty.classList.add('hidden');

    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const paginatedItems = filtered.slice(startIndex, startIndex + ITEMS_PER_PAGE);

    grid.innerHTML = paginatedItems.map(item => `
        <div onclick="openDetailModal(${item.id})"
             class="product-card group bg-white rounded-3xl border border-slate-200/80 overflow-hidden flex flex-col justify-between cursor-pointer">
            <div>
                <div class="relative bg-gradient-to-b from-[#232734] to-[#171a23] p-5 h-56 flex items-center justify-center overflow-hidden">
                    <span class="absolute top-3 left-3 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white/95 text-[#b91c1c] shadow-xs">
                        ${escapeHTML(item.category)}
                    </span>
                    <span class="absolute top-3 right-3 px-2 py-0.5 rounded-md bg-black/50 text-white/90 text-[10px] font-medium">
                        ${escapeHTML(item.item_type)}
                    </span>
                    <div class="product-img w-40 h-40 flex items-center justify-center">
                        ${item.image
                            ? `<img src="${item.image}" alt="${escapeHTML(item.name)}" class="w-full h-full object-contain drop-shadow-xl" onerror="this.outerHTML=generateFallbackShirtSVG()">`
                            : generateFallbackShirtSVG()}
                    </div>
                </div>
                <div class="p-5 pb-3">
                    <h3 class="font-bold text-slate-900 text-base leading-snug line-clamp-1 group-hover:text-[#b91c1c] transition">
                        ${escapeHTML(item.name)}
                    </h3>
                    <p class="text-xs text-slate-500 mt-1.5 line-clamp-2 leading-relaxed">
                        ${escapeHTML(item.desc)}
                    </p>
                </div>
            </div>
            <div class="px-5 pb-5 pt-2 flex items-center justify-between border-t border-slate-100/80 mt-2">
                <div class="flex items-center gap-1.5">
                    <svg class="w-4 h-4 text-emerald-600 shrink-0" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2L3 7v10l9 5 9-5V7l-9-5zm0 2.3L18.5 8 12 11.7 5.5 8 12 4.3zM5 9.8l6 3.4v6.5l-6-3.4V9.8zm8 9.9v-6.5l6-3.4v6.5l-6 3.4z"/>
                    </svg>
                    <span class="font-extrabold text-slate-900 text-base">${item.price}</span>
                    <span class="text-xs text-slate-500 font-medium">Robux</span>
                </div>
                <span class="inline-flex items-center gap-1 text-xs font-semibold text-[#b91c1c] bg-red-50 group-hover:bg-[#b91c1c] group-hover:text-white px-3 py-1.5 rounded-xl transition">
                    ดูรายละเอียด <i class="fa-solid fa-arrow-right text-[10px]"></i>
                </span>
            </div>
        </div>
    `).join('');

    const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
    renderPagination(totalPages);
}
function renderPagination(totalPages) {
    const wrapper = document.getElementById('pagination-wrapper');
    const prevBtn = document.getElementById('prev-page-btn');
    const nextBtn = document.getElementById('next-page-btn');
    const numbersContainer = document.getElementById('pagination-numbers');
    const curLabel = document.getElementById('current-page-label');
    const totLabel = document.getElementById('total-pages-label');

    if (!wrapper) return;

    // ซ่อนแถบเปลี่ยนหน้าถ้าสินค้ามีไม่เกิน 1 หน้า (น้อยกว่าหรือเท่ากับ 25 ชิ้น)
    // *หากอยากให้โชว์ปุ่มตลอดแม้มีแค่ 1 หน้า ให้ลบ 4 บรรทัดนี้ออกครับ*
    if (totalPages <= 1) {
        wrapper.classList.add('hidden');
        return;
    }

    wrapper.classList.remove('hidden');
    if (curLabel) curLabel.textContent = currentPage;
    if (totLabel) totLabel.textContent = totalPages;

    prevBtn.disabled = currentPage <= 1;
    nextBtn.disabled = currentPage >= totalPages;

    let pages = [];
    if (totalPages <= 7) {
        for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
        pages.push(1);
        if (currentPage > 3) pages.push('...');
        const start = Math.max(2, currentPage - 1);
        const end = Math.min(totalPages - 1, currentPage + 1);
        for (let i = start; i <= end; i++) pages.push(i);
        if (currentPage < totalPages - 2) pages.push('...');
        pages.push(totalPages);
    }

    numbersContainer.innerHTML = pages.map(page => {
        if (page === '...') return `<span class="px-2 py-1 text-sm text-slate-400">...</span>`;
        const isActive = page === currentPage;
        const btnStyle = isActive
            ? 'bg-[#b91c1c] text-white font-bold shadow-sm border-[#b91c1c]'
            : 'bg-slate-50 text-slate-700 hover:bg-red-50 hover:text-[#b91c1c] border-slate-200 font-medium';
        return `<button onclick="changePage(${page})" class="min-w-[36px] h-9 px-3 rounded-xl text-sm border transition cursor-pointer ${btnStyle}">${page}</button>`;
    }).join('');
}

function changePage(newPage) {
    currentPage = newPage;
    renderProducts();
    const catalogEl = document.getElementById('catalog');
    if (catalogEl) {
        window.scrollTo({ top: catalogEl.offsetTop - 90, behavior: 'smooth' });
    }
}

function setCategory(cat) {
    currentCategory = cat;
    currentPage = 1;
    renderCategoryTabs();
    renderProducts();
}

function filterProducts() {
    currentPage = 1;
    renderProducts();
}

function clearSearch() {
    document.getElementById('search-input').value = '';
    currentPage = 1;
    renderProducts();
}

function resetFilters() {
    document.getElementById('search-input').value = '';
    document.getElementById('type-filter').value = 'ALL';
    setCategory('ALL');
}

function toggleMobileMenu() {
    document.getElementById('mobile-menu').classList.toggle('hidden');
}

function openDetailModal(id) {
    const item = products.find(p => p.id === id);
    if (!item) return;

    selectedModalItem = item;
    document.getElementById('modal-badge').textContent = item.category;
    document.getElementById('modal-type-badge').textContent = item.item_type;
    document.getElementById('modal-title').textContent = item.name;
    document.getElementById('modal-desc').textContent = item.desc;
    document.getElementById('modal-price').textContent = item.price;

    const modalImg = document.getElementById('modal-image');
    if (modalImg) {
        modalImg.src = item.image || 'https://tr.rbxcdn.com/30DAY-Avatar-Placeholder/150/150/Avatar/Png';
    }

    const buyLink = document.getElementById('modal-roblox-link');
    if (buyLink && item.link) buyLink.href = item.link;

    const modal = document.getElementById('detail-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function closeDetailModal() {
    const modal = document.getElementById('detail-modal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

function copyItemName() {
    if (!selectedModalItem) return;
    navigator.clipboard.writeText(selectedModalItem.name);
    showToast(`คัดลอกชื่อชุด "${selectedModalItem.name}" เรียบร้อยแล้ว!`);
}

function renderAdminList() {
    const listEl = document.getElementById('admin-product-list');
    const countEl = document.getElementById('admin-count');
    if (countEl) countEl.textContent = products.length;
    if (!listEl) return;

    if (products.length === 0) {
        listEl.innerHTML = `<div class="p-6 text-center text-xs text-slate-400">ยังไม่มีข้อมูลในตาราง clothing_items</div>`;
        return;
    }

    listEl.innerHTML = products.map(item => `
        <div class="flex items-center justify-between px-4 py-2.5 bg-white hover:bg-slate-50 transition">
            <div class="flex items-center gap-3 min-w-0">
                <div class="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center overflow-hidden shrink-0">
                    ${item.image ? `<img src="${item.image}" class="w-full h-full object-contain">` : `<i class="fa-solid fa-shirt text-red-400 text-xs"></i>`}
                </div>
                <div class="truncate">
                    <p class="text-xs sm:text-sm font-semibold text-slate-800 truncate">${escapeHTML(item.name)}</p>
                    <p class="text-[11px] text-slate-400">${escapeHTML(item.category)} • ${escapeHTML(item.item_type)} • ${item.price} Robux</p>
                </div>
            </div>
            <button onclick="deleteProduct(${item.id})"
                    class="ml-2 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-600 text-red-600 hover:text-white text-xs font-medium transition cursor-pointer shrink-0">
                <i class="fa-solid fa-trash-can"></i> ลบ
            </button>
        </div>
    `).join('');
}

// ==========================================
// 7. ระบบข้อเสนอแนะจากผู้ชม (เชื่อมต่อ Supabase)
// ==========================================
let suggestions = [];

async function fetchSuggestionsFromSupabase() {
    const listEl = document.getElementById('suggestion-list');
    if (!listEl || SUPABASE_URL.includes('YOUR-PROJECT-ID')) return;

    const { data, error } = await supabaseClient
        .from('suggestions')
        .select('*')
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Fetch Suggestions Error:', error);
        return;
    }

    suggestions = (data || []).map(row => {
        const d = new Date(row.created_at);
        const dateStr = d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' }) + ' ' +
                        d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) + ' น.';
        return {
            id: row.id,
            username: row.username,
            message: row.message,
            date: dateStr
        };
    });

    renderSuggestions();
}

function renderSuggestions() {
    const listEl = document.getElementById('suggestion-list');
    const countEl = document.getElementById('sug-count');
    if (!listEl) return;

    if (countEl) countEl.textContent = suggestions.length;

    if (suggestions.length === 0) {
        listEl.innerHTML = `<div class="text-center py-10 text-slate-400 text-sm">ยังไม่มีข้อเสนอแนะในขณะนี้</div>`;
        return;
    }

    listEl.innerHTML = suggestions.map(item => `
        <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 hover:border-red-200 transition group">
            <div class="flex items-start justify-between gap-2">
                <div class="flex items-center gap-2.5">
                    <div class="w-9 h-9 rounded-full bg-[#161b26] text-white font-bold text-xs flex items-center justify-center uppercase shrink-0">
                        ${escapeHTML(item.username.slice(0, 2))}
                    </div>
                    <div>
                        <span class="font-bold text-sm text-slate-800">${escapeHTML(item.username)}</span>
                        <span class="block text-[11px] text-slate-400">${escapeHTML(item.date)}</span>
                    </div>
                </div>
                ${isAdminLoggedIn ? `
                <button onclick="deleteSuggestion(${item.id})" title="ลบข้อความ"
                        class="text-slate-400 hover:text-red-600 text-xs p-1.5 transition cursor-pointer">
                    <i class="fa-solid fa-trash-can"></i>
                </button>` : ''}
            </div>
            <p class="text-sm text-slate-600 mt-2.5 leading-relaxed pl-11">${escapeHTML(item.message)}</p>
        </div>
    `).join('');
}

async function handleAddSuggestion(e) {
    e.preventDefault();
    const username = document.getElementById('sug-username').value.trim();
    const message = document.getElementById('sug-message').value.trim();
    if (!username || !message) return;

    const { error } = await supabaseClient
        .from('suggestions')
        .insert([{ username, message }]);

    if (error) {
        showToast('ส่งข้อเสนอแนะไม่สำเร็จ: ' + error.message);
        return;
    }

    document.getElementById('suggestion-form').reset();
    showToast('ส่งข้อเสนอแนะเรียบร้อยแล้ว ขอบคุณสำหรับความคิดเห็นครับ!');
    await fetchSuggestionsFromSupabase();
}

async function deleteSuggestion(id) {
    const { error } = await supabaseClient
        .from('suggestions')
        .delete()
        .eq('id', id);

    if (error) {
        showToast('ลบข้อเสนอแนะไม่สำเร็จ: ' + error.message);
        return;
    }

    showToast('ลบข้อเสนอแนะแล้ว');
    await fetchSuggestionsFromSupabase();
}

function renderSuggestions() {
    const listEl = document.getElementById('suggestion-list');
    const countEl = document.getElementById('sug-count');
    if (!listEl) return;

    if (countEl) countEl.textContent = suggestions.length;

    if (suggestions.length === 0) {
        listEl.innerHTML = `<div class="text-center py-10 text-slate-400 text-sm">ยังไม่มีข้อเสนอแนะในขณะนี้</div>`;
        return;
    }

    listEl.innerHTML = suggestions.map(item => `
        <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 hover:border-red-200 transition group">
            <div class="flex items-start justify-between gap-2">
                <div class="flex items-center gap-2.5">
                    <div class="w-9 h-9 rounded-full bg-[#161b26] text-white font-bold text-xs flex items-center justify-center uppercase shrink-0">
                        ${escapeHTML(item.username.slice(0, 2))}
                    </div>
                    <div>
                        <span class="font-bold text-sm text-slate-800">${escapeHTML(item.username)}</span>
                        <span class="block text-[11px] text-slate-400">${escapeHTML(item.date)}</span>
                    </div>
                </div>
                ${isAdminLoggedIn ? `
                <button onclick="deleteSuggestion('${item.id}')" title="ลบข้อความ"
                        class="text-slate-400 hover:text-red-600 text-xs p-1.5 transition cursor-pointer">
                    <i class="fa-solid fa-trash-can"></i>
                </button>` : ''}
            </div>
            <p class="text-sm text-slate-600 mt-2.5 leading-relaxed pl-11">${escapeHTML(item.message)}</p>
        </div>
    `).join('');
}

function handleAddSuggestion(e) {
    e.preventDefault();
    const username = document.getElementById('sug-username').value.trim();
    const message = document.getElementById('sug-message').value.trim();
    if (!username || !message) return;

    const now = new Date();
    const dateStr = now.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' }) + ' ' +
                    now.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) + ' น.';

    suggestions.unshift({ id: 'SUG-' + Date.now(), username, message, date: dateStr });
    localStorage.setItem('smilebloxz_suggestions', JSON.stringify(suggestions));
    renderSuggestions();
    document.getElementById('suggestion-form').reset();
    showToast('ส่งข้อเสนอแนะเรียบร้อยแล้ว ขอบคุณสำหรับความคิดเห็นครับ!');
}

function deleteSuggestion(id) {
    suggestions = suggestions.filter(s => s.id !== id);
    localStorage.setItem('smilebloxz_suggestions', JSON.stringify(suggestions));
    renderSuggestions();
    showToast('ลบข้อเสนอแนะแล้ว');
}

// ==========================================
// 8. Utilities & Event Listeners
// ==========================================
function escapeHTML(str) {
    return String(str).replace(/[&<>'"]/g, tag => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
    }[tag]));
}

function showToast(message) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'bg-[#161b26] text-white text-xs sm:text-sm px-4 py-3 rounded-2xl shadow-xl border border-slate-700 flex items-center gap-2.5 transition-all transform translate-y-2 opacity-0';
    toast.innerHTML = `<i class="fa-solid fa-circle-check text-emerald-400"></i> <span>${escapeHTML(message)}</span>`;
    container.appendChild(toast);
    requestAnimationFrame(() => toast.classList.remove('translate-y-2', 'opacity-0'));
    setTimeout(() => {
        toast.classList.add('opacity-0', 'translate-y-2');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

window.addEventListener('click', (e) => {
    if (e.target === document.getElementById('detail-modal')) closeDetailModal();
    if (e.target === document.getElementById('login-modal')) closeLoginModal();
    if (e.target === document.getElementById('admin-modal')) closeAdminModal();
});

window.addEventListener('DOMContentLoaded', () => {
    renderCategoryTabs();
    updateAdminUIState();
    renderSuggestions();
    fetchProductsFromSupabase();
    fetchSuggestionsFromSupabase();
});
