const API_KEY = "AIzaSyCxVkFbajOrAHK7hVHhV6khjafR56u1-ms";
const CLIENT_ID = "1039488417725-mq4kudfgec9n6apqj3p2srdts5aevpg5.apps.googleusercontent.com";
const SCOPES = 'https://www.googleapis.com/auth/drive.readonly';

const FOLDERS = {
  "Ciencias Básicas": "1Cotn-VUgDtye-NkkDhrungm6zLIFJWSI",
  "Salud": "1EgLuM7WBnA9VeVI49ozHCvHkfEF1cqQz",
  "Química Industrial": "1QJfBRjCOSGh7l4kn7N1Yz1etGxMEKVB8",
  "Ciencias Sociales": "1cRNjLPPMek4F9kOiqOZuKfwHkyLl-iaY",
  "Administración": "1xWSEpY-4p_5pOTAcJlpBL_uRRa8P4RQz",
  "Contabilidad": "1CIjUu4DKRRQw3kZVBPZ0stqrYyYxQ616",
  "Informática": "1k3wnaJNiU3LZlWk2R_Xb-4OihbCtDKMv"
};

let currentFolderId = null;
let gapiInited = false;
let currentCategory = null;

// Inicializar navegación
const nav = document.getElementById('nav-cats');
Object.keys(FOLDERS).forEach(name => {
  const btn = document.createElement('button');
  btn.textContent = name;
  btn.onclick = () => selectCategory(name);
  nav.appendChild(btn);
});

// Elementos DOM
const searchInput = document.getElementById('search');
const signBtn = document.getElementById('signBtn');
const openFolderBtn = document.getElementById('openFolder');
const archivosList = document.getElementById('archivos');
const mobileMenuBtn = document.getElementById('mobileMenuBtn');

// Event listeners
searchInput.addEventListener('input', filterList);
signBtn.addEventListener('click', handleAuth);
openFolderBtn.addEventListener('click', openFolderInDrive);
mobileMenuBtn.addEventListener('click', toggleMobileMenu);

// Inicializar API de Google
function initClient() {
  gapi.client.init({
    apiKey: API_KEY,
    clientId: CLIENT_ID,
    discoveryDocs: ["https://www.googleapis.com/discovery/v1/apis/drive/v3/rest"],
    scope: SCOPES
  }).then(() => {
    gapiInited = true;
    const auth = gapi.auth2.getAuthInstance();
    updateSignButton(auth.isSignedIn.get());
    auth.isSignedIn.listen(updateSignButton);
  }).catch(error => {
    console.error("Error initializing Google API:", error);
    showError("Error al inicializar la aplicación. Por favor, recarga la página.");
  });
}

gapi.load('client:auth2', initClient);

// Manejo de autenticación
function handleAuth() {
  const auth = gapi.auth2.getAuthInstance();
  if (auth.isSignedIn.get()) {
    auth.signOut();
  } else {
    auth.signIn().catch(error => {
      console.error("Error signing in:", error);
      showError("Error al iniciar sesión. Intenta nuevamente.");
    });
  }
}

// Actualizar botón de autenticación
function updateSignButton(signed) {
  const btnIcon = signBtn.querySelector('.btn-icon');
  const btnText = signBtn.querySelector('.btn-text');
  
  if (signed) {
    btnIcon.textContent = '🚪';
    btnText.textContent = 'Cerrar sesión';
    if (currentFolderId) {
      listFiles(currentFolderId);
    }
  } else {
    btnIcon.textContent = '🔑';
    btnText.textContent = 'Iniciar sesión con Google';
    archivosList.innerHTML = '<li class="empty-state">Iniciá sesión con Google para ver los archivos.</li>';
  }
}

// Seleccionar categoría
function selectCategory(name) {
  // Actualizar UI
  document.getElementById('titulo-categoria').textContent = name;
  currentFolderId = FOLDERS[name];
  openFolderBtn.style.display = 'inline-block';
  
  // Actualizar navegación activa
  document.querySelectorAll('#nav-cats button').forEach(btn => {
    btn.classList.remove('active');
  });
  event.target.classList.add('active');
  
  // Cerrar menú móvil si está abierto
  if (nav.classList.contains('open')) {
    toggleMobileMenu();
  }
  
  // Cargar archivos si está autenticado
  const signed = gapi.auth2.getAuthInstance().isSignedIn.get();
  if (signed) {
    listFiles(currentFolderId);
  } else {
    archivosList.innerHTML = '<li class="empty-state">Iniciá sesión con Google para ver los archivos.</li>';
  }
}

// Listar archivos
function listFiles(folderId) {
  showLoading();
  
  gapi.client.drive.files.list({
    q: `'${folderId}' in parents and mimeType='application/pdf' and trashed=false`,
    fields: "files(id, name, webViewLink, modifiedTime)",
    orderBy: "name"
  }).then(response => {
    const files = response.result.files || [];
    const ul = document.getElementById('archivos');
    ul.innerHTML = '';
    
    if (!files.length) {
      ul.innerHTML = '<li class="empty-state">No hay PDFs en esta carpeta.</li>';
      return;
    }
    
    files.forEach(file => {
      const li = document.createElement('li');
      li.dataset.name = file.name.toLowerCase();
      
      const link = document.createElement('a');
      link.className = 'pdf';
      link.href = file.webViewLink;
      link.target = '_blank';
      link.textContent = file.name;
      
      // Agregar información de fecha si está disponible
      if (file.modifiedTime) {
        const dateSpan = document.createElement('span');
        dateSpan.style.fontSize = '0.8rem';
        dateSpan.style.color = '#666';
        dateSpan.style.marginLeft = '10px';
        dateSpan.textContent = ` (${new Date(file.modifiedTime).toLocaleDateString()})`;
        link.appendChild(dateSpan);
      }
      
      li.appendChild(link);
      ul.appendChild(li);
    });
  }).catch(error => {
    console.error("Error listing files:", error);
    showError("Error al cargar los archivos. Intenta nuevamente.");
  });
}

// Filtrar lista
function filterList() {
  const query = searchInput.value.toLowerCase();
  document.querySelectorAll('#archivos li').forEach(li => {
    li.style.display = li.dataset.name.includes(query) ? '' : 'none';
  });
}

// Abrir carpeta en Drive
function openFolderInDrive() {
  if (currentFolderId) {
    window.open(`https://drive.google.com/drive/folders/${currentFolderId}`, '_blank');
  }
}

// Mostrar estado de carga
function showLoading() {
  archivosList.innerHTML = '<li class="loading"><span class="spinner"></span>Cargando archivos...</li>';
}

// Mostrar error
function showError(message) {
  archivosList.innerHTML = `<li class="error-message">${message}</li>`;
}

// Alternar menú móvil
function toggleMobileMenu() {
  nav.classList.toggle('open');
  mobileMenuBtn.textContent = nav.classList.contains('open') ? '✕ Cerrar' : '☰ Menú';
}

// Cerrar menú móvil al hacer clic fuera de él
document.addEventListener('click', (event) => {
  if (!nav.contains(event.target) && event.target !== mobileMenuBtn && nav.classList.contains('open')) {
    toggleMobileMenu();
  }
});