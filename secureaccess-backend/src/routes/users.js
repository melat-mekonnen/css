const router = require('express').Router();
const userController = require('../controllers/userController');
const roleMw = require('../middleware/roleMw');
const authMw = require('../middleware/authMw');

router.get('/me', userController.me);
router.get('/', roleMw(['admin']), userController.list);
router.get('/list', authMw, userController.list); // Allow all authenticated users to list users for permission granting
router.put('/:id', userController.update);
router.post('/:id/roles', roleMw(['admin']), userController.assignRole);

module.exports = router;

