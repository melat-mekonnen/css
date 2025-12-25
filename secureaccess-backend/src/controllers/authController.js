const authService = require('../services/authService');

module.exports = {
  async register(req, res) {
    try {
      const result = await authService.register(req.body, req.ip);
      return res.status(201).json(result);
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }
  },
  async login(req, res) {
    try {
      const tokens = await authService.login(req.body, req.ip);
      return res.json(tokens);
    } catch (err) {
      return res.status(401).json({ error: err.message });
    }
  },
  async refresh(req, res) {
    try {
      const { token } = req.body;
      const result = await authService.refresh(token);
      return res.json(result);
    } catch (err) {
      return res.status(401).json({ error: err.message });
    }
  },
  async logout(req, res) {
    const { token } = req.body;
    await authService.logout(token);
    res.json({ ok: true });
  },
  async changePassword(req, res) {
    try {
      const result = await authService.changePassword(req.user.id, req.body, req.ip);
      return res.json(result);
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }
  },
  async verifyEmail(req, res) {
    try {
      const { token } = req.query;
      const result = await authService.verifyEmail(token);
      return res.json(result);
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }
  },
  async resendVerification(req, res) {
    try {
      const { email } = req.body;
      const result = await authService.resendVerificationEmail(email, req.ip);
      return res.json(result);
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }
  }
};

