const gallery = document.getElementById('gallery');
const emptyState = document.getElementById('emptyState');
const uploadPanel = document.getElementById('uploadPanel');
const previewPanel = document.getElementById('previewPanel');
const addBtn = document.getElementById('addBtn');
const closeUpload = document.getElementById('closeUpload');
const closePreview = document.getElementById('closePreview');
const uploadBtn = document.getElementById('uploadBtn');
const previewDeleteBtn = document.getElementById('previewDeleteBtn');
const imageInput = document.getElementById('imageInput');
const uploadMessage = document.getElementById('uploadMessage');
const previewImage = document.getElementById('previewImage');
const previewName = document.getElementById('previewName');

let currentPreview = null;

async function loadImages() {
    try {
        const response = await fetch('/api/images');
        if (!response.ok) {
            throw new Error('Could not load images');
        }

        const data = await response.json();
        gallery.innerHTML = '';

        if (data.length === 0) {
            emptyState.classList.add('visible');
            return;
        }

        emptyState.classList.remove('visible');

        data.forEach((item) => {
            const card = document.createElement('article');
            card.className = 'image-card';
            card.tabIndex = 0;
            card.innerHTML = `
                <img src="${item.url}" alt="${item.filename}">
                <div class="image-card__overlay">
                    <span>${item.filename}</span>
                    <button class="delete-btn" data-name="${item.filename}">Delete</button>
                </div>
            `;

            const deleteBtn = card.querySelector('.delete-btn');
            deleteBtn.addEventListener('click', (event) => {
                event.stopPropagation();
                deleteImage(item.filename);
            });

            card.addEventListener('click', () => openPreview(item));
            gallery.appendChild(card);
        });
    } catch (error) {
        uploadMessage.textContent = error.message;
    }
}

function openPreview(item) {
    currentPreview = item;
    previewImage.src = item.url;
    previewName.textContent = item.filename;
    previewPanel.classList.remove('hidden');
}

async function deleteImage(filename) {
    const confirmed = confirm(`Delete ${filename}?`);
    if (!confirmed) return;

    try {
        const response = await fetch(`/api/images/${encodeURIComponent(filename)}`, {
            method: 'DELETE'
        });

        if (!response.ok) {
            throw new Error('Delete failed');
        }

        if (currentPreview && currentPreview.filename === filename) {
            previewPanel.classList.add('hidden');
            currentPreview = null;
        }

        uploadMessage.textContent = 'Image deleted successfully';
        loadImages();
    } catch (error) {
        uploadMessage.textContent = error.message;
    }
}

async function uploadImages() {
    const files = imageInput.files;

    if (!files || files.length === 0) {
        uploadMessage.textContent = 'Please select at least one image';
        return;
    }

    const formData = new FormData();
    for (const file of files) {
        formData.append('files', file);
    }

    try {
        uploadMessage.textContent = 'Uploading...';
        const response = await fetch('/api/images', {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            throw new Error('Upload failed');
        }

        const result = await response.json();
        uploadMessage.textContent = `${result.images.length} image(s) uploaded successfully`;
        imageInput.value = '';
        setTimeout(() => {
            uploadPanel.classList.add('hidden');
            uploadMessage.textContent = '';
            loadImages();
        }, 600);
    } catch (error) {
        uploadMessage.textContent = error.message;
    }
}

addBtn.addEventListener('click', () => {
    uploadPanel.classList.remove('hidden');
});

closeUpload.addEventListener('click', () => {
    uploadPanel.classList.add('hidden');
});

closePreview.addEventListener('click', () => {
    previewPanel.classList.add('hidden');
});

previewDeleteBtn.addEventListener('click', () => {
    if (currentPreview) {
        deleteImage(currentPreview.filename);
    }
});

uploadBtn.addEventListener('click', uploadImages);

uploadPanel.addEventListener('click', (event) => {
    if (event.target === uploadPanel) {
        uploadPanel.classList.add('hidden');
    }
});

previewPanel.addEventListener('click', (event) => {
    if (event.target === previewPanel) {
        previewPanel.classList.add('hidden');
    }
});

loadImages();