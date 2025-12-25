require('dotenv').config();
const express = require('express');
const session = require('express-session');
const axios = require('axios');
const path = require('path');

const {
  GITHUB_CLIENT_ID,
  GITHUB_CLIENT_SECRET,
  SESSION_SECRET,
  PORT
} = process.env;

if (!GITHUB_CLIENT_ID || !GITHUB_CLIENT_SECRET || !SESSION_SECRET) {
  console.warn('Warning: Set GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, and SESSION_SECRET in your environment. See README.md');
}

const app = express();

app.use(session({
  secret: SESSION_SECRET || 'dev_secret',
  resave: false,
  saveUninitialized: true,
  cookie: { secure: false }
}));

app.use(express.static(path.join(__dirname)));

app.get('/auth/github', (req, res) => {
  const state = Math.random().toString(36).slice(2);
  req.session.oauthState = state;
  const redirect_uri = `${req.protocol}://${req.get('host')}/auth/callback`;
  const url = `https://github.com/login/oauth/authorize?client_id=${encodeURIComponent(GITHUB_CLIENT_ID)}&redirect_uri=${encodeURIComponent(redirect_uri)}&scope=read:user%20user:email&state=${state}`;
  res.redirect(url);
});

app.get('/auth/callback', async (req, res) => {
  const { code, state } = req.query;
  if (!code || !state || state !== req.session.oauthState) {
    return res.status(400).send('Invalid state or missing code');
  }
  try {
    const tokenRes = await axios.post('https://github.com/login/oauth/access_token', {
      client_id: GITHUB_CLIENT_ID,
      client_secret: GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: `${req.protocol}://${req.get('host')}/auth/callback`,
      state
    }, { headers: { Accept: 'application/json' } });

    const token = tokenRes.data && tokenRes.data.access_token;
    if (!token) return res.status(500).send('No access token received from GitHub');

    const userRes = await axios.get('https://api.github.com/user', { headers: { Authorization: `token ${token}`, Accept: 'application/vnd.github.v3+json' } });
    let email = null;
    try {
      const emailsRes = await axios.get('https://api.github.com/user/emails', { headers: { Authorization: `token ${token}`, Accept: 'application/vnd.github.v3+json' } });
      const primary = (emailsRes.data || []).find(e => e.primary && e.verified) || emailsRes.data[0] || null;
      email = primary ? primary.email : null;
    } catch (e) {
      // ignore if emails endpoint fails (public email may be on user object)
    }

    req.session.user = {
      login: userRes.data.login,
      name: userRes.data.name,
      avatar_url: userRes.data.avatar_url,
      email: email || userRes.data.email || null
    };

    res.redirect('/');
  } catch (err) {
    console.error('GitHub OAuth error:', err.response ? err.response.data : err.message);
    res.status(500).send('Authentication failed');
  }
});

app.get('/api/user', (req, res) => {
  if (req.session.user) return res.json({ user: req.session.user });
  res.json({ user: null });
});

app.get('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/'));
});

const port = PORT || 3000;
app.listen(port, () => console.log(`Server listening at http://localhost:${port}`));
