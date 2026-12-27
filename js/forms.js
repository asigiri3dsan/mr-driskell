const accountDialog = document.querySelector('#account-dialog');
const phonePanel = accountDialog.querySelector('[data-account-panel="phone"]');
const codePanel = accountDialog.querySelector('[data-account-panel="code"]');
const profilePanel = accountDialog.querySelector('[data-account-panel="profile"]');
const phoneForm = document.querySelector('#account-phone-form');
const codeForm = document.querySelector('#account-code-form');
const codeFields = [...codeForm.querySelectorAll('input[inputmode="numeric"]')];
const demoCode = codeForm.querySelector('[data-demo-code]');
const timerText = codeForm.querySelector('[data-resend-timer]');
const resendButton = codeForm.querySelector('.account-panel__resend');
const codeError = codeForm.querySelector('.account-panel__error');
const signOut = profilePanel.querySelector('[data-sign-out]');
let deadline;
let timerId;

function showAccountPanel(panel) {
  phonePanel.hidden = panel !== phonePanel;
  codePanel.hidden = panel !== codePanel;
  profilePanel.hidden = panel !== profilePanel;
}

for (const button of document.querySelectorAll('[data-open]')) {
  button.onclick = () => {
    const dialog = document.getElementById(button.dataset.open);
    dialog.showModal();
    if (dialog === accountDialog) {
      if (profilePanel.hidden) phoneForm.elements.phone.focus();
      else signOut.focus();
    }
  };
}

function updateCodeTimer() {
  const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  const minutes = String(Math.floor(seconds / 60)).padStart(2, '0');
  const rest = String(seconds % 60).padStart(2, '0');
  if (seconds > 0) {
    timerText.textContent = 'Новый код можно запросить через ' + minutes + ':' + rest;
  } else {
    timerText.textContent = 'Можно запросить новый код.';
    resendButton.disabled = false;
    clearInterval(timerId);
  }
}

// Номер и согласие проверяет форма. Код существует только для демонстрации.
function requestCode() {
  demoCode.textContent = Math.floor(1000 + Math.random() * 9000);
  codeForm.reset();
  codeError.hidden = true;
  showAccountPanel(codePanel);
  codeFields[0].focus();

  resendButton.disabled = true;
  deadline = Date.now() + 120000;
  clearInterval(timerId);
  updateCodeTimer();
  timerId = setInterval(updateCodeTimer, 1000);
}

phoneForm.onsubmit = (event) => {
  event.preventDefault();
  requestCode();
};
resendButton.onclick = requestCode;

codeFields.forEach((field, index) => {
  const previous = codeFields[index - 1];
  const next = codeFields[index + 1];
  field.oninput = () => {
    field.value = field.value.replace(/\D/g, '');
    codeError.hidden = true;
    if (field.value && next) next.focus();
  };
  field.onkeydown = (event) => {
    if (event.key === 'Backspace' && !field.value && previous) {
      event.preventDefault();
      previous.value = '';
      previous.focus();
    }
    if (event.key === 'ArrowLeft' && previous) previous.focus();
    if (event.key === 'ArrowRight' && next) next.focus();
  };
  field.onpaste = (event) => {
    const digits = event.clipboardData.getData('text').replace(/\D/g, '');
    event.preventDefault();
    if (!digits) return;
    const start = digits.length >= codeFields.length ? 0 : index;
    for (let i = start; i < codeFields.length && i - start < digits.length; i++) {
      codeFields[i].value = digits[i - start];
    }
    codeError.hidden = true;
    codeFields[Math.min(start + digits.length, codeFields.length - 1)].focus();
  };
});

codeForm.onsubmit = (event) => {
  event.preventDefault();
  const inputCode = codeFields.map((field) => field.value).join('');
  if (inputCode !== demoCode.textContent) {
    codeError.hidden = false;
    codeFields[0].select();
    return;
  }
  clearInterval(timerId);
  demoCode.textContent = '';
  phoneForm.reset();
  codeForm.reset();
  showAccountPanel(profilePanel);
  signOut.focus();
};

signOut.onclick = () => {
  showAccountPanel(phonePanel);
  phoneForm.elements.phone.focus();
};

accountDialog.onclose = () => {
  clearInterval(timerId);
  demoCode.textContent = '';
  phoneForm.reset();
  codeForm.reset();
  codeError.hidden = true;
  if (!codePanel.hidden) showAccountPanel(phonePanel);
};

const newsletterForm = document.querySelector('.newsletter__form');
const newsletterStatus = newsletterForm.querySelector('.newsletter__status');
newsletterForm.onsubmit = (event) => {
  event.preventDefault();
  newsletterStatus.hidden = false;
};
newsletterForm.oninput = () => { newsletterStatus.hidden = true; };
