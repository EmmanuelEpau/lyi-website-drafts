for (const player of document.querySelectorAll('.lyi-video-player')) {
  const button = player.querySelector('.lyi-video-load');
  const close = player.querySelector('.lyi-video-close');
  const stage = player.querySelector('.lyi-video-stage');
  const title = player.querySelector('.lyi-video-title');
  const id = player.dataset.video;

  if (!button || !close || !stage || !title || !/^[\w-]{11}$/.test(id)) continue;

  let frame;
  button.hidden = false;
  button.addEventListener('click', () => {
    frame = document.createElement('iframe');
    frame.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1';
    frame.title = title.textContent;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    button.hidden = true;
    close.hidden = false;
    stage.append(frame);
    frame.focus();
  });

  close.addEventListener('click', () => {
    frame?.remove();
    frame = null;
    close.hidden = true;
    button.hidden = false;
    button.focus();
  });
}
