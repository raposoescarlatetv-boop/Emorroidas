const videoExtensions = new Set([
  '3g2', '3gp', 'avi', 'm4v', 'mkv', 'mov', 'mp4', 'mpeg', 'mpg', 'ogg', 'ogv', 'webm'
]);

const folderPicker = document.querySelector('#folder-picker');
const shuffleButton = document.querySelector('#shuffle-button');
const previousButton = document.querySelector('#previous-button');
const nextButton = document.querySelector('#next-button');
const videoPlayer = document.querySelector('#video-player');
const emptyState = document.querySelector('#empty-state');
const playlist = document.querySelector('#playlist');
const playlistCount = document.querySelector('#playlist-count');

let videos = [];
let currentIndex = -1;
let currentObjectUrl = null;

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
  playlistCount.textContent = `${videos.length} ${videos.length === 1 ? 'vídeo' : 'vídeos'}`;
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
    renderPlaylist();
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
  renderPlaylist();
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
  renderPlaylist();
});

previousButton.addEventListener('click', () => playVideo(currentIndex - 1));
nextButton.addEventListener('click', () => playVideo(currentIndex + 1));
videoPlayer.addEventListener('ended', () => playVideo(currentIndex + 1));

updateControls();
renderPlaylist();
