// State
const state = {
  showSplash: true,
  isSubmitted: false,
  isSubmitting: false,
  formData: {
    fullName: '',
    phoneNumber: '',
    tshirtSize: '',
    customText: ''
  },
  errors: {}
};

// Elements
const el = {
  splash: document.getElementById('splash'),
  main: document.getElementById('main'),
  thankyou: document.getElementById('thankyou'),
  orderForm: document.getElementById('orderForm'),
  submitBtn: document.getElementById('submitBtn'),
  resetBtn: document.getElementById('resetBtn'),
  contactNumber: document.getElementById('contactNumber'),
  inputs: {
    fullName: document.getElementById('fullName'),
    phoneNumber: document.getElementById('phoneNumber'),
    tshirtSize: document.getElementById('tshirtSize'),
    customText: document.getElementById('customText')
  }
};

// Error helpers
function setFieldError(field, message) {
  const errorEl = document.getElementById(`error-${field}`);
  if (!errorEl) return;
  if (message) {
    errorEl.textContent = message;
    errorEl.classList.remove('hidden');
    el.inputs[field].classList.add('error-field');
    el.inputs[field].classList.add('animate-shake');
    setTimeout(() => el.inputs[field].classList.remove('animate-shake'), 500);
  } else {
    errorEl.textContent = '';
    errorEl.classList.add('hidden');
    el.inputs[field].classList.remove('error-field');
  }
}

function validateForm() {
  const errors = {};
  const data = state.formData;

  if (!data.fullName.trim()) errors.fullName = 'Full name is required';

  if (!data.phoneNumber.trim()) {
    errors.phoneNumber = 'Phone number is required';
  } else if (!/^\d{10}$/.test(data.phoneNumber.replace(/\s/g, ''))) {
    errors.phoneNumber = 'Please enter a valid 10-digit phone number';
  }

  if (!data.tshirtSize) errors.tshirtSize = 'Please select a T-shirt size';

  state.errors = errors;
  // reflect errors in UI
  ['fullName','phoneNumber','tshirtSize'].forEach((field) => {
    setFieldError(field, errors[field]);
  });
  return Object.keys(errors).length === 0;
}

function setScreen(screen) {
  el.splash.classList.add('hidden');
  el.main.classList.add('hidden');
  el.thankyou.classList.add('hidden');
  if (screen === 'splash') el.splash.classList.remove('hidden');
  if (screen === 'main') el.main.classList.remove('hidden');
  if (screen === 'thankyou') el.thankyou.classList.remove('hidden');
}

function setSubmitting(isSubmitting) {
  state.isSubmitting = isSubmitting;
  if (!el.submitBtn) return;
  el.submitBtn.disabled = isSubmitting;
  const spinner = el.submitBtn.querySelector('.spinner');
  const content = el.submitBtn.querySelector('.btn-content');
  if (spinner && content) {
    spinner.classList.toggle('hidden', !isSubmitting);
    content.classList.toggle('hidden', isSubmitting);
  }
}

function resetForm() {
  state.formData = {
    fullName: '',
    phoneNumber: '',
    tshirtSize: '',
    customText: ''
  };
  Object.keys(state.errors).forEach((key) => setFieldError(key, ''));
  // reset inputs
  Object.entries(el.inputs).forEach(([key, input]) => {
    if (key === 'quantity') input.value = 1;
    else input.value = '';
  });
}

// Splash timer
setScreen('splash');
setTimeout(() => {
  state.showSplash = false;
  setScreen('main');
}, 2000);

// Input events
Object.entries(el.inputs).forEach(([field, input]) => {
  input.addEventListener('input', (e) => {
    const target = e.target;
    let value = target.value;
   
    state.formData[field] = value;
    if (state.errors[field]) setFieldError(field, '');
  });
});

// Submit
el.orderForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!validateForm()) return;
  setSubmitting(true);

  try {
    // Prefer modular SDK if available (window._dbPush), else fallback to compat
    const payload = {
      fullName: state.formData.fullName,
      phoneNumber: state.formData.phoneNumber,
      tshirtSize: state.formData.tshirtSize,
      customText: state.formData.customText,
      createdAt: new Date().toISOString(),
      userAgent: navigator.userAgent || ''
    };

    if (typeof window._dbPush === 'function') {
      await window._dbPush('orders', payload);
    } else {
      if (!window._firebaseAppInitialized) {
        if (!window.firebase || !window.firebase.initializeApp) {
          throw new Error('Firebase SDK not loaded');
        }
        if (!window.firebaseConfig || !window.firebaseConfig.apiKey) {
          throw new Error('Missing Firebase config');
        }
        window.firebase.initializeApp(window.firebaseConfig);
        window._firebaseAppInitialized = true;
      }
      const db = window.firebase.database();
      await db.ref('orders').push(payload);
    }

    setSubmitting(false);
    state.isSubmitted = true;
    el.contactNumber.textContent = state.formData.phoneNumber;
    setScreen('thankyou');
  } catch (err) {
    console.error('Failed to submit order to Firebase:', err);
    setSubmitting(false);
    alert('Sorry, there was a problem saving your order. Please try again.');
  }
});

// Reset
el.resetBtn.addEventListener('click', () => {
  state.isSubmitted = false;
  resetForm();
  setScreen('main');
});


