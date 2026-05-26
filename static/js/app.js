// State parameters
let booksState = [];
let dbConnected = false;

// DOM Elements
const dbStatusDot = document.getElementById('db-status-dot');
const dbStatusText = document.getElementById('db-status-text');

const statsTotalBooks = document.getElementById('stats-total-books');
const statsTotalPages = document.getElementById('stats-total-pages');
const statsAvgPages = document.getElementById('stats-avg-pages');

const booksGrid = document.getElementById('books-grid');
const catalogLoader = document.getElementById('catalog-loader');
const catalogEmpty = document.getElementById('catalog-empty');
const searchInput = document.getElementById('search-input');

// Add Book panel controls
const addPanel = document.getElementById('add-panel');
const addPanelBackdrop = document.getElementById('add-panel-backdrop');
const addBtnNav = document.getElementById('nav-add-btn');
const addBtnHeader = document.getElementById('header-add-btn');
const addBtnEmpty = document.getElementById('empty-add-btn');
const addPanelClose = document.getElementById('add-panel-close');
const addPanelCancel = document.getElementById('add-panel-cancel');
const addBookForm = document.getElementById('add-book-form');

// Edit Book modal controls
const editModal = document.getElementById('edit-modal');
const editModalBackdrop = document.getElementById('edit-modal-backdrop');
const editModalClose = document.getElementById('edit-modal-close');
const editModalCancel = document.getElementById('edit-modal-cancel');
const editBookForm = document.getElementById('edit-book-form');

// Toast container
const toastContainer = document.getElementById('toast-container');

/* ----------------------------------------------------
   NOTIFICATION ENGINE (TOASTS)
   ---------------------------------------------------- */
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let iconClass = 'fa-circle-check';
    if (type === 'error') iconClass = 'fa-triangle-exclamation';
    if (type === 'info') iconClass = 'fa-circle-info';
    
    toast.innerHTML = `
        <i class="fa-solid ${iconClass} toast-icon"></i>
        <div class="toast-message">${message}</div>
    `;
    
    toastContainer.appendChild(toast);
    
    // Auto remove after 4 seconds
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(15px)';
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

/* ----------------------------------------------------
   PANEL SLIDE/MODAL DISPLAY TOGGLES
   ---------------------------------------------------- */
function toggleAddPanel(show) {
    if (show) {
        addPanel.classList.add('active');
        addPanelBackdrop.classList.add('active');
        document.getElementById('add-title').focus();
    } else {
        addPanel.classList.remove('active');
        addPanelBackdrop.classList.remove('active');
        addBookForm.reset();
    }
}

function toggleEditModal(show) {
    if (show) {
        editModal.classList.add('active');
        editModalBackdrop.classList.add('active');
    } else {
        editModal.classList.remove('active');
        editModalBackdrop.classList.remove('active');
        editBookForm.reset();
    }
}

// Add Panel Event Bindings
addBtnNav.addEventListener('click', (e) => { e.preventDefault(); toggleAddPanel(true); });
addBtnHeader.addEventListener('click', () => toggleAddPanel(true));
addBtnEmpty.addEventListener('click', () => toggleAddPanel(true));
addPanelClose.addEventListener('click', () => toggleAddPanel(false));
addPanelCancel.addEventListener('click', () => toggleAddPanel(false));
addPanelBackdrop.addEventListener('click', () => toggleAddPanel(false));

// Edit Modal Event Bindings
editModalClose.addEventListener('click', () => toggleEditModal(false));
editModalCancel.addEventListener('click', () => toggleEditModal(false));
editModalBackdrop.addEventListener('click', () => toggleEditModal(false));

/* ----------------------------------------------------
   DB CONNECTION AND FETCH APIS
   ---------------------------------------------------- */
async function checkSystemConnection() {
    try {
        const res = await fetch('/');
        if (res.ok) {
            const data = await res.json();
            dbConnected = data.database_connected;
            updateDBStatusUI(dbConnected);
        } else {
            throw new Error();
        }
    } catch (e) {
        dbConnected = false;
        updateDBStatusUI(false);
    }
}

function updateDBStatusUI(connected) {
    dbStatusDot.className = 'db-status-dot';
    if (connected) {
        dbStatusDot.classList.add('online');
        dbStatusText.innerText = 'Database: Connected';
    } else {
        dbStatusDot.classList.add('offline');
        dbStatusText.innerText = 'Database: Offline';
        showToast('Connection warning: Database not accessible. Check .env configurations.', 'error');
    }
}

async function fetchBooks() {
    catalogLoader.classList.remove('hidden');
    booksGrid.classList.add('hidden');
    catalogEmpty.classList.add('hidden');
    
    try {
        const res = await fetch('/books/');
        if (res.ok) {
            booksState = await res.json();
            renderBooks(booksState);
            calculateAnalytics(booksState);
        } else {
            throw new Error('Database connection failed.');
        }
    } catch (e) {
        booksState = [];
        renderBooks([]);
        calculateAnalytics([]);
        showToast('Failed to load books catalog.', 'error');
    } finally {
        catalogLoader.classList.add('hidden');
    }
}

/* ----------------------------------------------------
   ANALYTICS CALCULATIONS
   ---------------------------------------------------- */
function calculateAnalytics(books) {
    const total = books.length;
    let totalPages = 0;
    let validPageCountBooks = 0;

    books.forEach(b => {
        if (b.pages) {
            totalPages += b.pages;
            validPageCountBooks++;
        }
    });

    const avgPages = validPageCountBooks > 0 ? Math.round(totalPages / validPageCountBooks) : 0;

    statsTotalBooks.innerText = total;
    statsTotalPages.innerText = totalPages.toLocaleString();
    statsAvgPages.innerText = `${avgPages} pages`;
}

/* ----------------------------------------------------
   RENDER ENGINE
   ---------------------------------------------------- */
function renderBooks(books) {
    booksGrid.innerHTML = '';
    
    if (books.length === 0) {
        catalogEmpty.classList.remove('hidden');
        booksGrid.classList.add('hidden');
        return;
    }
    
    catalogEmpty.classList.add('hidden');
    booksGrid.classList.remove('hidden');
    
    books.forEach(book => {
        const card = document.createElement('div');
        card.className = 'book-card';
        
        const yearDisplay = book.published_year ? book.published_year : 'N/A';
        const pagesDisplay = book.pages ? `${book.pages} pgs` : 'N/A';
        const isbnDisplay = book.isbn ? book.isbn : 'N/A';
        
        card.innerHTML = `
            <div class="book-card-header">
                <h4 class="book-card-title">${escapeHtml(book.title)}</h4>
                <span class="book-card-author">by ${escapeHtml(book.author)}</span>
            </div>
            <div class="book-card-details">
                <div class="detail-item"><i class="fa-solid fa-calendar-days"></i> Year: ${yearDisplay}</div>
                <div class="detail-item"><i class="fa-solid fa-file-lines"></i> Pages: ${pagesDisplay}</div>
                <div class="detail-item" style="grid-column: span 2;">
                    <i class="fa-solid fa-barcode"></i> ISBN: ${isbnDisplay}
                </div>
            </div>
            <div class="book-card-footer">
                <button class="btn btn-edit-outline edit-btn" data-id="${book.id}">
                    <i class="fa-solid fa-pen-to-square"></i> Edit
                </button>
                <button class="btn btn-danger-outline delete-btn" data-id="${book.id}">
                    <i class="fa-solid fa-trash-can"></i> Delete
                </button>
            </div>
        `;
        
        // Event listeners inside grid card buttons
        card.querySelector('.edit-btn').addEventListener('click', () => openEditForm(book));
        card.querySelector('.delete-btn').addEventListener('click', () => triggerDeleteBook(book.id, book.title));
        
        booksGrid.appendChild(card);
    });
}

function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.toString().replace(/[&<>"']/g, m => map[m]);
}

/* ----------------------------------------------------
   FILTERING/SEARCH
   ---------------------------------------------------- */
searchInput.addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase().trim();
    if (!query) {
        renderBooks(booksState);
        return;
    }
    
    const filtered = booksState.filter(book => 
        book.title.toLowerCase().includes(query) ||
        book.author.toLowerCase().includes(query) ||
        (book.isbn && book.isbn.toLowerCase().includes(query))
    );
    
    renderBooks(filtered);
});

/* ----------------------------------------------------
   CRUD HANDLERS (CREATE, UPDATE, DELETE)
   ---------------------------------------------------- */

// 1. ADD BOOK SUBMISSION
bookFormPayload = (prefix) => {
    const title = document.getElementById(`${prefix}-title`).value.trim();
    const author = document.getElementById(`${prefix}-author`).value.trim();
    const yearInput = document.getElementById(`${prefix}-year`).value;
    const pagesInput = document.getElementById(`${prefix}-pages`).value;
    const isbnInput = document.getElementById(`${prefix}-isbn`).value.trim();

    return {
        title: title,
        author: author,
        published_year: yearInput ? parseInt(yearInput) : null,
        pages: pagesInput ? parseInt(pagesInput) : null,
        isbn: isbnInput ? isbnInput : null
    };
};

addBookForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = bookFormPayload('add');

    try {
        const res = await fetch('/books/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (res.status === 201) {
            showToast('Book created successfully!', 'success');
            toggleAddPanel(false);
            fetchBooks();
            checkSystemConnection();
        } else {
            const err = await res.json();
            showToast(err.detail || 'Failed to create book.', 'error');
        }
    } catch (e) {
        showToast('Network error during addition.', 'error');
    }
});

// 2. OPEN EDIT FORM Populate
function openEditForm(book) {
    document.getElementById('edit-id').value = book.id;
    document.getElementById('edit-title').value = book.title;
    document.getElementById('edit-author').value = book.author;
    document.getElementById('edit-year').value = book.published_year || '';
    document.getElementById('edit-pages').value = book.pages || '';
    document.getElementById('edit-isbn').value = book.isbn || '';
    toggleEditModal(true);
}

// 3. UPDATE BOOK SUBMISSION
editBookForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const bookId = document.getElementById('edit-id').value;
    const payload = bookFormPayload('edit');

    try {
        const res = await fetch(`/books/${bookId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (res.ok) {
            showToast('Book updated successfully!', 'success');
            toggleEditModal(false);
            fetchBooks();
        } else {
            const err = await res.json();
            showToast(err.detail || 'Failed to update book.', 'error');
        }
    } catch (e) {
        showToast('Network error during update.', 'error');
    }
});

// 4. DELETE BOOK ACTIONS
async function triggerDeleteBook(id, title) {
    if (confirm(`Are you sure you want to delete "${title}"?`)) {
        try {
            const res = await fetch(`/books/${id}`, {
                method: 'DELETE'
            });

            if (res.ok) {
                showToast(`"${title}" has been deleted.`, 'info');
                fetchBooks();
                checkSystemConnection();
            } else {
                const err = await res.json();
                showToast(err.detail || 'Failed to delete book.', 'error');
            }
        } catch (e) {
            showToast('Network error during deletion.', 'error');
        }
    }
}

/* ----------------------------------------------------
   BOOTSTRAP APP
   ---------------------------------------------------- */
document.addEventListener('DOMContentLoaded', () => {
    checkSystemConnection();
    fetchBooks();
});
