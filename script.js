(() => {
  const videoExtensions = new Set([
    '3g2', '3gp', 'avi', 'm4v', 'mkv', 'mov', 'mp4', 'mpeg', 'mpg', 'ogg', 'ogv', 'webm'
  ]);

  const elements = {
    playerTabButton: document.querySelector('#open-player-tab'),
    moviesTabButton: document.querySelector('#open-movies-tab'),
    playerPanel: document.querySelector('#reproducoes-panel'),
    moviesPanel: document.querySelector('#filmes-panel'),
    folderPicker: document.querySelector('#folder-picker'),
    shuffleButton: document.querySelector('#shuffle-button'),
    previousButton: document.querySelector('#previous-button'),
    nextButton: document.querySelector('#next-button'),
    videoPlayer: document.querySelector('#video-player'),
    emptyState: document.querySelector('#empty-state'),
    playlist: document.querySelector('#playlist'),
    playlistCount: document.querySelector('#playlist-count'),
    moviesGrid: document.querySelector('#movies-grid'),
    moviesCount: document.querySelector('#movies-count')
  };

  const missingElement = Object.entries(elements).find(([, element]) => !element);

  if (missingElement) {
    console.error(`Elemento obrigatório não encontrado: ${missingElement[0]}`);
    return;
  }

  let videos = [];
  let currentIndex = -1;
  let currentObjectUrl = null;

  function showTab(tabName) {
    const showMovies = tabName === 'movies';

    elements.playerTabButton.classList.toggle('active', !showMovies);
    elements.moviesTabButton.classList.toggle('active', showMovies);
    elements.playerTabButton.setAttribute('aria-selected', String(!showMovies));
    elements.moviesTabButton.setAttribute('aria-selected', String(showMovies));
    elements.playerPanel.hidden = showMovies;
    elements.moviesPanel.hidden = !showMovies;
    elements.playerPanel.classList.toggle('active', !showMovies);
    elements.moviesPanel.classList.toggle('active', showMovies);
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
    const countLabel = `${videos.length} ${videos.length === 1 ? 'vídeo' : 'vídeos'}`;

    elements.shuffleButton.disabled = !hasVideos;
    elements.previousButton.disabled = !hasVideos;
    elements.nextButton.disabled = !hasVideos;
    elements.playlistCount.textContent = countLabel;
    elements.moviesCount.textContent = countLabel;
  }

  function renderPlaylist() {
    elements.playlist.replaceChildren();

    videos.forEach((video, index) => {
      const item = document.createElement('li');
      item.textContent = video.path;
      item.classList.toggle('active', index === currentIndex);
      item.addEventListener('click', () => playVideo(index));
      elements.playlist.appendChild(item);
    });
  }

  function renderMoviesGrid() {
    elements.moviesGrid.replaceChildren();

    if (!videos.length) {
      const message = document.createElement('p');
      message.className = 'empty-movies-message';
      message.textContent = 'Nenhum filme foi carregado ainda. Adicione uma pasta para preencher esta aba.';
      elements.moviesGrid.appendChild(message);
      return;
    }

    videos.forEach((video, index) => {
      const card = document.createElement('button');
      const label = document.createElement('span');
      const name = document.createElement('strong');
      const path = document.createElement('small');

      card.type = 'button';
      card.className = 'movie-card';
      card.classList.toggle('active', index === currentIndex);
      label.textContent = `Filme ${index + 1}`;
      name.textContent = video.file.name;
      path.textContent = video.path;

      card.append(label, name, path);
      card.addEventListener('click', () => {
        playVideo(index);
        showTab('player');
      });
      elements.moviesGrid.appendChild(card);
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
      elements.videoPlayer.removeAttribute('src');
      elements.emptyState.classList.remove('hidden');
      renderPanels();
      updateControls();
      return;
    }

    currentIndex = (index + videos.length) % videos.length;
    releaseCurrentObjectUrl();
    currentObjectUrl = URL.createObjectURL(videos[currentIndex].file);
    elements.videoPlayer.src = currentObjectUrl;
    elements.videoPlayer.play().catch(() => {
      // Alguns navegadores bloqueiam autoplay até o usuário interagir com a página.
    });

    elements.emptyState.classList.add('hidden');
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
    showTab('player');
  }

  elements.playerTabButton.addEventListener('click', () => showTab('player'));
  elements.moviesTabButton.addEventListener('click', () => showTab('movies'));

  elements.folderPicker.addEventListener('change', (event) => {
    addVideosFromFiles(event.target.files);
    elements.folderPicker.value = '';
  });

  elements.shuffleButton.addEventListener('click', () => {
    if (!videos.length) {
      return;
    }

    const currentVideo = videos[currentIndex];
    shuffleVideos();
    currentIndex = Math.max(0, videos.indexOf(currentVideo));
    renderPanels();
  });

  elements.previousButton.addEventListener('click', () => playVideo(currentIndex - 1));
  elements.nextButton.addEventListener('click', () => playVideo(currentIndex + 1));
  elements.videoPlayer.addEventListener('ended', () => playVideo(currentIndex + 1));

  showTab('player');
  updateControls();
  renderPanels();
})();
