const router = require('express').Router();
const authMw = require('../middleware/authMw');
const roleMw = require('../middleware/roleMw');
const deviceController = require('../controllers/deviceController');

router.post('/register', authMw, roleMw(['admin']), deviceController.register);
router.post('/:id/verify', deviceController.verify);
router.get('/:id/logs', authMw, roleMw(['admin']), deviceController.logs);

module.exports = router;

