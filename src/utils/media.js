// frontend/src/utils/media.js
// Vidéos hébergées sur Cloudinary : on demande une version légère (qualité automatique, 720 px de large, MP4)
// et une image de couverture tirée de la première seconde. Les autres adresses sont renvoyées telles quelles.
const isCloudVideo = (url) => !!url && url.includes('res.cloudinary.com') && url.includes('/video/upload/');
const swapExt = (url, ext) => url.replace(/\.[a-z0-9]+(\?.*)?$/i, `.${ext}`);

export function videoSrc(url) {
  if (!isCloudVideo(url)) return url;
  return swapExt(url.replace('/video/upload/', '/video/upload/q_auto,w_720,c_limit/'), 'mp4');
}

export function videoPoster(url) {
  if (!isCloudVideo(url)) return '';
  return swapExt(url.replace('/video/upload/', '/video/upload/so_3,w_640,h_360,c_fill,g_auto,f_jpg/'), 'jpg');
}

// Image de couverture d'une vidéo de l'atelier : celle choisie par l'administrateur, sinon une image tirée de la vidéo
export function videoCover(video, optimize) {
  return video.poster_url ? optimize(video.poster_url, 640) : videoPoster(video.video_url);
}