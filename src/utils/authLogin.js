import API_BASE_URL from '../config/api';

export const LOGIN_ROLES = {
  user: {
    key: 'user',
    endpoint: '/user/login',
    dashboardPath: '/user/dashboard',
  },
  doctor: {
    key: 'doctor',
    endpoint: '/doctor/login',
    dashboardPath: '/doctor/dashboard',
  },
  pharmacist: {
    key: 'pharmacist',
    endpoint: '/pharmacist/login',
    dashboardPath: '/pharmacist/dashboard',
  },
};

function persistRoleSession(roleKey, email, data) {
  if (roleKey === 'doctor') {
    const rawName = `${data.doctor?.first_name || ''} ${data.doctor?.last_name || ''}`.trim() || email.split('@')[0];
    const docName = rawName.replace(/^(dr\.\s*|dr\s+)/i, '');
    sessionStorage.setItem('doctorToken', data.token);
    sessionStorage.setItem('doctorEmail', email);
    sessionStorage.setItem('doctorName', docName);
    localStorage.setItem('doctorToken', data.token);
    localStorage.setItem('doctorEmail', email);
    localStorage.setItem('doctorName', docName);
    return;
  }

  if (roleKey === 'pharmacist') {
    const phName = `${data.pharmacist?.first_name || ''} ${data.pharmacist?.last_name || ''}`.trim() || email.split('@')[0];
    sessionStorage.setItem('pharmacistToken', data.token);
    sessionStorage.setItem('pharmacistEmail', email);
    sessionStorage.setItem('pharmacistName', phName);
    localStorage.setItem('pharmacistToken', data.token);
    localStorage.setItem('pharmacistEmail', email);
    localStorage.setItem('pharmacistName', phName);
    return;
  }

  localStorage.setItem('userToken', data.token);
  localStorage.setItem('userEmail', email);
  localStorage.setItem('userName', data.user?.first_name || email.split('@')[0]);
  localStorage.setItem('userProfileImg', data.user?.profile_img || '');
  localStorage.removeItem('pendingReferralCode');
}

async function tryRoleLogin(config, email, password, referralCode = '') {
<<<<<<< HEAD
  const payload =
    config.key === 'user' && referralCode
      ? { email, password, referral_code: referralCode }
      : { email, password };
=======
  const payload = {
    email,
    password,
    ...(config.key === 'user' && referralCode ? { referral_code: referralCode } : {}),
  };

>>>>>>> ff271c2006e8dac37c170f6912a3e30bbf2043df
  const response = await fetch(`${API_BASE_URL}${config.endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));
  return {
    config,
    ok: response.ok,
    status: response.status,
    data,
  };
}

/**
 * Authenticates credentials automatically across User, Doctor, and Pharmacist
 * accounts without requiring the user to pick a role, and redirects to the
 * matching dashboard.
 */
export async function performAutoRoleLogin({ email, password, referralCode = '' }) {
  const roleOrder = [LOGIN_ROLES.user, LOGIN_ROLES.doctor, LOGIN_ROLES.pharmacist];
  const results = await Promise.allSettled(
    roleOrder.map((config) => tryRoleLogin(config, email, password, referralCode))
  );

  const fulfilled = results
    .filter((r) => r.status === 'fulfilled')
    .map((r) => r.value);

  if (fulfilled.length === 0) {
    throw new Error('Network error');
  }

  const matched = fulfilled.find((r) => r.ok && r.data?.token);
  if (matched) {
    persistRoleSession(matched.config.key, email, matched.data);
    return {
      ok: true,
      role: matched.config.key,
      redirectTo: matched.config.dashboardPath,
    };
  }

  // Prefer specific account-status messages (inactive/blocked) over generic bad-credentials errors
  const statusBlocked = fulfilled.find(
    (r) => r.status === 403 || /inactive|blocked/i.test(r.data?.message || '')
  );

  return {
    ok: false,
    message: statusBlocked?.data?.message || 'Invalid email or password. Please try again.',
  };
}
