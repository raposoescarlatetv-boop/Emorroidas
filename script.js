const videoExtensions = new Set([
  '3g2', '3gp', 'avi', 'm4v', 'mkv', 'mov', 'mp4', 'mpeg', 'mpg', 'ogg', 'ogv', 'webm'
]);

const playerTabButton = document.querySelector('#open-player-tab');
const moviesTabButton = document.querySelector('#open-movies-tab');
const playerPanel = document.querySelector('#reproducoes-panel');
const moviesPanel = document.querySelector('#filmes-panel');
const folderPicker = document.querySelector('#folder-picker');
const shuffleButton = document.querySelector('#shuffle-button');
const previousButton = document.querySelector('#previous-button');
const nextButton = document.querySelector('#next-button');
const videoPlayer = document.querySelector('#video-player');
const emptyState = document.querySelector('#empty-state');
const playlist = document.querySelector('#playlist');
const playlistCount = document.querySelector('#playlist-count');
const moviesGrid = document.querySelector('#movies-grid');
const moviesCount = document.querySelector('#movies-count');

let videos = [];
let currentIndex = -1;
let currentObjectUrl = null;

function showTab(tabName) {
  const showMovies = tabName === 'movies';

  playerTabButton.classList.toggle('active', !showMovies);
  moviesTabButton.classList.toggle('active', showMovies);
  playerTabButton.setAttribute('aria-selected', String(!showMovies));
  moviesTabButton.setAttribute('aria-selected', String(showMovies));
  playerPanel.hidden = showMovies;
  moviesPanel.hidden = !showMovies;
  playerPanel.classList.toggle('active', !showMovies);
  moviesPanel.classList.toggle('active', showMovies);
}

function isVideoFile(file) {
  const extension = file.name.split('.').pop().toLowerCase();
  return file.type.startsWith('video/') || videoExtensions.has(extension);
}

function shuffleVideos() {
  for (let index = videos.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [videos[index], videos[randomIndex]] = [videos[randomIndex], videos[index]];
  }
}

function updateControls() {
  const hasVideos = videos.length > 0;
  shuffleButton.disabled = !hasVideos;
  previousButton.disabled = !hasVideos;
  nextButton.disabled = !hasVideos;
  const countLabel = `${videos.length} ${videos.length === 1 ? 'vídeo' : 'vídeos'}`;
  playlistCount.textContent = countLabel;
  moviesCount.textContent = countLabel;
}

function renderPlaylist() {
  playlist.innerHTML = '';

  videos.forEach((video, index) => {
    const item = document.createElement('li');
    item.textContent = video.path;
    item.classList.toggle('active', index === currentIndex);
    item.addEventListener('click', () => playVideo(index));
    playlist.appendChild(item);
  });
}

function renderMoviesGrid() {
  moviesGrid.innerHTML = '';

  if (!videos.length) {
    const message = document.createElement('p');
    message.className = 'empty-movies-message';
    message.textContent = 'Nenhum filme foi carregado ainda. Adicione uma pasta para preencher esta aba.';
    moviesGrid.appendChild(message);
    return;
  }

  videos.forEach((video, index) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'movie-card';
    card.classList.toggle('active', index === currentIndex);
    card.innerHTML = `<span>Filme ${index + 1}</span><strong></strong><small></small>`;
    card.querySelector('strong').textContent = video.file.name;
    card.querySelector('small').textContent = video.path;
    card.addEventListener('click', () => {
      playVideo(index);
      showTab('player');
    });
    moviesGrid.appendChild(card);
  });
}

function renderPanels() {
  renderPlaylist();
  renderMoviesGrid();
}

function releaseCurrentObjectUrl() {
  if (currentObjectUrl) {
    URL.revokeObjectURL(currentObjectUrl);
    currentObjectUrl = null;
  }
}

function playVideo(index) {
  if (!videos.length) {
    currentIndex = -1;
    releaseCurrentObjectUrl();
    videoPlayer.removeAttribute('src');
    emptyState.classList.remove('hidden');
    renderPanels();
    updateControls();
    return;
  }

  currentIndex = (index + videos.length) % videos.length;
  releaseCurrentObjectUrl();
  currentObjectUrl = URL.createObjectURL(videos[currentIndex].file);
  videoPlayer.src = currentObjectUrl;
  videoPlayer.play().catch(() => {
    // Alguns navegadores bloqueiam autoplay até o usuário interagir com a página.
  });

  emptyState.classList.add('hidden');
  renderPanels();
  updateControls();
}

function addVideosFromFiles(fileList) {
  const newVideos = Array.from(fileList)
    .filter(isVideoFile)
    .map((file) => ({
      file,
      path: file.webkitRelativePath || file.name
    }));

  if (!newVideos.length) {
    return;
  }

  videos = videos.concat(newVideos);
  shuffleVideos();
  playVideo(0);
}

playerTabButton.addEventListener('click', () => showTab('player'));
moviesTabButton.addEventListener('click', () => showTab('movies'));

folderPicker.addEventListener('change', (event) => {
  addVideosFromFiles(event.target.files);
  folderPicker.value = '';
});

shuffleButton.addEventListener('click', () => {
  if (!videos.length) {
    return;
  }

  const currentVideo = videos[currentIndex];
  shuffleVideos();
  currentIndex = Math.max(0, videos.indexOf(currentVideo));
  renderPanels();
});

previousButton.addEventListener('click', () => playVideo(currentIndex - 1));
nextButton.addEventListener('click', () => playVideo(currentIndex + 1));
videoPlayer.addEventListener('ended', () => playVideo(currentIndex + 1));

showTab('player');
updateControls();
renderPanels();
