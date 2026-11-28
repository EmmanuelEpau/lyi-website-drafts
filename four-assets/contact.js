(() => {
  const form = document.getElementById('prepare-contact');
  if (!form) return;

  const topic = document.getElementById('contact-topic');
  const message = document.getElementById('contact-message');
  const result = document.getElementById('contact-result');
  const draftStatus = document.getElementById('contact-draft-status');
  const draft = document.getElementById('contact-draft');
  const send = document.getElementById('contact-send');
  const copy = document.getElementById('contact-copy');
  const copyStatus = document.getElementById('contact-copy-status');

  // Campaign and club links can preselect a known topic without adding visitor data.
  const requestedTopic = new URLSearchParams(location.search).get('topic');
  if (Array.from(topic.options).some(option => option.value === requestedTopic)) {
    topic.value = requestedTopic;
  }

  message.addEventListener('input', () => message.setCustomValidity(''));
  // If the visitor changes the message or topic after preparing a draft, the old draft
  // is withdrawn so the email app never opens with out-of-date text.
  const withdraw = () => {
    if (result.hidden) return;
    result.hidden = true;
    send.removeAttribute('href');
    draftStatus.textContent = 'You changed the message. Press Prepare message again.';
  };
  message.addEventListener('input', withdraw);
  topic.addEventListener('change', withdraw);
  // Build the draft in memory. An explicit click opens the visitor's email app.
  form.addEventListener('submit', event => {
    event.preventDefault();
    const body = message.value.trim();
    if (!body) {
      message.setCustomValidity('Please enter a message.');
      message.reportValidity();
      return;
    }

    const subject = topic.selectedOptions[0].textContent;
    send.href = 'mailto:info@laudato-youthinitiative.org?subject=' +
      encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    draft.value = body;
    copyStatus.textContent = '';
    result.hidden = false;
    draftStatus.textContent = 'Draft ready. Open your email app to review and send it.';
    result.focus();
  });

  // Leave the draft selectable for browsers that restrict clipboard access.
  if (navigator.clipboard?.writeText) {
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(draft.value);
        copyStatus.textContent = 'Message copied.';
      } catch {
        draft.select();
        copyStatus.textContent = 'Select and copy the message from the field.';
      }
    });
  }
  form.hidden = false;
})();
