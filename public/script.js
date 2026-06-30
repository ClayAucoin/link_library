const form = document.getElementById('linkForm');
const linkIdInput = document.getElementById('linkId');
const titleInput = document.getElementById('title');
const urlInput = document.getElementById('url');
const descriptionInput = document.getElementById('description');
const linkList = document.getElementById('linkList');
const emptyState = document.getElementById('emptyState');
const message = document.getElementById('message');
const formTitle = document.getElementById('formTitle');
const saveButton = document.getElementById('saveButton');
const cancelButton = document.getElementById('cancelButton');
const searchBox = document.getElementById('searchBox');

let links = [];

async function loadLinks() {
  const response = await fetch('/api/links');
  links = await response.json();
  renderLinks();
}

function renderLinks() {
  const searchTerm = searchBox.value.trim().toLowerCase();

  const filteredLinks = links.filter(link => {
    return (
      link.title.toLowerCase().includes(searchTerm) ||
      link.url.toLowerCase().includes(searchTerm) ||
      (link.description || '').toLowerCase().includes(searchTerm)
    );
  });

  linkList.innerHTML = '';
  emptyState.classList.toggle('hidden', filteredLinks.length > 0);

  filteredLinks.forEach(link => {
    const card = document.createElement('article');
    card.className = 'link-card';

    const index = links.findIndex(item => item.id === link.id);
    const isFirst = index === 0;
    const isLast = index === links.length - 1;

    const descriptionHtml = link.description && link.description.trim()
      ? `<p>${escapeHtml(link.description)}</p>`
      : '';

    card.innerHTML = `
      <div class="card-header">
        <h3>
          <a href="${escapeAttribute(link.url)}" target="_blank" rel="noopener noreferrer">
            ${escapeHtml(link.title)}
          </a>
        </h3>

        <div class="card-actions" aria-label="Actions for ${escapeAttribute(link.title)}">
          <button type="button" class="small secondary" data-action="up" data-id="${escapeAttribute(link.id)}" ${isFirst ? 'disabled' : ''}>↑</button>
          <button type="button" class="small secondary" data-action="down" data-id="${escapeAttribute(link.id)}" ${isLast ? 'disabled' : ''}>↓</button>
          <button type="button" class="small" data-action="edit" data-id="${escapeAttribute(link.id)}">Edit</button>
          <button type="button" class="small danger" data-action="delete" data-id="${escapeAttribute(link.id)}">Delete</button>
        </div>
      </div>

      ${descriptionHtml}
    `;

    linkList.appendChild(card);
  });
}

async function saveLink(event) {
  event.preventDefault();

  const id = linkIdInput.value;
  const payload = {
    title: titleInput.value,
    url: urlInput.value,
    description: descriptionInput.value
  };

  const endpoint = id ? `/api/links/${id}` : '/api/links';
  const method = id ? 'PUT' : 'POST';

  const response = await fetch(endpoint, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const data = await response.json();
    showMessage(data.error || 'Something went wrong.', true);
    return;
  }

  resetForm();
  await loadLinks();
  showMessage(id ? 'Link updated.' : 'Link added.');
}

function editLink(id) {
  const link = links.find(item => item.id === id);
  if (!link) return;

  linkIdInput.value = link.id;
  titleInput.value = link.title;
  urlInput.value = link.url;
  descriptionInput.value = link.description;

  formTitle.textContent = 'Edit Link';
  saveButton.textContent = 'Save Changes';
  cancelButton.classList.remove('hidden');
  titleInput.focus();
}

async function deleteLink(id) {
  const link = links.find(item => item.id === id);
  if (!link) return;

  if (!confirm(`Delete "${link.title}"?`)) return;

  const response = await fetch(`/api/links/${id}`, { method: 'DELETE' });

  if (!response.ok) {
    showMessage('Could not delete link.', true);
    return;
  }

  await loadLinks();
  showMessage('Link deleted.');
}

async function moveLink(id, direction) {
  const index = links.findIndex(item => item.id === id);
  if (index === -1) return;

  const newIndex = direction === 'up' ? index - 1 : index + 1;
  if (newIndex < 0 || newIndex >= links.length) return;

  [links[index], links[newIndex]] = [links[newIndex], links[index]];
  renderLinks();

  const response = await fetch('/api/links/reorder', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ids: links.map(link => link.id) })
  });

  if (!response.ok) {
    await loadLinks();
    showMessage('Could not save the new order.', true);
    return;
  }

  showMessage('Order updated.');
}

function resetForm() {
  form.reset();
  linkIdInput.value = '';
  formTitle.textContent = 'Add a Link';
  saveButton.textContent = 'Add Link';
  cancelButton.classList.add('hidden');
}

function showMessage(text, isError = false) {
  message.textContent = text;
  message.style.color = isError ? '#b91c1c' : '#166534';

  window.clearTimeout(showMessage.timer);
  showMessage.timer = window.setTimeout(() => {
    message.textContent = '';
  }, 3000);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function escapeAttribute(value) {
  return escapeHtml(value);
}

form.addEventListener('submit', saveLink);
cancelButton.addEventListener('click', resetForm);
searchBox.addEventListener('input', renderLinks);

linkList.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;

  const id = button.dataset.id;
  const action = button.dataset.action;

  if (action === 'edit') editLink(id);
  if (action === 'delete') deleteLink(id);
  if (action === 'up') moveLink(id, 'up');
  if (action === 'down') moveLink(id, 'down');
});

loadLinks().catch(() => {
  showMessage('Could not load links.', true);
});
