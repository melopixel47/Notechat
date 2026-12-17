const API = '/api';

let token = '';
let currentUser = null;
let notes = [];
let authMode = 'login';
let editingNoteId = null;
let openEditorAfterLogin = false;
let toastTimeout;

const elements = {
    accountAvatar: document.getElementById('accountAvatar'),
    accountDetail: document.getElementById('accountDetail'),
    accountName: document.getElementById('accountName'),
    authAction: document.getElementById('authAction'),
    authDescription: document.getElementById('authDescription'),
    authDialog: document.getElementById('authDialog'),
    authEmail: document.getElementById('authEmail'),
    authFeedback: document.getElementById('authFeedback'),
    authForm: document.getElementById('authForm'),
    authPassword: document.getElementById('authPassword'),
    authSubmit: document.getElementById('authSubmit'),
    authSwitchButton: document.getElementById('authSwitchButton'),
    authSwitchPrompt: document.getElementById('authSwitchPrompt'),
    authTitle: document.getElementById('authTitle'),
    allNotesNav: document.getElementById('allNotesNav'),
    closeAuthButton: document.getElementById('closeAuthButton'),
    closeEditorButton: document.getElementById('closeEditorButton'),
    createNoteButton: document.getElementById('createNoteButton'),
    drawerScrim: document.getElementById('drawerScrim'),
    editorDialog: document.getElementById('editorDialog'),
    editorEyebrow: document.getElementById('editorEyebrow'),
    editorFeedback: document.getElementById('editorFeedback'),
    editorForm: document.getElementById('editorForm'),
    editorTitle: document.getElementById('editorTitle'),
    menuButton: document.getElementById('menuButton'),
    nameField: document.getElementById('nameField'),
    nameInput: document.getElementById('nameInput'),
    noteBody: document.getElementById('noteBody'),
    noteListCount: document.getElementById('sidebarNoteCount'),
    noteTitle: document.getElementById('noteTitle'),
    notesGrid: document.getElementById('notesGrid'),
    notesSummary: document.getElementById('notesSummary'),
    refreshButton: document.getElementById('refreshButton'),
    saveNoteButton: document.getElementById('saveNoteButton'),
    searchInput: document.getElementById('searchInput'),
    signOutAction: document.getElementById('signOutAction'),
    sortSelect: document.getElementById('sortSelect'),
    toast: document.getElementById('toast'),
    cancelEditorButton: document.getElementById('cancelEditorButton')
};

function showToast(text, kind = 'success') {
    window.clearTimeout(toastTimeout);
    elements.toast.textContent = text;
    elements.toast.dataset.kind = kind;
    elements.toast.classList.add('is-visible');
    toastTimeout = window.setTimeout(() => {
        elements.toast.classList.remove('is-visible');
    }, 3600);
}

function renderAuthState() {
    const signedIn = Boolean(token);
    elements.accountName.textContent = signedIn
        ? currentUser?.name || 'Signed in'
        : 'Guest';
    elements.accountDetail.textContent = signedIn
        ? currentUser?.email || 'You can edit notes'
        : 'Sign in to edit notes';
    elements.accountAvatar.textContent = signedIn
        ? (currentUser?.name || currentUser?.email || 'U').charAt(0).toUpperCase()
        : 'G';
    elements.authAction.hidden = signedIn;
    elements.signOutAction.hidden = !signedIn;
}

function clearSession() {
    token = '';
    currentUser = null;
    renderAuthState();
}

async function request(path, options = {}) {
    let response;
    try {
        response = await fetch(`${API}${path}`, options);
    } catch {
        throw new Error('Could not reach the server. Check your connection and try again.');
    }

    let data;
    try {
        data = await response.json();
    } catch {
        if (response.ok) {
            throw new Error('The server returned an invalid response.');
        }
    }

    if (!response.ok) {
        if (response.status === 401 && options.headers?.Authorization) {
            clearSession();
            throw new Error('Your session has expired. Please sign in again.');
        }
        throw new Error(
            data?.message || data?.error || `The request failed (${response.status}).`
        );
    }

    return data;
}

function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        return 'Date unavailable';
    }

    return new Intl.DateTimeFormat(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    }).format(date);
}

function createIconButton(label, className, iconPath) {
    const button = document.createElement('button');
    button.className = className;
    button.type = 'button';
    button.setAttribute('aria-label', label);
    button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${iconPath}</svg>`;
    return button;
}

function createNoteCard(note) {
    const article = document.createElement('article');
    article.className = 'note-card';

    const title = document.createElement('h2');
    title.textContent = note.title;

    const preview = document.createElement('p');
    preview.className = 'note-preview';
    preview.textContent = note.body || 'No additional text';
    if (!note.body) {
        preview.classList.add('is-empty');
    }

    const footer = document.createElement('div');
    footer.className = 'note-card-footer';

    const date = document.createElement('span');
    date.className = 'note-date';
    date.textContent = `Updated ${formatDate(note.updatedAt || note.createdAt)}`;

    const editButton = createIconButton(
        `Edit ${note.title}`,
        'card-action',
        '<path d="m14 5 5 5M4 20l4.3-.9L19 8.4 15.6 5 4.9 15.7 4 20Z" />'
    );
    const editText = document.createElement('span');
    editText.textContent = 'Edit';
    editButton.appendChild(editText);
    editButton.addEventListener('click', () => openEditor(note));

    const deleteButton = createIconButton(
        `Delete ${note.title}`,
        'card-action delete-action',
        '<path d="M4 7h16M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3" />'
    );
    const deleteText = document.createElement('span');
    deleteText.textContent = 'Delete';
    deleteButton.appendChild(deleteText);
    deleteButton.addEventListener('click', () => deleteNote(note));

    footer.append(date, editButton, deleteButton);
    article.append(title, preview, footer);
    return article;
}

function createEmptyState(title, description, buttonLabel, onClick) {
    const state = document.createElement('section');
    state.className = 'empty-state';

    const mark = document.createElement('span');
    mark.className = 'empty-mark';
    mark.setAttribute('aria-hidden', 'true');
    mark.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 3.75h8.5L19 8.3v11.95H6a1.5 1.5 0 0 1-1.5-1.5V5.25A1.5 1.5 0 0 1 6 3.75Z"/><path d="M14 4v5h5M8 13h8M8 16.5h5"/></svg>';

    const heading = document.createElement('h2');
    heading.textContent = title;
    const copy = document.createElement('p');
    copy.textContent = description;
    state.append(mark, heading, copy);

    if (buttonLabel && onClick) {
        const button = document.createElement('button');
        button.className = 'button button-primary';
        button.type = 'button';
        button.textContent = buttonLabel;
        button.addEventListener('click', onClick);
        state.appendChild(button);
    }
    return state;
}

function renderNotes() {
    const query = elements.searchInput.value.trim().toLocaleLowerCase();
    const visibleNotes = notes.filter(note =>
        `${note.title || ''} ${note.body || ''}`.toLocaleLowerCase().includes(query)
    );

    if (elements.sortSelect.value === 'title') {
        visibleNotes.sort((left, right) =>
            (left.title || '').localeCompare(right.title || '', undefined, {
                sensitivity: 'base'
            })
        );
    } else {
        visibleNotes.sort(
            (left, right) =>
                new Date(right.updatedAt || right.createdAt) -
                new Date(left.updatedAt || left.createdAt)
        );
    }

    elements.noteListCount.textContent = String(notes.length);
    elements.notesSummary.textContent = query
        ? `${visibleNotes.length} of ${notes.length} notes`
        : `${notes.length} ${notes.length === 1 ? 'note' : 'notes'}`;
    elements.notesGrid.replaceChildren();

    if (visibleNotes.length === 0) {
        if (query) {
            elements.notesGrid.appendChild(
                createEmptyState(
                    'No notes found',
                    'Try a different search, or clear the search field.',
                    'Clear search',
                    () => {
                        elements.searchInput.value = '';
                        renderNotes();
                        elements.searchInput.focus();
                    }
                )
            );
        } else {
            elements.notesGrid.appendChild(
                createEmptyState(
                    'A fresh page',
                    'Your notes will live here. Start with one thought, reminder, or idea.',
                    'Create your first note',
                    () => openEditor()
                )
            );
        }
        return;
    }

    visibleNotes.forEach(note => elements.notesGrid.appendChild(createNoteCard(note)));
}

async function loadNotes() {
    elements.notesGrid.setAttribute('aria-busy', 'true');
    elements.notesGrid.innerHTML = '<div class="skeleton-card" aria-hidden="true"></div><div class="skeleton-card" aria-hidden="true"></div><div class="skeleton-card" aria-hidden="true"></div>';
    elements.notesSummary.textContent = 'Loading notes…';
    elements.refreshButton.classList.add('is-loading');
    elements.refreshButton.disabled = true;

    try {
        const result = await request('/notes');
        if (!Array.isArray(result)) {
            throw new Error('The server returned an invalid notes list.');
        }
        notes = result;
        renderNotes();
    } catch (error) {
        console.error('Error loading notes:', error);
        elements.notesSummary.textContent = 'Could not load notes';
        elements.notesGrid.replaceChildren(
            createEmptyState(
                'Notes could not be loaded',
                error.message,
                'Try again',
                loadNotes
            )
        );
        showToast(`Could not load notes: ${error.message}`, 'error');
    } finally {
        elements.notesGrid.setAttribute('aria-busy', 'false');
        elements.refreshButton.classList.remove('is-loading');
        elements.refreshButton.disabled = false;
    }
}

function setAuthMode(mode) {
    authMode = mode;
    const registering = mode === 'register';
    elements.authTitle.textContent = registering ? 'Create your account' : 'Sign in';
    elements.authDescription.textContent = registering
        ? 'Create an account to start managing notes.'
        : 'Sign in to create, edit, and delete notes.';
    elements.nameField.hidden = !registering;
    elements.nameInput.required = registering;
    elements.authPassword.autocomplete = registering ? 'new-password' : 'current-password';
    elements.authSubmit.textContent = registering ? 'Create account' : 'Sign in';
    elements.authSwitchPrompt.textContent = registering ? 'Already have an account?' : 'New here?';
    elements.authSwitchButton.textContent = registering ? 'Sign in' : 'Create an account';
    elements.authFeedback.textContent = '';
    elements.authFeedback.dataset.kind = '';
}

function openAuthDialog() {
    setAuthMode('login');
    if (!elements.authDialog.open) {
        elements.authDialog.showModal();
    }
    window.setTimeout(() => elements.authEmail.focus(), 0);
}

function openEditor(note = null) {
    if (!token) {
        openEditorAfterLogin = true;
        openAuthDialog();
        elements.authFeedback.textContent = 'Sign in to create or edit a note.';
        return;
    }

    editingNoteId = note?._id || null;
    elements.editorTitle.textContent = editingNoteId ? 'Edit note' : 'New note';
    elements.editorEyebrow.textContent = editingNoteId ? 'MAKE IT YOURS' : 'A NEW THOUGHT';
    elements.noteTitle.value = note?.title || '';
    elements.noteBody.value = note?.body || '';
    elements.editorFeedback.textContent = '';
    elements.saveNoteButton.textContent = editingNoteId ? 'Save changes' : 'Save note';
    elements.editorDialog.showModal();
    elements.noteTitle.focus();
}

async function handleAuthSubmit(event) {
    event.preventDefault();
    elements.authSubmit.disabled = true;
    elements.authFeedback.textContent = '';

    const body = {
        email: elements.authEmail.value.trim(),
        password: elements.authPassword.value
    };
    const registering = authMode === 'register';
    if (registering) {
        body.name = elements.nameInput.value.trim();
    }

    try {
        const result = await request(`/auth/${registering ? 'register' : 'login'}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });

        if (registering) {
            setAuthMode('login');
            elements.authEmail.value = body.email;
            elements.authFeedback.textContent = 'Account created. Sign in with your new credentials.';
            elements.authFeedback.dataset.kind = 'success';
            elements.authPassword.value = '';
            return;
        }

        if (!result?.token) {
            throw new Error('The server did not return an authentication token.');
        }
        token = result.token;
        currentUser = result.user || null;
        renderAuthState();
        elements.authDialog.close();
        elements.authForm.reset();
        showToast(`Welcome${currentUser?.name ? `, ${currentUser.name}` : ''}.`);

        if (openEditorAfterLogin) {
            openEditorAfterLogin = false;
            openEditor();
        }
    } catch (error) {
        console.error(`Error ${registering ? 'registering' : 'signing in'}:`, error);
        elements.authFeedback.textContent = error.message;
        elements.authFeedback.dataset.kind = 'error';
    } finally {
        elements.authSubmit.disabled = false;
    }
}

async function saveNote(event) {
    event.preventDefault();
    if (!token) {
        elements.editorDialog.close();
        openEditorAfterLogin = true;
        openAuthDialog();
        return;
    }

    elements.saveNoteButton.disabled = true;
    elements.editorFeedback.textContent = '';
    const isEditing = Boolean(editingNoteId);

    try {
        await request(isEditing ? `/notes/${encodeURIComponent(editingNoteId)}` : '/notes', {
            method: isEditing ? 'PUT' : 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
                title: elements.noteTitle.value.trim(),
                body: elements.noteBody.value
            })
        });

        elements.editorDialog.close();
        showToast(isEditing ? 'Changes saved.' : 'Note created.');
        await loadNotes();
    } catch (error) {
        console.error(`Error ${isEditing ? 'updating' : 'creating'} note:`, error);
        elements.editorFeedback.textContent = error.message;
        elements.editorFeedback.dataset.kind = 'error';
    } finally {
        elements.saveNoteButton.disabled = false;
    }
}

async function deleteNote(note) {
    if (!token) {
        openAuthDialog();
        elements.authFeedback.textContent = 'Sign in to delete notes.';
        return;
    }
    if (!window.confirm(`Delete “${note.title}”? This cannot be undone.`)) {
        return;
    }

    try {
        await request(`/notes/${encodeURIComponent(note._id)}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` }
        });
        showToast('Note deleted.');
        await loadNotes();
    } catch (error) {
        console.error('Error deleting note:', error);
        showToast(`Could not delete note: ${error.message}`, 'error');
    }
}

function setDrawerOpen(isOpen) {
    document.body.classList.toggle('drawer-open', isOpen);
    elements.menuButton.setAttribute('aria-expanded', String(isOpen));
    elements.menuButton.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
}

elements.authForm.addEventListener('submit', handleAuthSubmit);
elements.authSwitchButton.addEventListener('click', () => {
    setAuthMode(authMode === 'login' ? 'register' : 'login');
});
elements.authAction.addEventListener('click', openAuthDialog);
elements.signOutAction.addEventListener('click', () => {
    clearSession();
    showToast('You have signed out.');
});
elements.closeAuthButton.addEventListener('click', () => {
    elements.authDialog.close();
    openEditorAfterLogin = false;
});
elements.createNoteButton.addEventListener('click', () => openEditor());
elements.editorForm.addEventListener('submit', saveNote);
elements.closeEditorButton.addEventListener('click', () => elements.editorDialog.close());
elements.cancelEditorButton.addEventListener('click', () => elements.editorDialog.close());
elements.refreshButton.addEventListener('click', loadNotes);
elements.searchInput.addEventListener('input', renderNotes);
elements.sortSelect.addEventListener('change', renderNotes);
elements.allNotesNav.addEventListener('click', () => {
    elements.searchInput.value = '';
    renderNotes();
    setDrawerOpen(false);
});
elements.menuButton.addEventListener('click', () => {
    setDrawerOpen(!document.body.classList.contains('drawer-open'));
});
elements.drawerScrim.addEventListener('click', () => setDrawerOpen(false));
document.addEventListener('keydown', event => {
    if (event.key === '/' && !elements.authDialog.open && !elements.editorDialog.open) {
        const target = event.target;
        if (target instanceof HTMLElement && !['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) {
            event.preventDefault();
            elements.searchInput.focus();
        }
    }
    if (event.key === 'Escape') {
        setDrawerOpen(false);
    }
});

renderAuthState();
loadNotes();
