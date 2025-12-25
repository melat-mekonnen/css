const router = require('express').Router();
const authMw = require('../middleware/authMw');
const accessTestController = require('../controllers/accessTestController');

router.post('/test', authMw, accessTestController.testAccess);
router.get('/resources', authMw, accessTestController.listResources);

module.exports = router;








