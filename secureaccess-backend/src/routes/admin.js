const router = require('express').Router();
const roleMw = require('../middleware/roleMw');
const adminController = require('../controllers/adminController');

router.use(roleMw(['admin']));
router.get('/logs', adminController.logs);
router.post('/labels', adminController.labels);
router.post('/rules', adminController.rules);
router.post('/roles', adminController.createRole);
router.get('/roles', adminController.listRoles);

module.exports = router;

